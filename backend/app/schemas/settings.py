from pydantic import BaseModel
from typing import Optional, List

class SystemSettingResponse(BaseModel):
    id: int
    company_name: str
    company_email: str
    company_phone: str
    company_website: str
    company_address: str
    timezone: str
    currency: str
    fiscal_year_start: str
    work_start_time: str
    work_end_time: str
    casual_leave_quota: int
    sick_leave_quota: int
    earned_leave_quota: int
    auto_approve_leaves: bool
    audit_logging_enabled: bool
    updated_at: str

class SystemSettingUpdate(BaseModel):
    company_name: Optional[str] = None
    company_email: Optional[str] = None
    company_phone: Optional[str] = None
    company_website: Optional[str] = None
    company_address: Optional[str] = None
    timezone: Optional[str] = None
    currency: Optional[str] = None
    fiscal_year_start: Optional[str] = None
    work_start_time: Optional[str] = None
    work_end_time: Optional[str] = None
    casual_leave_quota: Optional[int] = None
    sick_leave_quota: Optional[int] = None
    earned_leave_quota: Optional[int] = None
    auto_approve_leaves: Optional[bool] = None
    audit_logging_enabled: Optional[bool] = None

class RoleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    user_count: int
