from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base

class Payroll(Base):
    __tablename__ = "payroll"
    __table_args__ = (
        UniqueConstraint('employee_id', 'pay_period', name='uq_employee_pay_period'),
    )

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False, index=True)
    pay_period = Column(String(20), nullable=False) # e.g. 2026-08
    basic_salary = Column(Numeric(12, 2), nullable=False)
    allowances = Column(Numeric(12, 2), default=0.00)
    bonus = Column(Numeric(12, 2), default=0.00)
    deductions = Column(Numeric(12, 2), default=0.00)
    tax = Column(Numeric(12, 2), default=0.00)
    net_salary = Column(Numeric(12, 2), nullable=False)
    payment_status = Column(String(50), nullable=False, default="Pending") # Pending, Processed, Paid
    payment_date = Column(Date, nullable=True)
    processed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    employee = relationship("Employee", back_populates="payroll_records")
    processed_by = relationship("User", foreign_keys=[processed_by_id])
    payslip = relationship("Payslip", back_populates="payroll", uselist=False, cascade="all, delete-orphan")

class Payslip(Base):
    __tablename__ = "payslips"

    id = Column(Integer, primary_key=True, index=True)
    payroll_id = Column(Integer, ForeignKey("payroll.id"), unique=True, nullable=False)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    payslip_number = Column(String(50), unique=True, nullable=False) # e.g. NZ-PAY-202608-001
    pay_period = Column(String(20), nullable=False)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())

    payroll = relationship("Payroll", back_populates="payslip")
    employee = relationship("Employee", back_populates="payslips")
