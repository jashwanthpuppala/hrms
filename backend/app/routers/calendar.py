import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.db.database import get_db
from app.models import User, Employee, CalendarEvent, Holiday, LeaveRequest, Onboarding
from app.core.rbac import require_roles
from app.schemas.calendar import (
    CalendarEventCreate, HolidayCreate, UnifiedCalendarEvent, CalendarMonthResponse
)

router = APIRouter(prefix="/calendar", tags=["HR Calendar & Company Holidays"])

def format_date(d: Optional[datetime.date]) -> str:
    return d.strftime("%Y-%m-%d") if d else ""

@router.get("/events", response_model=CalendarMonthResponse)
def get_consolidated_calendar_events(
    month: Optional[str] = Query(None, description="Format YYYY-MM e.g. 2026-08"),
    current_user: User = Depends(require_roles(["ADMIN", "HR", "EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    if not month:
        month = datetime.date.today().strftime("%Y-%m")

    try:
        year_num, month_num = map(int, month.split("-"))
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid month format. Use YYYY-MM."
        )

    start_of_month = datetime.date(year_num, month_num, 1)
    if month_num == 12:
        end_of_month = datetime.date(year_num + 1, 1, 1) - datetime.timedelta(days=1)
    else:
        end_of_month = datetime.date(year_num, month_num + 1, 1) - datetime.timedelta(days=1)

    unified: List[UnifiedCalendarEvent] = []

    # 1. Custom Calendar Events
    events = db.query(CalendarEvent).filter(
        and_(
            CalendarEvent.start_date <= end_of_month,
            CalendarEvent.end_date >= start_of_month
        )
    ).all()

    for ev in events:
        unified.append(
            UnifiedCalendarEvent(
                id=f"event-{ev.id}",
                source_id=ev.id,
                title=ev.title,
                event_type=ev.event_type,
                start_date=format_date(ev.start_date),
                end_date=format_date(ev.end_date),
                description=ev.description or "",
                category="Company"
            )
        )

    # 2. Statutory Holidays
    holidays = db.query(Holiday).filter(
        and_(
            Holiday.date >= start_of_month,
            Holiday.date <= end_of_month
        )
    ).all()

    for h in holidays:
        unified.append(
            UnifiedCalendarEvent(
                id=f"holiday-{h.id}",
                source_id=h.id,
                title=f"🎉 {h.title}" if not h.is_optional else f"🌟 {h.title} (Optional)",
                event_type="Holiday",
                start_date=format_date(h.date),
                end_date=format_date(h.date),
                description=h.description or "Official Company Statutory Holiday",
                category="Holiday"
            )
        )

    # 3. Approved Employee Leaves
    leaves = db.query(LeaveRequest).filter(
        and_(
            LeaveRequest.status == "Approved",
            LeaveRequest.start_date <= end_of_month,
            LeaveRequest.end_date >= start_of_month
        )
    ).all()

    for lv in leaves:
        emp = lv.employee
        emp_name = f"{emp.first_name} {emp.last_name}" if emp else "Employee"
        dept_name = emp.department.name if (emp and emp.department) else None

        unified.append(
            UnifiedCalendarEvent(
                id=f"leave-{lv.id}",
                source_id=lv.id,
                title=f"🏖️ {emp_name} - {lv.leave_type} Leave",
                event_type="Leave",
                start_date=format_date(lv.start_date),
                end_date=format_date(lv.end_date),
                description=f"Approved leave for {lv.days_count} days. Reason: {lv.reason}",
                category="Personal",
                employee_name=emp_name,
                department_name=dept_name
            )
        )

    # 4. Onboarding Candidates Joining Dates
    onboardings = db.query(Onboarding).filter(
        and_(
            Onboarding.joining_date >= start_of_month,
            Onboarding.joining_date <= end_of_month,
            Onboarding.status != "Cancelled"
        )
    ).all()

    for ob in onboardings:
        dept_name = ob.department.name if ob.department else None
        unified.append(
            UnifiedCalendarEvent(
                id=f"onboarding-{ob.id}",
                source_id=ob.id,
                title=f"🚀 Welcome {ob.candidate_name} ({ob.position})",
                event_type="Onboarding",
                start_date=format_date(ob.joining_date),
                end_date=format_date(ob.joining_date),
                description=f"New candidate joining {dept_name or 'Operations'} as {ob.position}.",
                category="HR",
                employee_name=ob.candidate_name,
                department_name=dept_name
            )
        )

    # Calculate counts
    holidays_count = len(holidays)
    leaves_count = len(leaves)
    onboarding_count = len(onboardings)
    company_count = len(events)

    return CalendarMonthResponse(
        month=month,
        events=unified,
        total_events=len(unified),
        holidays_count=holidays_count,
        leaves_count=leaves_count,
        onboarding_count=onboarding_count,
        company_events_count=company_count
    )

@router.post("/events", response_model=UnifiedCalendarEvent, status_code=status.HTTP_201_CREATED)
def create_calendar_event(
    payload: CalendarEventCreate,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    try:
        s_date = datetime.datetime.strptime(payload.start_date, "%Y-%m-%d").date()
        e_date = datetime.datetime.strptime(payload.end_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Use YYYY-MM-DD."
        )

    if e_date < s_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date cannot be before start date."
        )

    new_ev = CalendarEvent(
        title=payload.title,
        event_type=payload.event_type,
        start_date=s_date,
        end_date=e_date,
        description=payload.description,
        created_by_id=current_user.id,
        is_public=payload.is_public
    )

    db.add(new_ev)
    db.commit()
    db.refresh(new_ev)

    return UnifiedCalendarEvent(
        id=f"event-{new_ev.id}",
        source_id=new_ev.id,
        title=new_ev.title,
        event_type=new_ev.event_type,
        start_date=format_date(new_ev.start_date),
        end_date=format_date(new_ev.end_date),
        description=new_ev.description or "",
        category="Company"
    )

@router.post("/holidays", status_code=status.HTTP_201_CREATED)
def add_company_holiday(
    payload: HolidayCreate,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    try:
        h_date = datetime.datetime.strptime(payload.date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Use YYYY-MM-DD."
        )

    existing = db.query(Holiday).filter(Holiday.date == h_date).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A holiday already exists for date {payload.date}."
        )

    new_h = Holiday(
        title=payload.title,
        date=h_date,
        description=payload.description,
        is_optional=payload.is_optional
    )

    db.add(new_h)
    db.commit()
    db.refresh(new_h)

    return {
        "id": new_h.id,
        "title": new_h.title,
        "date": format_date(new_h.date),
        "description": new_h.description,
        "is_optional": new_h.is_optional
    }

@router.get("/holidays")
def list_company_holidays(
    current_user: User = Depends(require_roles(["ADMIN", "HR", "EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    holidays = db.query(Holiday).order_by(Holiday.date.asc()).all()
    return [
        {
            "id": h.id,
            "title": h.title,
            "date": format_date(h.date),
            "description": h.description,
            "is_optional": h.is_optional
        }
        for h in holidays
    ]
