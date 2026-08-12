from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional, List
import math
import datetime

from app.db.database import get_db
from app.models import User, Role, Department, Employee, Attendance, LeaveBalance, LeaveRequest, Payroll, Payslip
from app.core.security import get_password_hash
from app.core.rbac import get_current_user, require_roles
from app.schemas.employee import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListResponse,
    EmployeeDetailResponse, AttendanceSummary, LeaveSummary, PayrollSummary
)

router = APIRouter(prefix="/employees", tags=["Employee Management"])

def build_employee_response(emp: Employee) -> EmployeeResponse:
    dept_name = emp.department.name if emp.department else None
    mgr_name = f"{emp.manager.first_name} {emp.manager.last_name}" if emp.manager else None

    return EmployeeResponse(
        id=emp.id,
        user_id=emp.user_id,
        employee_code=emp.employee_code,
        first_name=emp.first_name,
        last_name=emp.last_name,
        email=emp.email,
        phone=emp.phone,
        date_of_birth=emp.date_of_birth,
        gender=emp.gender,
        address=emp.address,
        department_id=emp.department_id,
        department_name=dept_name,
        designation=emp.designation,
        joining_date=emp.joining_date,
        employment_type=emp.employment_type,
        manager_id=emp.manager_id,
        manager_name=mgr_name,
        salary=float(emp.salary) if emp.salary else 0.0,
        status=emp.status,
        profile_photo=emp.profile_photo,
        created_at=emp.created_at
    )

@router.get("", response_model=EmployeeListResponse)
def list_employees(
    search: Optional[str] = Query(None, description="Search by name, email, or employee code"),
    department_id: Optional[int] = Query(None, description="Filter by department ID"),
    status: Optional[str] = Query(None, description="Filter by status (Active, Inactive, Onboarding)"),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    query = db.query(Employee)

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Employee.first_name.ilike(search_pattern),
                Employee.last_name.ilike(search_pattern),
                Employee.email.ilike(search_pattern),
                Employee.employee_code.ilike(search_pattern),
                Employee.designation.ilike(search_pattern)
            )
        )

    if department_id:
        query = query.filter(Employee.department_id == department_id)

    if status:
        query = query.filter(Employee.status == status)

    total = query.count()
    pages = math.ceil(total / size) if total > 0 else 1

    employees = query.order_by(Employee.id.desc()).offset((page - 1) * size).limit(size).all()
    items = [build_employee_response(e) for e in employees]

    return EmployeeListResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages
    )

