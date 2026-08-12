from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
import datetime

class EmployeeBase(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = None
    date_of_birth: Optional[datetime.date] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    department_id: int
    designation: str
    joining_date: datetime.date
    employment_type: str = "Full-Time" # Full-Time, Part-Time, Contract, Intern
    manager_id: Optional[int] = None
    salary: float = Field(default=0.0, ge=0.0)
    status: str = "Active" # Active, Inactive, Onboarding, Terminated

class EmployeeCreate(EmployeeBase):
    password: Optional[str] = "EmpPass@123"
    role_name: Optional[str] = "EMPLOYEE" # ADMIN, HR, EMPLOYEE

class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    date_of_birth: Optional[datetime.date] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    department_id: Optional[int] = None
    designation: Optional[str] = None
    joining_date: Optional[datetime.date] = None
    employment_type: Optional[str] = None
    manager_id: Optional[int] = None
    salary: Optional[float] = None
    status: Optional[str] = None

class EmployeeResponse(EmployeeBase):
    id: int
    user_id: int
    employee_code: str
    department_name: Optional[str] = None
    manager_name: Optional[str] = None
    profile_photo: Optional[str] = None
    created_at: Optional[datetime.datetime] = None

    class Config:
        from_attributes = True

class EmployeeListResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    size: int
    pages: int

# Detailed Summary Schemas for Employee Detail View
class AttendanceSummary(BaseModel):
    total_logged: int
    present_days: int
    late_days: int
    absent_days: int
    recent_logs: List[dict]

class LeaveSummary(BaseModel):
    casual_quota: int
    casual_used: int
    sick_quota: int
    sick_used: int
    annual_quota: int
    annual_used: int
    recent_requests: List[dict]

class PayrollSummary(BaseModel):
    basic_salary: float
    allowances: float
    tax: float
    net_salary: float
    pay_period: Optional[str] = None
    payment_status: Optional[str] = None
    payslips: List[dict]

class EmployeeDetailResponse(BaseModel):
    employee: EmployeeResponse
    attendance_summary: AttendanceSummary
    leave_summary: LeaveSummary
    payroll_summary: PayrollSummary
