from sqlalchemy import Column, Integer, String, Text, Date, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base

class LeaveBalance(Base):
    __tablename__ = "leave_balances"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False, index=True)
    year = Column(Integer, nullable=False)
    casual_quota = Column(Integer, default=12)
    casual_used = Column(Integer, default=0)
    sick_quota = Column(Integer, default=10)
    sick_used = Column(Integer, default=0)
    annual_quota = Column(Integer, default=15)
    annual_used = Column(Integer, default=0)
    unpaid_used = Column(Integer, default=0)

    employee = relationship("Employee", back_populates="leave_balances")

class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False, index=True)
    leave_type = Column(String(50), nullable=False) # Casual, Sick, Annual, Unpaid
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    days_count = Column(Integer, nullable=False, default=1)
    reason = Column(Text, nullable=False)
    status = Column(String(50), nullable=False, default="Pending") # Pending, Approved, Rejected, Cancelled
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    hr_comments = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    employee = relationship("Employee", back_populates="leave_requests", foreign_keys=[employee_id])
    reviewer = relationship("User", foreign_keys=[reviewed_by_id])
