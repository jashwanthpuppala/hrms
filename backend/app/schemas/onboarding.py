from pydantic import BaseModel
from typing import Optional, List
import datetime

class OnboardingCreate(BaseModel):
    candidate_name: str
    email: str
    phone: str
    position: str
    department_id: int
    joining_date: str  # YYYY-MM-DD
    salary: float
    employment_type: str = "Full-Time"  # Full-Time, Part-Time, Contract, Intern
    reporting_manager_id: Optional[int] = None

class OnboardingUpdate(BaseModel):
    status: Optional[str] = None  # Initiated, Documents Pending, In Progress, Completed, Cancelled
    position: Optional[str] = None
    salary: Optional[float] = None
    joining_date: Optional[str] = None

class OnboardingResponse(BaseModel):
    id: int
    candidate_name: str
    email: str
    phone: str
    position: str
    department_id: int
    department_name: Optional[str] = None
    joining_date: str
    salary: float
    employment_type: str
    reporting_manager_id: Optional[int] = None
    reporting_manager_name: Optional[str] = None
    status: str
    has_offer_letter: bool = False
    offer_letter_id: Optional[int] = None
    created_at: str
    updated_at: Optional[str] = None

    class Config:
        from_attributes = True

class OnboardingListResponse(BaseModel):
    items: List[OnboardingResponse]
    total: int
    page: int
    size: int
    pages: int
