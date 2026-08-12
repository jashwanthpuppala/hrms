from sqlalchemy import Column, Integer, String, Text, Date, Numeric, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base

class OfferLetter(Base):
    __tablename__ = "offer_letters"

    id = Column(Integer, primary_key=True, index=True)
    onboarding_id = Column(Integer, ForeignKey("onboarding.id"), unique=True, nullable=False)
    candidate_name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False)
    position = Column(String(100), nullable=False)
    department_name = Column(String(100), nullable=False)
    joining_date = Column(Date, nullable=False)
    salary = Column(Numeric(12, 2), nullable=False)
    employment_type = Column(String(50), nullable=False)
    reporting_manager_name = Column(String(100), nullable=False)
    terms = Column(Text, nullable=False)
    issued_date = Column(Date, nullable=False, server_default=func.current_date())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    onboarding = relationship("Onboarding", back_populates="offer_letter")
