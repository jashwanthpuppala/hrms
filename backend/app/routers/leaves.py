import datetime
import math
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.db.database import get_db
from app.models import User, Employee, LeaveRequest, LeaveBalance, Department
from app.core.rbac import get_current_user, require_roles
from app.schemas.leave import (
    LeaveRequestCreate, LeaveReviewRequest, LeaveRequestResponse,
    LeaveBalanceResponse, LeaveJourneyResponse, LeaveListResponse
)

router = APIRouter(prefix="/leaves", tags=["Leave Management"])

def format_date(d: datetime.date) -> str:
    return d.strftime("%Y-%m-%d")

def format_datetime(dt: Optional[datetime.datetime]) -> Optional[str]:
    return dt.strftime("%Y-%m-%d %I:%M %p") if dt else None

def get_or_create_leave_balance(employee_id: int, year: int, db: Session) -> LeaveBalance:
    balance = db.query(LeaveBalance).filter(
        LeaveBalance.employee_id == employee_id,
        LeaveBalance.year == year
    ).first()

    if not balance:
        balance = LeaveBalance(
            employee_id=employee_id,
            year=year,
            casual_quota=12,
            casual_used=0,
            sick_quota=10,
            sick_used=0,
            annual_quota=15,
            annual_used=0,
            unpaid_used=0
        )
        db.add(balance)
        db.commit()
        db.refresh(balance)
    return balance

def build_balance_response(bal: LeaveBalance) -> LeaveBalanceResponse:
    return LeaveBalanceResponse(
        id=bal.id,
        employee_id=bal.employee_id,
        year=bal.year,
        casual_allocated=float(bal.casual_quota),
        casual_used=float(bal.casual_used),
        casual_remaining=float(max(0, bal.casual_quota - bal.casual_used)),
        sick_allocated=float(bal.sick_quota),
        sick_used=float(bal.sick_used),
        sick_remaining=float(max(0, bal.sick_quota - bal.sick_used)),
        annual_allocated=float(bal.annual_quota),
        annual_used=float(bal.annual_used),
        annual_remaining=float(max(0, bal.annual_quota - bal.annual_used)),
    )

def build_leave_response(req: LeaveRequest, db: Session) -> LeaveRequestResponse:
    emp = req.employee
    emp_name = f"{emp.first_name} {emp.last_name}" if emp else "Unknown"
    dept_name = emp.department.name if emp and emp.department else None

    reviewer_name = None
    if req.reviewed_by_id:
        rev_emp = db.query(Employee).filter(Employee.id == req.reviewed_by_id).first()
        if rev_emp:
            reviewer_name = f"{rev_emp.first_name} {rev_emp.last_name}"

    return LeaveRequestResponse(
        id=req.id,
        employee_id=req.employee_id,
        employee_code=emp.employee_code if emp else "",
        employee_name=emp_name,
        department_name=dept_name,
        designation=emp.designation if emp else None,
        leave_type=req.leave_type,
        start_date=format_date(req.start_date),
        end_date=format_date(req.end_date),
        total_days=float(req.days_count),
        reason=req.reason,
        status=req.status,
        applied_on=format_datetime(req.created_at) or format_date(datetime.date.today()),
        reviewed_by_name=reviewer_name,
        reviewed_at=format_datetime(req.reviewed_at),
        rejection_reason=req.hr_comments
    )

