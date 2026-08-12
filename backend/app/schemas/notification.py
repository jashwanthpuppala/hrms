from pydantic import BaseModel
from typing import Optional, List

class NotificationCreate(BaseModel):
    user_id: Optional[int] = None  # None = broadcast to all active users
    title: str
    message: str
    type: Optional[str] = "INFO"   # INFO, SUCCESS, WARNING, DANGER

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str
    is_read: bool
    created_at: str

class NotificationListResponse(BaseModel):
    notifications: List[NotificationResponse]
    total_count: int
    unread_count: int
