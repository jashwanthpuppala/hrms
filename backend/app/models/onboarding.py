from sqlalchemy import Column, Integer, String, Date, Numeric, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base

class Onboarding(Base):
    __tablename__ = "onboarding"

    id = Column(Integer, primary_key=True, index=True)
    candidate_name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=True)
    position = Column(String(100), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    joining_date = Column(Date, nullable=False)
    salary = Column(Numeric(12, 2), nullable=False)
    employment_type = Column(String(50), nullable=False, default="Full-Time")
    reporting_manager_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    status = Column(String(50), nullable=False, default="Initiated") # Initiated, Documents Pending, In Progress, Completed, Cancelled

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    department = relationship("Department", back_populates="onboarding_candidates")
    reporting_manager = relationship("Employee", foreign_keys=[reporting_manager_id])
    offer_letter = relationship("OfferLetter", back_populates="onboarding", uselist=False)