@router.post("", response_model=LeaveRequestResponse, status_code=status.HTTP_201_CREATED)
def submit_leave_request(
    payload: LeaveRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.employee:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active employee profile associated with current user"
        )

    employee = current_user.employee

    # 1. Date Format & Range Validation
    try:
        start_dt = datetime.datetime.strptime(payload.start_date, "%Y-%m-%d").date()
        end_dt = datetime.datetime.strptime(payload.end_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Use YYYY-MM-DD."
        )

    if end_dt < start_dt:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date cannot be prior to start date."
        )

    # 2. Overlap Check
    overlapping = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee.id,
        LeaveRequest.status.in_(["Pending", "Approved"]),
        or_(
            and_(LeaveRequest.start_date <= start_dt, LeaveRequest.end_date >= start_dt),
            and_(LeaveRequest.start_date <= end_dt, LeaveRequest.end_date >= end_dt),
            and_(LeaveRequest.start_date >= start_dt, LeaveRequest.end_date <= end_dt)
        )
    ).first()

    if overlapping:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You already have a {overlapping.status.lower()} leave request overlapping with this period ({format_date(overlapping.start_date)} to {format_date(overlapping.end_date)})."
        )

    # 3. Calculate Total Days
    total_days = int((end_dt - start_dt).days + 1)

    # 4. Check Balance Quota
    current_year = start_dt.year
    balance = get_or_create_leave_balance(employee.id, current_year, db)

    l_type = payload.leave_type.capitalize()
    if l_type == "Casual":
        rem = balance.casual_quota - balance.casual_used
        if total_days > rem:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient Casual leave balance. Available: {rem} days, Requested: {total_days} days."
            )
    elif l_type == "Sick":
        rem = balance.sick_quota - balance.sick_used
        if total_days > rem:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient Sick leave balance. Available: {rem} days, Requested: {total_days} days."
            )
    elif l_type == "Annual":
        rem = balance.annual_quota - balance.annual_used
        if total_days > rem:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient Annual leave balance. Available: {rem} days, Requested: {total_days} days."
            )

    new_request = LeaveRequest(
        employee_id=employee.id,
        leave_type=l_type,
        start_date=start_dt,
        end_date=end_dt,
        days_count=total_days,
        reason=payload.reason,
        status="Pending"
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return build_leave_response(new_request, db)

@router.get("/my", response_model=LeaveJourneyResponse)
def get_my_leave_journey(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.employee:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active employee profile associated with current user"
        )

    employee = current_user.employee
    today = datetime.date.today()
    current_year = today.year

    balance = get_or_create_leave_balance(employee.id, current_year, db)
    bal_res = build_balance_response(balance)

    # Upcoming Approved Leaves
    upcoming_query = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee.id,
        LeaveRequest.status == "Approved",
        LeaveRequest.end_date >= today
    ).order_by(LeaveRequest.start_date.asc()).all()

    upcoming_list = [build_leave_response(r, db) for r in upcoming_query]

    # Recent Requests (all statuses)
    recent_query = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee.id
    ).order_by(LeaveRequest.id.desc()).limit(15).all()

    recent_list = [build_leave_response(r, db) for r in recent_query]

    return LeaveJourneyResponse(
        balances=bal_res,
        upcoming_leaves=upcoming_list,
        recent_requests=recent_list
    )

@router.get("", response_model=LeaveListResponse)
def list_organization_leaves(
    status_filter: Optional[str] = Query(None, alias="status"),
    leave_type: Optional[str] = Query(None),
    department_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    query = db.query(LeaveRequest).join(Employee)

    if status_filter:
        query = query.filter(LeaveRequest.status == status_filter)

    if leave_type:
        query = query.filter(LeaveRequest.leave_type == leave_type)

    if department_id:
        query = query.filter(Employee.department_id == department_id)

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Employee.first_name.ilike(search_pattern),
                Employee.last_name.ilike(search_pattern),
                Employee.employee_code.ilike(search_pattern)
            )
        )

    total = query.count()
    pages = math.ceil(total / size) if total > 0 else 1

    records = query.order_by(LeaveRequest.id.desc()).offset((page - 1) * size).limit(size).all()
    items = [build_leave_response(r, db) for r in records]

    return LeaveListResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages
    )

@router.put("/{leave_id}/approve", response_model=LeaveRequestResponse)
def approve_leave_request(
    leave_id: int,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    leave_req = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave_req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )

    if leave_req.status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot approve request. Current status is already '{leave_req.status}'."
        )

    # Deduct balance
    year = leave_req.start_date.year
    balance = get_or_create_leave_balance(leave_req.employee_id, year, db)

    l_type = leave_req.leave_type.capitalize()
    if l_type == "Casual":
        balance.casual_used += leave_req.days_count
    elif l_type == "Sick":
        balance.sick_used += leave_req.days_count
    elif l_type == "Annual":
        balance.annual_used += leave_req.days_count

    reviewer_id = current_user.employee.id if current_user.employee else current_user.id

    leave_req.status = "Approved"
    leave_req.reviewed_by_id = reviewer_id
    leave_req.reviewed_at = datetime.datetime.now()

    db.commit()
    db.refresh(leave_req)

    return build_leave_response(leave_req, db)

@router.put("/{leave_id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(
    leave_id: int,
    payload: LeaveReviewRequest,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    leave_req = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave_req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )

    if leave_req.status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reject request. Current status is already '{leave_req.status}'."
        )

    if not payload.rejection_reason or not payload.rejection_reason.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rejection reason comment is required."
        )

    reviewer_id = current_user.employee.id if current_user.employee else current_user.id

    leave_req.status = "Rejected"
    leave_req.hr_comments = payload.rejection_reason.strip()
    leave_req.reviewed_by_id = reviewer_id
    leave_req.reviewed_at = datetime.datetime.now()

    db.commit()
    db.refresh(leave_req)

    return build_leave_response(leave_req, db)