@router.post("", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
def create_employee(
    payload: EmployeeCreate,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    # Check if email already exists
    existing_user = db.query(User).filter(User.email == payload.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An account with email '{payload.email}' already exists"
        )

    # Check department exists
    dept = db.query(Department).filter(Department.id == payload.department_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Department with ID {payload.department_id} not found"
        )

    # Auto-generate unique Employee Code (e.g. NZ-1007)
    last_emp = db.query(Employee).order_by(Employee.id.desc()).first()
    next_num = (last_emp.id + 1001) if last_emp else 1001
    employee_code = f"NZ-{next_num}"

    # Fetch role
    role_obj = db.query(Role).filter(Role.name == (payload.role_name or "EMPLOYEE")).first()
    if not role_obj:
        role_obj = db.query(Role).filter(Role.name == "EMPLOYEE").first()

    # 1. Create User account
    new_user = User(
        email=payload.email,
        hashed_password=get_password_hash(payload.password or "EmpPass@123"),
        role_id=role_obj.id,
        is_active=(payload.status == "Active")
    )
    db.add(new_user)
    db.flush()

    # 2. Create Employee profile
    new_emp = Employee(
        user_id=new_user.id,
        employee_code=employee_code,
        first_name=payload.first_name,
        last_name=payload.last_name,
        email=payload.email,
        phone=payload.phone,
        date_of_birth=payload.date_of_birth,
        gender=payload.gender,
        address=payload.address,
        department_id=payload.department_id,
        designation=payload.designation,
        joining_date=payload.joining_date,
        employment_type=payload.employment_type,
        manager_id=payload.manager_id,
        salary=payload.salary,
        status=payload.status
    )
    db.add(new_emp)
    db.flush()

    # 3. Auto-initialize Leave Balance
    current_year = datetime.date.today().year
    leave_bal = LeaveBalance(
        employee_id=new_emp.id,
        year=current_year,
        casual_quota=12, casual_used=0,
        sick_quota=10, sick_used=0,
        annual_quota=15, annual_used=0,
        unpaid_used=0
    )
    db.add(leave_bal)

    db.commit()
    db.refresh(new_emp)

    return build_employee_response(new_emp)

@router.get("/me", response_model=EmployeeResponse)
def get_my_employee_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee profile not found for current user"
        )
    return build_employee_response(current_user.employee)

@router.get("/{id}", response_model=EmployeeDetailResponse)
def get_employee_detail(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    emp = db.query(Employee).filter(Employee.id == id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {id} not found"
        )

    # Permission check: ADMIN/HR can view any, EMPLOYEE can only view self
    if current_user.role.name == "EMPLOYEE" and (not current_user.employee or current_user.employee.id != id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are only authorized to view your own employee profile"
        )

    # Attendance summary
    att_records = db.query(Attendance).filter(Attendance.employee_id == emp.id).order_by(Attendance.date.desc()).all()
    present_cnt = sum(1 for a in att_records if a.status == "Present")
    late_cnt = sum(1 for a in att_records if a.status == "Late")
    absent_cnt = sum(1 for a in att_records if a.status in ["Absent", "Leave"])
    recent_att = [
        {
            "id": a.id,
            "date": a.date.strftime("%Y-%m-%d"),
            "status": a.status,
            "working_hours": a.working_hours,
            "check_in": a.check_in.strftime("%H:%M") if a.check_in else None,
            "check_out": a.check_out.strftime("%H:%M") if a.check_out else None
        }
        for a in att_records[:5]
    ]
    att_summary = AttendanceSummary(
        total_logged=len(att_records),
        present_days=present_cnt,
        late_days=late_cnt,
        absent_days=absent_cnt,
        recent_logs=recent_att
    )

    # Leave summary
    current_year = datetime.date.today().year
    lb = db.query(LeaveBalance).filter(LeaveBalance.employee_id == emp.id, LeaveBalance.year == current_year).first()
    l_requests = db.query(LeaveRequest).filter(LeaveRequest.employee_id == emp.id).order_by(LeaveRequest.id.desc()).all()
    recent_leaves = [
        {
            "id": r.id,
            "leave_type": r.leave_type,
            "start_date": r.start_date.strftime("%Y-%m-%d"),
            "end_date": r.end_date.strftime("%Y-%m-%d"),
            "days_count": r.days_count,
            "status": r.status,
            "reason": r.reason
        }
        for r in l_requests[:5]
    ]
    leave_summary = LeaveSummary(
        casual_quota=lb.casual_quota if lb else 12,
        casual_used=lb.casual_used if lb else 0,
        sick_quota=lb.sick_quota if lb else 10,
        sick_used=lb.sick_used if lb else 0,
        annual_quota=lb.annual_quota if lb else 15,
        annual_used=lb.annual_used if lb else 0,
        recent_requests=recent_leaves
    )

    # Payroll summary
    payroll_rec = db.query(Payroll).filter(Payroll.employee_id == emp.id).order_by(Payroll.id.desc()).first()
    payslips = db.query(Payslip).filter(Payslip.employee_id == emp.id).order_by(Payslip.id.desc()).all()
    recent_slips = [
        {
            "id": p.id,
            "payslip_number": p.payslip_number,
            "pay_period": p.pay_period,
            "generated_at": p.generated_at.strftime("%Y-%m-%d") if p.generated_at else None
        }
        for p in payslips[:5]
    ]
    payroll_summary = PayrollSummary(
        basic_salary=float(payroll_rec.basic_salary) if payroll_rec else float(emp.salary) / 12,
        allowances=float(payroll_rec.allowances) if payroll_rec else 0.0,
        tax=float(payroll_rec.tax) if payroll_rec else 0.0,
        net_salary=float(payroll_rec.net_salary) if payroll_rec else float(emp.salary) / 12,
        pay_period=payroll_rec.pay_period if payroll_rec else None,
        payment_status=payroll_rec.payment_status if payroll_rec else None,
        payslips=recent_slips
    )

    return EmployeeDetailResponse(
        employee=build_employee_response(emp),
        attendance_summary=att_summary,
        leave_summary=leave_summary,
        payroll_summary=payroll_summary
    )

@router.put("/{id}", response_model=EmployeeResponse)
def update_employee(
    id: int,
    payload: EmployeeUpdate,
    current_user: User = Depends(require_roles(["ADMIN", "HR"])),
    db: Session = Depends(get_db)
):
    emp = db.query(Employee).filter(Employee.id == id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {id} not found"
        )

    update_data = payload.model_dump(exclude_unset=True)

    # Update Employee fields
    for field, value in update_data.items():
        setattr(emp, field, value)

    # If status updated, update associated User active state
    if "status" in update_data and emp.user:
        emp.user.is_active = (update_data["status"] == "Active")

    db.commit()
    db.refresh(emp)

    return build_employee_response(emp)

@router.delete("/{id}")
def deactivate_employee(
    id: int,
    current_user: User = Depends(require_roles(["ADMIN"])),
    db: Session = Depends(get_db)
):
    emp = db.query(Employee).filter(Employee.id == id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {id} not found"
        )

    emp.status = "Inactive"
    if emp.user:
        emp.user.is_active = False

    db.commit()

    return {
        "status": "success",
        "message": f"Employee {emp.first_name} {emp.last_name} ({emp.employee_code}) has been deactivated."
    }
