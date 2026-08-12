import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models import SystemSetting, Role, User
from app.core.rbac import get_current_user, require_roles
from app.schemas.settings import SystemSettingResponse, SystemSettingUpdate, RoleResponse
from app.core.audit import log_audit_event

router = APIRouter(prefix="/settings", tags=["System Settings & RBAC Management"])

def format_dt(dt) -> str:
    return dt.strftime("%Y-%m-%d %H:%M:%S") if dt else ""

def get_or_create_settings(db: Session) -> SystemSetting:
    setting = db.query(SystemSetting).first()
    if not setting:
        setting = SystemSetting(
            company_name="NEUZEN AI HRMS Platform",
            company_email="admin@neuzenai.com",
            company_phone="+1 (800) 555-0199",
            company_website="https://neuzenai.com",
            company_address="100 Technology Plaza, San Francisco, CA 94105",
            timezone="UTC",
            currency="USD ($)",
            fiscal_year_start="January 1",
            work_start_time="09:00",
            work_end_time="18:00",
            casual_leave_quota=12,
            sick_leave_quota=10,
            earned_leave_quota=15,
            auto_approve_leaves=False,
            audit_logging_enabled=True
        )
        db.add(setting)
        db.commit()
        db.refresh(setting)
    return setting

@router.get("", response_model=SystemSettingResponse)
def get_system_settings(
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    setting = get_or_create_settings(db)
    return SystemSettingResponse(
        id=setting.id,
        company_name=setting.company_name,
        company_email=setting.company_email,
        company_phone=setting.company_phone,
        company_website=setting.company_website,
        company_address=setting.company_address,
        timezone=setting.timezone,
        currency=setting.currency,
        fiscal_year_start=setting.fiscal_year_start,
        work_start_time=setting.work_start_time,
        work_end_time=setting.work_end_time,
        casual_leave_quota=setting.casual_leave_quota,
        sick_leave_quota=setting.sick_leave_quota,
        earned_leave_quota=setting.earned_leave_quota,
        auto_approve_leaves=setting.auto_approve_leaves,
        audit_logging_enabled=setting.audit_logging_enabled,
        updated_at=format_dt(setting.updated_at)
    )

@router.put("", response_model=SystemSettingResponse)
def update_system_settings(
    payload: SystemSettingUpdate,
    current_user = Depends(require_roles(["ADMIN"])),
    db: Session = Depends(get_db)
):
    setting = get_or_create_settings(db)

    update_data = payload.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(setting, field, value)

    db.commit()
    db.refresh(setting)

    # Log Security Audit Event
    log_audit_event(
        db=db,
        user_id=current_user.id,
        user_email=current_user.email,
        action="SETTINGS_UPDATE",
        resource_type="SystemSetting",
        resource_id=setting.id,
        details=f"Updated company system settings: {list(update_data.keys())}"
    )

    return SystemSettingResponse(
        id=setting.id,
        company_name=setting.company_name,
        company_email=setting.company_email,
        company_phone=setting.company_phone,
        company_website=setting.company_website,
        company_address=setting.company_address,
        timezone=setting.timezone,
        currency=setting.currency,
        fiscal_year_start=setting.fiscal_year_start,
        work_start_time=setting.work_start_time,
        work_end_time=setting.work_end_time,
        casual_leave_quota=setting.casual_leave_quota,
        sick_leave_quota=setting.sick_leave_quota,
        earned_leave_quota=setting.earned_leave_quota,
        auto_approve_leaves=setting.auto_approve_leaves,
        audit_logging_enabled=setting.audit_logging_enabled,
        updated_at=format_dt(setting.updated_at)
    )

@router.get("/roles", response_model=List[RoleResponse])
def get_system_roles(
    current_user = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    roles = db.query(Role).all()
    results = []
    for r in roles:
        user_count = db.query(User).filter(User.role_id == r.id).count()
        results.append(RoleResponse(
            id=r.id,
            name=r.name,
            description=r.description or f"{r.name} Role Access",
            user_count=user_count
        ))
    return results
