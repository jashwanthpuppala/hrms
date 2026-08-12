from typing import Optional
from sqlalchemy.orm import Session
from app.models.audit_log import AuditLog

def log_audit_event(
    db: Session,
    action: str,
    resource_type: Optional[str] = None,
    resource_id: Optional[str] = None,
    details: Optional[str] = None,
    user_id: Optional[int] = None,
    user_email: Optional[str] = None,
    ip_address: Optional[str] = "127.0.0.1",
    status: str = "SUCCESS"
) -> AuditLog:
    """Helper to append immutable audit log records to PostgreSQL audit_logs table."""
    audit = AuditLog(
        user_id=user_id,
        user_email=user_email,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id) if resource_id else None,
        details=details,
        ip_address=ip_address,
        status=status
    )
    db.add(audit)
    db.commit()
    db.refresh(audit)
    return audit
