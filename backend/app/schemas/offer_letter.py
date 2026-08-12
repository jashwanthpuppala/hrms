from pydantic import BaseModel
from typing import Optional, List
import datetime

class OfferLetterCreate(BaseModel):
    onboarding_id: int
    terms: Optional[str] = None

class OfferLetterResponse(BaseModel):
    id: int
    onboarding_id: int
    candidate_name: str
    email: str
    position: str
    department_name: str
    joining_date: str
    salary: float
    employment_type: str
    reporting_manager_name: Optional[str] = None
    terms: Optional[str] = None
    issued_date: str

    class Config:
        from_attributes = True
