from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.models import (
    Role, User, Department, Employee, Attendance,
    LeaveBalance, LeaveRequest, Onboarding, OfferLetter,
    Payroll, Payslip, Holiday, CalendarEvent, Notification
)

def test_database_queries():
    db: Session = SessionLocal()
    try:
        roles_count = db.query(Role).count()
        users_count = db.query(User).count()
        depts_count = db.query(Department).count()
        emp_count = db.query(Employee).count()
        att_count = db.query(Attendance).count()
        lb_count = db.query(LeaveBalance).count()
        lr_count = db.query(LeaveRequest).count()
        onb_count = db.query(Onboarding).count()
        off_count = db.query(OfferLetter).count()
        pay_count = db.query(Payroll).count()
        slip_count = db.query(Payslip).count()
        hol_count = db.query(Holiday).count()
        cal_count = db.query(CalendarEvent).count()
        notif_count = db.query(Notification).count()

        print(f"=== Database Verification Summary ===")
        print(f"Roles: {roles_count}")
        print(f"Users: {users_count}")
        print(f"Departments: {depts_count}")
        print(f"Employees: {emp_count}")
        print(f"Attendance Records: {att_count}")
        print(f"Leave Balances: {lb_count}")
        print(f"Leave Requests: {lr_count}")
        print(f"Onboarding Records: {onb_count}")
        print(f"Offer Letters: {off_count}")
        print(f"Payroll Records: {pay_count}")
        print(f"Payslips: {slip_count}")
        print(f"Holidays: {hol_count}")
        print(f"Calendar Events: {cal_count}")
        print(f"Notifications: {notif_count}")

        # Relationship integrity checks
        admin_user = db.query(User).filter(User.email == "admin@neuzenai.com").first()
        assert admin_user is not None, "Admin user missing"
        assert admin_user.role.name == "ADMIN", f"Role relationship mismatch: {admin_user.role.name}"
        assert admin_user.employee.first_name == "Alexander", f"Employee relationship mismatch: {admin_user.employee.first_name}"
        assert admin_user.employee.department.name == "Engineering", f"Department relationship mismatch"

        hr_user = db.query(User).filter(User.email == "hr@neuzenai.com").first()
        assert hr_user is not None, "HR user missing"
        assert hr_user.role.name == "HR", "HR role mismatch"

        emp_user = db.query(User).filter(User.email == "employee@neuzenai.com").first()
        assert emp_user is not None, "Employee user missing"
        assert emp_user.role.name == "EMPLOYEE", "Employee role mismatch"

        print("All foreign keys and relationship traversals verified successfully!")

    finally:
        db.close()

if __name__ == "__main__":
    test_database_queries()
