import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.db.database import get_db
from app.models import User, Notification
from app.core.rbac import get_current_user, require_roles
from app.schemas.notification import (
    NotificationCreate, NotificationResponse, NotificationListResponse
)

router = APIRouter(prefix="/notifications", tags=["Notification Center"])

def format_dt(dt: Optional[datetime.datetime]) -> str:
    return dt.strftime("%Y-%m-%d %H:%M:%S") if dt else ""

def seed_default_notifications(db: Session, user: User):
    """Seed initial welcoming notifications for new users if they have zero notifications."""
    existing_count = db.query(Notification).filter(Notification.user_id == user.id).count()
    if existing_count == 0:
        n1 = Notification(
            user_id=user.id,
            title="Welcome to NEUZEN AI HRMS Platform",
            message="Your account has been configured with role permissions. Explore attendance, leave, and payroll portals.",
            type="SUCCESS",
            is_read=False
        )
        n2 = Notification(
            user_id=user.id,
            title="Q3 Operations & Policy Update",
            message="Statutory company holidays and corporate events for Q3 have been published to the HR Operations Calendar.",
            type="INFO",
            is_read=False
        )
        db.add(n1)
        db.add(n2)
        db.commit()

@router.get("", response_model=NotificationListResponse)
def get_user_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    seed_default_notifications(db, current_user)

    notifications = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).order_by(desc(Notification.created_at)).all()

    unread_count = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False
    ).count()

    items = [
        NotificationResponse(
            id=n.id,
            user_id=n.user_id,
            title=n.title,
            message=n.message,
            type=n.type or "INFO",
            is_read=n.is_read,
            created_at=format_dt(n.created_at)
        )
        for n in notifications
    ]

    return NotificationListResponse(
        notifications=items,
        total_count=len(items),
        unread_count=unread_count
    )

@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_as_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    n = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id
    ).first()

    if not n:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found."
        )

    n.is_read = True
    db.commit()
    db.refresh(n)

    return NotificationResponse(
        id=n.id,
        user_id=n.user_id,
        title=n.title,
        message=n.message,
        type=n.type or "INFO",
        is_read=n.is_read,
        created_at=format_dt(n.created_at)
    )

@router.post("/read-all")
def mark_all_notifications_as_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False
    ).update({"is_read": True}, synchronize_session=False)

    db.commit()

    return {"message": "All notifications marked as read."}

@router.post("", status_code=status.HTTP_201_CREATED)
def send_notification(
    payload: NotificationCreate,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    if payload.user_id:
        target_users = db.query(User).filter(User.id == payload.user_id).all()
    else:
        # Broadcast to all active users
        target_users = db.query(User).filter(User.is_active == True).all()

    if not target_users:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No target user(s) found to receive notification."
        )

    created_notifications = []
    for u in target_users:
        n = Notification(
            user_id=u.id,
            title=payload.title,
            message=payload.message,
            type=payload.type or "INFO",
            is_read=False
        )
        db.add(n)
        created_notifications.append(n)

    db.commit()

    return {
        "message": f"Successfully sent notification to {len(created_notifications)} recipient(s).",
        "recipients_count": len(created_notifications)
    }
