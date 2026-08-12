from pydantic import BaseModel
from typing import List, Optional

class AnalyticsOverviewResponse(BaseModel):
    total_employees: int
    active_employees: int
    today_attendance_rate: float
    today_present_count: int
    monthly_payroll_expense: float
    pending_leave_requests: int
    active_onboarding_candidates: int

class HeadcountDepartmentItem(BaseModel):
    department_id: int
    department_name: str
    employee_count: int
    percentage: float

class AttendanceTrendItem(BaseModel):
    date: str
    present: int
    late: int
    absent: int
    attendance_rate: float

class LeaveUtilizationItem(BaseModel):
    leave_type: str
    approved: int
    pending: int
    rejected: int
    total_days: float

class PayrollTrendItem(BaseModel):
    month: str
    total_disbursement: float
    employee_count: int
    avg_salary: float
