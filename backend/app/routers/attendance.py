import datetime
import math
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.db.database import get_db
from app.models import User, Employee, Attendance, Department, LeaveRequest
from app.core.rbac import get_current_user, require_roles
from app.schemas.attendance import (
    AttendanceCheckInResponse, AttendanceCheckOutResponse,
    TodayAttendanceStatus, AttendanceRecordResponse, AttendanceListResponse,
    WorkforceAttendanceStats
)

router = APIRouter(prefix="/attendance", tags=["Attendance Management"])

# Standard Workday Start Time (e.g. 09:15 AM cutoff for Late detection)
WORK_START_CUTOFF = datetime.time(9, 15, 0)

def format_time(dt: Optional[datetime.datetime]) -> Optional[str]:
    return dt.strftime("%I:%M %p") if dt else None

def format_date(d: datetime.date) -> str:
    return d.strftime("%Y-%m-%d")

def build_record_response(att: Attendance) -> AttendanceRecordResponse:
    emp = att.employee
    emp_name = f"{emp.first_name} {emp.last_name}" if emp else "Unknown"
    dept_name = emp.department.name if emp and emp.department else None

    return AttendanceRecordResponse(
        id=att.id,
        employee_id=att.employee_id,
        employee_code=emp.employee_code if emp else "",
        employee_name=emp_name,
        department_name=dept_name,
        designation=emp.designation if emp else None,
        date=format_date(att.date),
        check_in=format_time(att.check_in),
        check_out=format_time(att.check_out),
        working_hours=round(att.working_hours, 2),
        status=att.status,
        notes=att.notes
    )

@router.post("/check-in", response_model=AttendanceCheckInResponse)
def check_in(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.employee:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active employee profile associated with current user"
        )

    employee = current_user.employee
    now = datetime.datetime.now()
    today = now.date()

    # Prevent duplicate check-in on same day
    existing = db.query(Attendance).filter(
        Attendance.employee_id == employee.id,
        Attendance.date == today
    ).first()

    if existing:
        time_str = format_time(existing.check_in)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You have already checked in today at {time_str}"
        )

    # Determine status (Present vs Late)
    status_str = "Late" if now.time() > WORK_START_CUTOFF else "Present"

    new_attendance = Attendance(
        employee_id=employee.id,
        date=today,
        check_in=now,
        status=status_str,
        working_hours=0.0,
        notes=f"Checked in via web portal at {now.strftime('%I:%M %p')}"
    )

    db.add(new_attendance)
    db.commit()
    db.refresh(new_attendance)

    return AttendanceCheckInResponse(
        id=new_attendance.id,
        employee_id=employee.id,
        date=format_date(today),
        check_in=format_time(now),
        status=status_str,
        message=f"Successfully checked in at {format_time(now)}. Status: {status_str}"
    )

@router.post("/check-out", response_model=AttendanceCheckOutResponse)
def check_out(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.employee:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active employee profile associated with current user"
        )

    employee = current_user.employee
    now = datetime.datetime.now()
    today = now.date()

    attendance = db.query(Attendance).filter(
        Attendance.employee_id == employee.id,
        Attendance.date == today
    ).first()

    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must check in first before checking out."
        )

    if attendance.check_out is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You have already completed check-out today at {format_time(attendance.check_out)}"
        )

    # Record checkout timestamp and calculate working duration
    attendance.check_out = now
    duration_seconds = (now - attendance.check_in).total_seconds()
    working_hours = round(duration_seconds / 3600.0, 2)
    attendance.working_hours = max(working_hours, 0.0)

    db.commit()
    db.refresh(attendance)

    return AttendanceCheckOutResponse(
        id=attendance.id,
        employee_id=employee.id,
        date=format_date(today),
        check_in=format_time(attendance.check_in),
        check_out=format_time(now),
        working_hours=attendance.working_hours,
        status=attendance.status,
        message=f"Successfully checked out at {format_time(now)}. Total time logged: {attendance.working_hours} hours."
    )

