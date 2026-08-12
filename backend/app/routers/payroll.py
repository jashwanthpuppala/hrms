import datetime
import math
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.db.database import get_db
from app.models import User, Employee, Department, Payroll, Payslip
from app.core.rbac import require_roles
from app.schemas.payroll import (
    PayrollProcessRequest, PayrollResponse, PayrollListResponse, PayslipResponse
)

router = APIRouter(prefix="", tags=["Payroll & Payslip Engine"])

def format_date(d: Optional[datetime.date]) -> Optional[str]:
    return d.strftime("%Y-%m-%d") if d else None

def format_datetime(dt: Optional[datetime.datetime]) -> Optional[str]:
    return dt.strftime("%Y-%m-%d %I:%M %p") if dt else None

def build_payroll_response(p: Payroll) -> PayrollResponse:
    emp = p.employee
    emp_code = emp.employee_code if emp else "NZ-0000"
    emp_name = f"{emp.first_name} {emp.last_name}" if emp else "Employee"
    dept_name = emp.department.name if (emp and emp.department) else "Operations"
    designation = emp.designation if emp else "Staff"

    payslip_id = p.payslip.id if p.payslip else None
    payslip_num = p.payslip.payslip_number if p.payslip else None

    return PayrollResponse(
        id=p.id,
        employee_id=p.employee_id,
        employee_code=emp_code,
        employee_name=emp_name,
        department_name=dept_name,
        designation=designation,
        pay_period=p.pay_period,
        basic_salary=float(p.basic_salary),
        allowances=float(p.allowances),
        bonus=float(p.bonus),
        deductions=float(p.deductions),
        tax=float(p.tax),
        net_salary=float(p.net_salary),
        payment_status=p.payment_status,
        payment_date=format_date(p.payment_date),
        payslip_id=payslip_id,
        payslip_number=payslip_num,
        created_at=format_datetime(p.created_at) or ""
    )

def build_payslip_response(ps: Payslip) -> PayslipResponse:
    p = ps.payroll
    emp = ps.employee
    emp_code = emp.employee_code if emp else "NZ-0000"
    emp_name = f"{emp.first_name} {emp.last_name}" if emp else "Employee"
    dept_name = emp.department.name if (emp and emp.department) else "Operations"
    designation = emp.designation if emp else "Staff"

    return PayslipResponse(
        id=ps.id,
        payroll_id=ps.payroll_id,
        employee_id=ps.employee_id,
        employee_code=emp_code,
        employee_name=emp_name,
        department_name=dept_name,
        designation=designation,
        payslip_number=ps.payslip_number,
        pay_period=ps.pay_period,
        basic_salary=float(p.basic_salary),
        allowances=float(p.allowances),
        bonus=float(p.bonus),
        deductions=float(p.deductions),
        tax=float(p.tax),
        net_salary=float(p.net_salary),
        payment_status=p.payment_status,
        payment_date=format_date(p.payment_date),
        generated_at=format_datetime(ps.generated_at) or ""
    )

@router.post("/payroll/process", response_model=List[PayrollResponse], status_code=status.HTTP_201_CREATED)
def process_batch_payroll(
    payload: PayrollProcessRequest,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    pay_period = payload.pay_period.strip()
    if not pay_period:
        pay_period = datetime.date.today().strftime("%Y-%m")

    # Fetch all active employees
    employees = db.query(Employee).filter(Employee.status == "Active").all()
    if not employees:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active employees found to process payroll."
        )

    results = []
    today = datetime.date.today()

    for emp in employees:
        # Check if payroll already exists for this pay period
        existing = db.query(Payroll).filter(
            and_(Payroll.employee_id == emp.id, Payroll.pay_period == pay_period)
        ).first()

        if existing:
            results.append(build_payroll_response(existing))
            continue

        monthly_basic = float(emp.salary) / 12.0
        allowances = monthly_basic * payload.allowance_percentage
        bonus = 0.0
        taxable = monthly_basic + allowances
        tax = taxable * payload.tax_percentage
        deductions = monthly_basic * payload.deduction_percentage

        net_salary = max(0.0, monthly_basic + allowances + bonus - deductions - tax)

        new_payroll = Payroll(
            employee_id=emp.id,
            pay_period=pay_period,
            basic_salary=round(monthly_basic, 2),
            allowances=round(allowances, 2),
            bonus=round(bonus, 2),
            deductions=round(deductions, 2),
            tax=round(tax, 2),
            net_salary=round(net_salary, 2),
            payment_status="Processed",
            payment_date=today,
            processed_by_id=current_user.id
        )

        db.add(new_payroll)
        db.flush()

        # Generate unique payslip record
        period_str = pay_period.replace("-", "")
        payslip_num = f"NZ-PAY-{period_str}-{emp.id:04d}"

        new_payslip = Payslip(
            payroll_id=new_payroll.id,
            employee_id=emp.id,
            payslip_number=payslip_num,
            pay_period=pay_period
        )

        db.add(new_payslip)
        db.flush()
        db.refresh(new_payroll)

        results.append(build_payroll_response(new_payroll))

    db.commit()
    return results

@router.get("/payroll", response_model=PayrollListResponse)
def list_company_payroll(
    pay_period: Optional[str] = Query(None),
    department_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    query = db.query(Payroll).join(Employee)

    if pay_period:
        query = query.filter(Payroll.pay_period == pay_period)

    if department_id:
        query = query.filter(Employee.department_id == department_id)

    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Employee.first_name.ilike(pattern),
                Employee.last_name.ilike(pattern),
                Employee.employee_code.ilike(pattern)
            )
        )

    total = query.count()
    pages = math.ceil(total / size) if total > 0 else 1

    records = query.order_by(Payroll.id.desc()).offset((page - 1) * size).limit(size).all()

    # Aggregate financial metrics
    all_filtered = query.all()
    total_net = sum(float(r.net_salary) for r in all_filtered)
    total_tax = sum(float(r.tax) for r in all_filtered)
    total_ded = sum(float(r.deductions) for r in all_filtered)

    items = [build_payroll_response(r) for r in records]

    return PayrollListResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages,
        total_net_disbursed=round(total_net, 2),
        total_tax_collected=round(total_tax, 2),
        total_deductions=round(total_ded, 2)
    )

@router.get("/payroll/my", response_model=List[PayrollResponse])
def list_my_payroll(
    current_user: User = Depends(require_roles(["ADMIN", "HR", "EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    if not current_user.employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee profile not found for current user."
        )

    records = db.query(Payroll).filter(
        Payroll.employee_id == current_user.employee.id
    ).order_by(Payroll.pay_period.desc()).all()

    return [build_payroll_response(r) for r in records]

@router.get("/payslips/{payslip_id}", response_model=PayslipResponse)
def get_payslip(
    payslip_id: int,
    current_user: User = Depends(require_roles(["ADMIN", "HR", "EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    ps = db.query(Payslip).filter(Payslip.id == payslip_id).first()
    if not ps:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payslip record not found."
        )

    # RBAC Guard: EMPLOYEE role can only view their own payslips
    if current_user.role.name == "EMPLOYEE":
        if not current_user.employee or current_user.employee.id != ps.employee_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Permission denied. You can only access your own payslips."
            )

    return build_payslip_response(ps)
