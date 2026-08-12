import csv
import io
import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc

from app.db.database import get_db
from app.models import User, AuditLog
from app.core.rbac import require_roles
from app.schemas.audit_log import AuditLogResponse, AuditLogPaginatedResponse

router = APIRouter(prefix="/audit-logs", tags=["System Audit Logs & Compliance Engine"])

def format_dt(dt: Optional[datetime.datetime]) -> str:
    return dt.strftime("%Y-%m-%d %H:%M:%S") if dt else ""

@router.get("", response_model=AuditLogPaginatedResponse)
def get_audit_logs(
    page: int = Query(1, ge=1),
    size: int = Query(15, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search user email, action, resource, or details"),
    action: Optional[str] = Query(None, description="Filter by action e.g. AUTH_LOGIN, PAYROLL_PROCESS"),
    resource_type: Optional[str] = Query(None, description="Filter by resource e.g. Employee, Payroll, User"),
    status_filter: Optional[str] = Query(None, alias="status", description="SUCCESS, FAILURE, DENIED"),
    current_user: User = Depends(require_roles(["ADMIN"])),
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)

    # Apply search filter
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                AuditLog.user_email.ilike(search_pattern),
                AuditLog.action.ilike(search_pattern),
                AuditLog.resource_type.ilike(search_pattern),
                AuditLog.details.ilike(search_pattern)
            )
        )

    # Apply action filter
    if action and action != "ALL":
        query = query.filter(AuditLog.action == action)

    # Apply resource filter
    if resource_type and resource_type != "ALL":
        query = query.filter(AuditLog.resource_type == resource_type)

    # Apply status filter
    if status_filter and status_filter != "ALL":
        query = query.filter(AuditLog.status == status_filter)

    total = query.count()
    pages = (total + size - 1) // size if total > 0 else 1

    logs = query.order_by(desc(AuditLog.timestamp)).offset((page - 1) * size).limit(size).all()

    # Calculate action summary counts
    all_logs = db.query(AuditLog.action).all()
    actions_summary = {}
    for (act,) in all_logs:
        actions_summary[act] = actions_summary.get(act, 0) + 1

    items = [
        AuditLogResponse(
            id=log.id,
            user_id=log.user_id,
            user_email=log.user_email or "System / Anonymous",
            action=log.action,
            resource_type=log.resource_type or "N/A",
            resource_id=log.resource_id or "N/A",
            details=log.details or "",
            ip_address=log.ip_address or "127.0.0.1",
            status=log.status,
            timestamp=format_dt(log.timestamp)
        )
        for log in logs
    ]

    return AuditLogPaginatedResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages,
        actions_summary=actions_summary
    )

@router.get("/export")
def export_audit_logs_csv(
    current_user: User = Depends(require_roles(["ADMIN"])),
    db: Session = Depends(get_db)
):
    logs = db.query(AuditLog).order_by(desc(AuditLog.timestamp)).all()

    output = io.StringIO()
    writer = csv.writer(output)

    # Write CSV Header
    writer.writerow([
        "Audit Log ID", "Timestamp (UTC)", "User Email", "Action Performed",
        "Resource Type", "Resource ID", "IP Address", "Execution Status", "Event Details"
    ])

    for log in logs:
        writer.writerow([
            log.id,
            format_dt(log.timestamp),
            log.user_email or "System",
            log.action,
            log.resource_type or "N/A",
            log.resource_id or "N/A",
            log.ip_address or "127.0.0.1",
            log.status,
            log.details or ""
        ])

    output.seek(0)
    filename = f"neuzen_ai_audit_logs_{datetime.date.today().strftime('%Y%m%d')}.csv"

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
