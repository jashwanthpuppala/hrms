from pydantic import BaseModel, Field
from typing import Optional, List
import datetime

class LeaveRequestCreate(BaseModel):
    leave_type: str  # Casual, Sick, Annual, Unpaid
    start_date: str  # YYYY-MM-DD
    end_date: str    # YYYY-MM-DD
    reason: str

class LeaveReviewRequest(BaseModel):
    rejection_reason: Optional[str] = None

class LeaveBalanceResponse(BaseModel):
    id: int
    employee_id: int
    year: int
    casual_allocated: float
    casual_used: float
    casual_remaining: float
    sick_allocated: float
    sick_used: float
    sick_remaining: float
    annual_allocated: float
    annual_used: float
    annual_remaining: float

class LeaveRequestResponse(BaseModel):
    id: int
    employee_id: int
    employee_code: str
    employee_name: str
    department_name: Optional[str] = None
    designation: Optional[str] = None
    leave_type: str
    start_date: str
    end_date: str
    total_days: float
    reason: str
    status: str  # Pending, Approved, Rejected, Cancelled
    applied_on: str
    reviewed_by_name: Optional[str] = None
    reviewed_at: Optional[str] = None
    rejection_reason: Optional[str] = None

    class Config:
        from_attributes = True

class LeaveJourneyResponse(BaseModel):
    balances: LeaveBalanceResponse
    upcoming_leaves: List[LeaveRequestResponse]
    recent_requests: List[LeaveRequestResponse]

class LeaveListResponse(BaseModel):
    items: List[LeaveRequestResponse]
    total: int
    page: int
    size: int
    pages: int
