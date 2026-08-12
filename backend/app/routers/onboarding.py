import datetime
import math
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.db.database import get_db
from app.models import User, Employee, Department, Onboarding, OfferLetter
from app.core.rbac import require_roles
from app.schemas.onboarding import (
    OnboardingCreate, OnboardingUpdate, OnboardingResponse, OnboardingListResponse
)

router = APIRouter(prefix="/onboarding", tags=["Candidate Onboarding Pipeline"])

def format_date(d: Optional[datetime.date]) -> Optional[str]:
    return d.strftime("%Y-%m-%d") if d else None

def format_datetime(dt: Optional[datetime.datetime]) -> Optional[str]:
    return dt.strftime("%Y-%m-%d %I:%M %p") if dt else None

def build_onboarding_response(ob: Onboarding) -> OnboardingResponse:
    mgr_name = None
    if ob.reporting_manager:
        mgr_name = f"{ob.reporting_manager.first_name} {ob.reporting_manager.last_name}"

    has_offer = ob.offer_letter is not None
    offer_id = ob.offer_letter.id if has_offer else None

    return OnboardingResponse(
        id=ob.id,
        candidate_name=ob.candidate_name,
        email=ob.email,
        phone=ob.phone or "",
        position=ob.position,
        department_id=ob.department_id,
        department_name=ob.department.name if ob.department else None,
        joining_date=format_date(ob.joining_date) or "",
        salary=float(ob.salary),
        employment_type=ob.employment_type,
        reporting_manager_id=ob.reporting_manager_id,
        reporting_manager_name=mgr_name,
        status=ob.status,
        has_offer_letter=has_offer,
        offer_letter_id=offer_id,
        created_at=format_datetime(ob.created_at) or "",
        updated_at=format_datetime(ob.updated_at)
    )

@router.get("", response_model=OnboardingListResponse)
def list_onboarding_pipeline(
    status_filter: Optional[str] = Query(None, alias="status"),
    department_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    query = db.query(Onboarding)

    if status_filter:
        query = query.filter(Onboarding.status == status_filter)

    if department_id:
        query = query.filter(Onboarding.department_id == department_id)

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Onboarding.candidate_name.ilike(search_pattern),
                Onboarding.email.ilike(search_pattern),
                Onboarding.position.ilike(search_pattern)
            )
        )

    total = query.count()
    pages = math.ceil(total / size) if total > 0 else 1

    records = query.order_by(Onboarding.id.desc()).offset((page - 1) * size).limit(size).all()
    items = [build_onboarding_response(r) for r in records]

    return OnboardingListResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages
    )

@router.post("", response_model=OnboardingResponse, status_code=status.HTTP_201_CREATED)
def create_onboarding_candidate(
    payload: OnboardingCreate,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    # Validate department
    dept = db.query(Department).filter(Department.id == payload.department_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Department ID {payload.department_id} not found."
        )

    try:
        j_date = datetime.datetime.strptime(payload.joining_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Use YYYY-MM-DD."
        )

    new_ob = Onboarding(
        candidate_name=payload.candidate_name,
        email=payload.email,
        phone=payload.phone,
        position=payload.position,
        department_id=payload.department_id,
        joining_date=j_date,
        salary=payload.salary,
        employment_type=payload.employment_type,
        reporting_manager_id=payload.reporting_manager_id,
        status="Initiated"
    )

    db.add(new_ob)
    db.commit()
    db.refresh(new_ob)

    return build_onboarding_response(new_ob)

@router.get("/{onboarding_id}", response_model=OnboardingResponse)
def get_onboarding_candidate(
    onboarding_id: int,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    ob = db.query(Onboarding).filter(Onboarding.id == onboarding_id).first()
    if not ob:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Candidate onboarding record not found"
        )
    return build_onboarding_response(ob)

@router.put("/{onboarding_id}", response_model=OnboardingResponse)
def update_onboarding_stage(
    onboarding_id: int,
    payload: OnboardingUpdate,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    ob = db.query(Onboarding).filter(Onboarding.id == onboarding_id).first()
    if not ob:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Candidate onboarding record not found"
        )

    if payload.status:
        valid_statuses = ["Initiated", "Documents Pending", "In Progress", "Completed", "Cancelled"]
        if payload.status not in valid_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status '{payload.status}'. Valid choices: {valid_statuses}"
            )
        ob.status = payload.status

    if payload.position:
        ob.position = payload.position
    if payload.salary is not None:
        ob.salary = payload.salary
    if payload.joining_date:
        try:
            ob.joining_date = datetime.datetime.strptime(payload.joining_date, "%Y-%m-%d").date()
        except ValueError:
            pass

    db.commit()
    db.refresh(ob)

    return build_onboarding_response(ob)
