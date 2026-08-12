from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime
from sqlalchemy.sql import func
from app.db.database import Base

class SystemSetting(Base):
    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(150), nullable=False, default="NEUZEN AI HRMS Platform")
    company_email = Column(String(100), nullable=False, default="admin@neuzenai.com")
    company_phone = Column(String(50), nullable=False, default="+1 (800) 555-0199")
    company_website = Column(String(150), nullable=False, default="https://neuzenai.com")
    company_address = Column(Text, nullable=False, default="100 Technology Plaza, San Francisco, CA 94105")
    timezone = Column(String(50), nullable=False, default="UTC")
    currency = Column(String(10), nullable=False, default="USD ($)")
    fiscal_year_start = Column(String(20), nullable=False, default="January 1")
    work_start_time = Column(String(10), nullable=False, default="09:00")
    work_end_time = Column(String(10), nullable=False, default="18:00")
    casual_leave_quota = Column(Integer, nullable=False, default=12)
    sick_leave_quota = Column(Integer, nullable=False, default=10)
    earned_leave_quota = Column(Integer, nullable=False, default=15)
    auto_approve_leaves = Column(Boolean, nullable=False, default=False)
    audit_logging_enabled = Column(Boolean, nullable=False, default=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