@router.get("/status/today", response_model=TodayAttendanceStatus)
def get_today_attendance_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    now = datetime.datetime.now()
    today = now.date()

    if not current_user.employee:
        return TodayAttendanceStatus(
            checked_in=False,
            checked_out=False,
            status="NOT_CHECKED_IN",
            server_time=format_time(now)
        )

    attendance = db.query(Attendance).filter(
        Attendance.employee_id == current_user.employee.id,
        Attendance.date == today
    ).first()

    if not attendance:
        return TodayAttendanceStatus(
            checked_in=False,
            checked_out=False,
            status="NOT_CHECKED_IN",
            server_time=format_time(now)
        )

    checked_in = attendance.check_in is not None
    checked_out = attendance.check_out is not None

    if checked_out:
        ui_status = "COMPLETED"
    elif checked_in:
        ui_status = "WORKING"
    else:
        ui_status = "NOT_CHECKED_IN"

    return TodayAttendanceStatus(
        checked_in=checked_in,
        checked_out=checked_out,
        status=ui_status,
        check_in=format_time(attendance.check_in),
        check_out=format_time(attendance.check_out),
        working_hours=round(attendance.working_hours, 2),
        server_time=format_time(now),
        attendance_id=attendance.id
    )

@router.get("/my", response_model=AttendanceListResponse)
def get_my_attendance_history(
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.employee:
        return AttendanceListResponse(items=[], total=0, page=1, size=size, pages=1)

    query = db.query(Attendance).filter(Attendance.employee_id == current_user.employee.id)
    total = query.count()
    pages = math.ceil(total / size) if total > 0 else 1

    records = query.order_by(Attendance.date.desc()).offset((page - 1) * size).limit(size).all()
    items = [build_record_response(r) for r in records]

    return AttendanceListResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages
    )

@router.get("/stats", response_model=WorkforceAttendanceStats)
def get_workforce_attendance_stats(
    date_str: Optional[str] = Query(None, alias="date"),
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    target_date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date() if date_str else datetime.date.today()
    total_active_emp = db.query(Employee).filter(Employee.status == "Active").count()

    attendance_records = db.query(Attendance).filter(Attendance.date == target_date).all()
    
    checked_in_cnt = len(attendance_records)
    currently_working_cnt = sum(1 for a in attendance_records if a.check_in and not a.check_out)
    late_cnt = sum(1 for a in attendance_records if a.status == "Late")

    # On leave count
    on_leave_cnt = db.query(LeaveRequest).filter(
        LeaveRequest.status == "Approved",
        LeaveRequest.start_date <= target_date,
        LeaveRequest.end_date >= target_date
    ).count()

    not_checked_in_cnt = max(0, total_active_emp - checked_in_cnt - on_leave_cnt)

    return WorkforceAttendanceStats(
        total_employees=total_active_emp,
        currently_working=currently_working_cnt,
        checked_in=checked_in_cnt,
        late_arrivals=late_cnt,
        on_leave=on_leave_cnt,
        not_checked_in=not_checked_in_cnt,
        date=target_date.strftime("%Y-%m-%d")
    )

@router.get("", response_model=AttendanceListResponse)
def list_company_attendance(
    date_str: Optional[str] = Query(None, alias="date"),
    department_id: Optional[int] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    query = db.query(Attendance).join(Employee)

    if date_str:
        try:
            target_date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
            query = query.filter(Attendance.date == target_date)
        except ValueError:
            pass
    else:
        query = query.filter(Attendance.date == datetime.date.today())

    if department_id:
        query = query.filter(Employee.department_id == department_id)

    if status_filter:
        query = query.filter(Attendance.status == status_filter)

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

    records = query.order_by(Attendance.id.desc()).offset((page - 1) * size).limit(size).all()
    items = [build_record_response(r) for r in records]

    return AttendanceListResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages
    )
