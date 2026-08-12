from pydantic import BaseModel
from typing import Optional, List
import datetime

class AttendanceCheckInResponse(BaseModel):
    id: int
    employee_id: int
    date: str
    check_in: str
    status: str
    message: str

class AttendanceCheckOutResponse(BaseModel):
    id: int
    employee_id: int
    date: str
    check_in: str
    check_out: str
    working_hours: float
    status: str
    message: str

class TodayAttendanceStatus(BaseModel):
    checked_in: bool
    checked_out: bool
    status: str # NOT_CHECKED_IN, PRESENT, LATE, COMPLETED
    check_in: Optional[str] = None
    check_out: Optional[str] = None
    working_hours: float = 0.0
    server_time: str
    attendance_id: Optional[int] = None

class AttendanceRecordResponse(BaseModel):
    id: int
    employee_id: int
    employee_code: str
    employee_name: str
    department_name: Optional[str] = None
    designation: Optional[str] = None
    date: str
    check_in: Optional[str] = None
    check_out: Optional[str] = None
    working_hours: float
    status: str
    notes: Optional[str] = None

    class Config:
        from_attributes = True

class AttendanceListResponse(BaseModel):
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    size: int
    pages: int

class WorkforceAttendanceStats(BaseModel):
    total_employees: int
    currently_working: int
    checked_in: int
    late_arrivals: int
    on_leave: int
    not_checked_in: int
    date: str
