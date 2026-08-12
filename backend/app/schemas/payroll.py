from pydantic import BaseModel
from typing import Optional, List

class PayrollProcessRequest(BaseModel):
    pay_period: str  # YYYY-MM e.g. 2026-08
    allowance_percentage: float = 0.15  # 15% of basic
    tax_percentage: float = 0.12        # 12% of basic + allowances
    deduction_percentage: float = 0.05  # 5% of basic

class PayrollResponse(BaseModel):
    id: int
    employee_id: int
    employee_code: str
    employee_name: str
    department_name: str
    designation: str
    pay_period: str
    basic_salary: float
    allowances: float
    bonus: float
    deductions: float
    tax: float
    net_salary: float
    payment_status: str
    payment_date: Optional[str] = None
    payslip_id: Optional[int] = None
    payslip_number: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True

class PayrollListResponse(BaseModel):
    items: List[PayrollResponse]
    total: int
    page: int
    size: int
    pages: int
    total_net_disbursed: float
    total_tax_collected: float
    total_deductions: float

class PayslipResponse(BaseModel):
    id: int
    payroll_id: int
    employee_id: int
    employee_code: str
    employee_name: str
    department_name: str
    designation: str
    payslip_number: str
    pay_period: str
    basic_salary: float
    allowances: float
    bonus: float
    deductions: float
    tax: float
    net_salary: float
    payment_status: str
    payment_date: Optional[str] = None
    generated_at: str

    class Config:
        from_attributes = True
