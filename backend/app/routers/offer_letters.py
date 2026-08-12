import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models import User, Employee, Onboarding, OfferLetter
from app.core.rbac import require_roles
from app.schemas.offer_letter import OfferLetterCreate, OfferLetterResponse

router = APIRouter(prefix="/offer-letters", tags=["Digital Offer Letter Generator"])

def format_date(d: Optional[datetime.date]) -> Optional[str]:
    return d.strftime("%Y-%m-%d") if d else None

def build_offer_response(ol: OfferLetter) -> OfferLetterResponse:
    return OfferLetterResponse(
        id=ol.id,
        onboarding_id=ol.onboarding_id,
        candidate_name=ol.candidate_name,
        email=ol.email,
        position=ol.position,
        department_name=ol.department_name,
        joining_date=format_date(ol.joining_date) or "",
        salary=float(ol.salary),
        employment_type=ol.employment_type,
        reporting_manager_name=ol.reporting_manager_name,
        terms=ol.terms,
        issued_date=format_date(ol.issued_date) or format_date(datetime.date.today())
    )

@router.post("", response_model=OfferLetterResponse, status_code=status.HTTP_201_CREATED)
def create_offer_letter(
    payload: OfferLetterCreate,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    ob = db.query(Onboarding).filter(Onboarding.id == payload.onboarding_id).first()
    if not ob:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Candidate onboarding record ID {payload.onboarding_id} not found."
        )

    # Check if offer letter already exists for candidate
    existing = db.query(OfferLetter).filter(OfferLetter.onboarding_id == ob.id).first()
    if existing:
        return build_offer_response(existing)

    mgr_name = "Department Lead"
    if ob.reporting_manager:
        mgr_name = f"{ob.reporting_manager.first_name} {ob.reporting_manager.last_name}"

    dept_name = ob.department.name if ob.department else "NEUZEN AI Operations"

    default_terms = (
        f"This official Offer of Employment is extended to {ob.candidate_name} for the position of {ob.position} "
        f"at NEUZEN AI. You will report directly to {mgr_name} starting on {format_date(ob.joining_date)}. "
        f"Your annual gross compensation package will be ${float(ob.salary):,.2f} USD on a {ob.employment_type} basis. "
        "This offer is subject to standard background verification, compliance checks, and agreement to company confidentiality policies."
    )

    terms_content = payload.terms.strip() if payload.terms and payload.terms.strip() else default_terms

    new_offer = OfferLetter(
        onboarding_id=ob.id,
        candidate_name=ob.candidate_name,
        email=ob.email,
        position=ob.position,
        department_name=dept_name,
        joining_date=ob.joining_date,
        salary=ob.salary,
        employment_type=ob.employment_type,
        reporting_manager_name=mgr_name,
        terms=terms_content,
        issued_date=datetime.date.today()
    )

    db.add(new_offer)
    db.commit()
    db.refresh(new_offer)

    return build_offer_response(new_offer)

@router.get("/{offer_id}", response_model=OfferLetterResponse)
def get_offer_letter(
    offer_id: int,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    ol = db.query(OfferLetter).filter(OfferLetter.id == offer_id).first()
    if not ol:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Digital offer letter not found"
        )
    return build_offer_response(ol)
