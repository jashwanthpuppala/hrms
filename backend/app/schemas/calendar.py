from pydantic import BaseModel
from typing import Optional, List

class CalendarEventCreate(BaseModel):
    title: str
    event_type: str  # Leave, Holiday, Onboarding, Company Event
    start_date: str  # YYYY-MM-DD
    end_date: str    # YYYY-MM-DD
    description: Optional[str] = None
    is_public: bool = True

class HolidayCreate(BaseModel):
    title: str
    date: str        # YYYY-MM-DD
    description: Optional[str] = None
    is_optional: bool = False

class UnifiedCalendarEvent(BaseModel):
    id: str          # e.g. "event-1", "holiday-2", "leave-3", "onboarding-4"
    source_id: int
    title: str
    event_type: str  # Leave, Holiday, Onboarding, Company Event
    start_date: str
    end_date: str
    description: Optional[str] = None
    category: str    # "Company", "Holiday", "HR", "Personal"
    employee_name: Optional[str] = None
    department_name: Optional[str] = None

class CalendarMonthResponse(BaseModel):
    month: str       # YYYY-MM e.g. 2026-08
    events: List[UnifiedCalendarEvent]
    total_events: int
    holidays_count: int
    leaves_count: int
    onboarding_count: int
    company_events_count: int
