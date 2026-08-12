import datetime
from sqlalchemy.orm import Session
from app.db.database import engine, Base, SessionLocal
from app.core.security import get_password_hash
from app.models import (
    Role, User, Department, Employee, Attendance,
    LeaveBalance, LeaveRequest, Onboarding, OfferLetter,
    Payroll, Payslip, Holiday, CalendarEvent, Notification
)

def seed_db():
    print("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    try:
        # 1. Seed Roles
        roles_data = [
            {"name": "ADMIN", "description": "Full system administrator access"},
            {"name": "HR", "description": "Human resource manager operational access"},
            {"name": "EMPLOYEE", "description": "Standard employee portal access"}
        ]
        roles_dict = {}
        for r in roles_data:
            role = db.query(Role).filter(Role.name == r["name"]).first()
            if not role:
                role = Role(name=r["name"], description=r["description"])
                db.add(role)
                db.flush()
            roles_dict[r["name"]] = role
        
        # 2. Seed Departments
        depts_data = [
            {"name": "Engineering", "code": "ENG", "description": "Software Architecture, AI Research & Core Development"},
            {"name": "Human Resources", "code": "HR", "description": "Talent Acquisition, Employee Relations & Operations"},
            {"name": "Product & Design", "code": "PRD", "description": "Product Management, UX/UI & Technical Writing"},
            {"name": "Sales & Marketing", "code": "SLS", "description": "Enterprise Sales, Business Development & Growth"},
            {"name": "Finance & Operations", "code": "FIN", "description": "Financial Management, Payroll & Legal Ops"}
        ]
        depts_dict = {}
        for d in depts_data:
            dept = db.query(Department).filter(Department.code == d["code"]).first()
            if not dept:
                dept = Department(name=d["name"], code=d["code"], description=d["description"])
                db.add(dept)
                db.flush()
            depts_dict[d["code"]] = dept

        db.commit()

        # 3. Seed Users & Employee Profiles
        # Admin User
        admin_user = db.query(User).filter(User.email == "admin@neuzenai.com").first()
        if not admin_user:
            admin_user = User(
                email="admin@neuzenai.com",
                hashed_password=get_password_hash("Admin@123"),
                role_id=roles_dict["ADMIN"].id,
                is_active=True
            )
            db.add(admin_user)
            db.flush()
            admin_emp = Employee(
                user_id=admin_user.id,
                employee_code="NZ-1001",
                first_name="Alexander",
                last_name="Vance",
                email="admin@neuzenai.com",
                phone="+1 (555) 019-2831",
                date_of_birth=datetime.date(1985, 4, 12),
                gender="Male",
                address="100 Innovation Way, Suite 500, San Francisco, CA",
                department_id=depts_dict["ENG"].id,
                designation="Chief Technology Officer & Admin",
                joining_date=datetime.date(2022, 1, 15),
                employment_type="Full-Time",
                salary=185000.00,
                status="Active"
            )
            db.add(admin_emp)
            db.flush()
        else:
            admin_user.hashed_password = get_password_hash("Admin@123")
            admin_user.role_id = roles_dict["ADMIN"].id
            admin_user.is_active = True
            db.add(admin_user)
            db.flush()
            if not getattr(admin_user, "employee", None):
                admin_emp = Employee(
                    user_id=admin_user.id,
                    employee_code="NZ-1001",
                    first_name="Alexander",
                    last_name="Vance",
                    email="admin@neuzenai.com",
                    phone="+1 (555) 019-2831",
                    date_of_birth=datetime.date(1985, 4, 12),
                    gender="Male",
                    address="100 Innovation Way, Suite 500, San Francisco, CA",
                    department_id=depts_dict["ENG"].id,
                    designation="Chief Technology Officer & Admin",
                    joining_date=datetime.date(2022, 1, 15),
                    employment_type="Full-Time",
                    salary=185000.00,
                    status="Active"
                )
                db.add(admin_emp)
                db.flush()

        # HR User
        hr_user = db.query(User).filter(User.email == "hr@neuzenai.com").first()
        if not hr_user:
            hr_user = User(
                email="hr@neuzenai.com",
                hashed_password=get_password_hash("HRPass@123"),
                role_id=roles_dict["HR"].id,
                is_active=True
            )
            db.add(hr_user)
            db.flush()
            hr_emp = Employee(
                user_id=hr_user.id,
                employee_code="NZ-1002",
                first_name="Eleanor",
                last_name="Rigby",
                email="hr@neuzenai.com",
                phone="+1 (555) 014-9922",
                date_of_birth=datetime.date(1990, 8, 24),
                gender="Female",
                address="450 Corporate Blvd, San Jose, CA",
                department_id=depts_dict["HR"].id,
                designation="Head of Human Resources",
                joining_date=datetime.date(2022, 3, 1),
                employment_type="Full-Time",
                salary=125000.00,
                status="Active"
            )
            db.add(hr_emp)
            db.flush()
        else:
            hr_user.hashed_password = get_password_hash("HRPass@123")
            hr_user.role_id = roles_dict["HR"].id
            hr_user.is_active = True
            db.add(hr_user)
            db.flush()
            if not getattr(hr_user, "employee", None):
                hr_emp = Employee(
                    user_id=hr_user.id,
                    employee_code="NZ-1002",
                    first_name="Eleanor",
                    last_name="Rigby",
                    email="hr@neuzenai.com",
                    phone="+1 (555) 014-9922",
                    date_of_birth=datetime.date(1990, 8, 24),
                    gender="Female",
                    address="450 Corporate Blvd, San Jose, CA",
                    department_id=depts_dict["HR"].id,
                    designation="Head of Human Resources",
                    joining_date=datetime.date(2022, 3, 1),
                    employment_type="Full-Time",
                    salary=125000.00,
                    status="Active"
                )
                db.add(hr_emp)
                db.flush()

        # Employee User
        emp_user = db.query(User).filter(User.email == "employee@neuzenai.com").first()
        if not emp_user:
            emp_user = User(
                email="employee@neuzenai.com",
                hashed_password=get_password_hash("EmpPass@123"),
                role_id=roles_dict["EMPLOYEE"].id,
                is_active=True
            )
            db.add(emp_user)
            db.flush()
            emp_emp = Employee(
                user_id=emp_user.id,
                employee_code="NZ-1003",
                first_name="Marcus",
                last_name="Chen",
                email="employee@neuzenai.com",
                phone="+1 (555) 018-7734",
                date_of_birth=datetime.date(1993, 11, 15),
                gender="Male",
                address="782 Technology Parkway, Austin, TX",
                department_id=depts_dict["ENG"].id,
                designation="Senior Full Stack Engineer",
                joining_date=datetime.date(2023, 5, 10),
                employment_type="Full-Time",
                manager_id=(admin_user.employee.id if getattr(admin_user, "employee", None) else None),
                salary=135000.00,
                status="Active"
            )
            db.add(emp_emp)
            db.flush()
        else:
            emp_user.hashed_password = get_password_hash("EmpPass@123")
            emp_user.role_id = roles_dict["EMPLOYEE"].id
            emp_user.is_active = True
            db.add(emp_user)
            db.flush()
            if not getattr(emp_user, "employee", None):
                emp_emp = Employee(
                    user_id=emp_user.id,
                    employee_code="NZ-1003",
                    first_name="Marcus",
                    last_name="Chen",
                    email="employee@neuzenai.com",
                    phone="+1 (555) 018-7734",
                    date_of_birth=datetime.date(1993, 11, 15),
                    gender="Male",
                    address="782 Technology Parkway, Austin, TX",
                    department_id=depts_dict["ENG"].id,
                    designation="Senior Full Stack Engineer",
                    joining_date=datetime.date(2023, 5, 10),
                    employment_type="Full-Time",
                    manager_id=(admin_user.employee.id if getattr(admin_user, "employee", None) else None),
                    salary=135000.00,
                    status="Active"
                )
                db.add(emp_emp)
                db.flush()

        # Additional Sample Employees
        additional_employees_data = [
            {
                "email": "sarah.jenkins@neuzenai.com",
                "code": "NZ-1004",
                "first": "Sarah", "last": "Jenkins",
                "role": "EMPLOYEE", "dept": "PRD",
                "designation": "Lead Product Designer",
                "salary": 120000.00, "joining": datetime.date(2023, 8, 1)
            },
            {
                "email": "david.miller@neuzenai.com",
                "code": "NZ-1005",
                "first": "David", "last": "Miller",
                "role": "EMPLOYEE", "dept": "SLS",
                "designation": "Enterprise Account Executive",
                "salary": 110000.00, "joining": datetime.date(2023, 9, 15)
            },
            {
                "email": "rachel.green@neuzenai.com",
                "code": "NZ-1006",
                "first": "Rachel", "last": "Green",
                "role": "EMPLOYEE", "dept": "FIN",
                "designation": "Senior Financial Analyst",
                "salary": 105000.00, "joining": datetime.date(2024, 1, 20)
            }
        ]

        for emp_d in additional_employees_data:
            existing_u = db.query(User).filter(User.email == emp_d["email"]).first()
            if not existing_u:
                u = User(
                    email=emp_d["email"],
                    hashed_password=get_password_hash("Password@123"),
                    role_id=roles_dict[emp_d["role"]].id,
                    is_active=True
                )
                db.add(u)
                db.flush()

                e = Employee(
                    user_id=u.id,
                    employee_code=emp_d["code"],
                    first_name=emp_d["first"],
                    last_name=emp_d["last"],
                    email=emp_d["email"],
                    phone="+1 (555) 019-8800",
                    date_of_birth=datetime.date(1994, 6, 18),
                    gender="Female" if "sarah" in emp_d["email"] or "rachel" in emp_d["email"] else "Male",
                    address="120 Market St, San Francisco, CA",
                    department_id=depts_dict[emp_d["dept"]].id,
                    designation=emp_d["designation"],
                    joining_date=emp_d["joining"],
                    employment_type="Full-Time",
                    salary=emp_d["salary"],
                    status="Active"
                )
                db.add(e)
                db.flush()

        db.commit()

        # 4. Seed Leave Balances & Sample Requests
        all_employees = db.query(Employee).all()
        today = datetime.date.today()
        current_year = today.year

        for emp in all_employees:
            lb = db.query(LeaveBalance).filter(LeaveBalance.employee_id == emp.id, LeaveBalance.year == current_year).first()
            if not lb:
                lb = LeaveBalance(
                    employee_id=emp.id,
                    year=current_year,
                    casual_quota=12, casual_used=2,
                    sick_quota=10, sick_used=1,
                    annual_quota=15, annual_used=3,
                    unpaid_used=0
                )
                db.add(lb)
        
        db.commit()

        # Sample Leave Requests
        sample_emp = db.query(Employee).filter(Employee.email == "employee@neuzenai.com").first()
        if sample_emp:
            req1 = db.query(LeaveRequest).filter(LeaveRequest.employee_id == sample_emp.id, LeaveRequest.leave_type == "Annual").first()
            if not req1:
                req1 = LeaveRequest(
                    employee_id=sample_emp.id,
                    leave_type="Annual",
                    start_date=today + datetime.timedelta(days=5),
                    end_date=today + datetime.timedelta(days=7),
                    days_count=3,
                    reason="Family vacation trip",
                    status="Pending"
                )
                db.add(req1)

            req2 = db.query(LeaveRequest).filter(LeaveRequest.employee_id == sample_emp.id, LeaveRequest.leave_type == "Casual").first()
            if not req2:
                hr_user_obj = db.query(User).filter(User.email == "hr@neuzenai.com").first()
                req2 = LeaveRequest(
                    employee_id=sample_emp.id,
                    leave_type="Casual",
                    start_date=today - datetime.timedelta(days=10),
                    end_date=today - datetime.timedelta(days=10),
                    days_count=1,
                    reason="Personal work at home",
                    status="Approved",
                    reviewed_by_id=hr_user_obj.id if hr_user_obj else None,
                    reviewed_at=datetime.datetime.now(),
                    hr_comments="Approved. Enjoy your day off."
                )
                db.add(req2)

        # 5. Seed Attendance Logs
        for emp in all_employees:
            att = db.query(Attendance).filter(Attendance.employee_id == emp.id, Attendance.date == today).first()
            if not att:
                check_in_time = datetime.datetime.combine(today, datetime.time(9, 0))
                check_out_time = datetime.datetime.combine(today, datetime.time(17, 30))
                att = Attendance(
                    employee_id=emp.id,
                    date=today,
                    check_in=check_in_time,
                    check_out=check_out_time,
                    working_hours=8.5,
                    status="Present",
                    notes="On time check-in"
                )
                db.add(att)

        # 6. Seed Onboarding & Offer Letter
        existing_onboarding = db.query(Onboarding).filter(Onboarding.email == "lisa.wong@example.com").first()
        if not existing_onboarding:
            onb = Onboarding(
                candidate_name="Lisa Wong",
                email="lisa.wong@example.com",
                phone="+1 (555) 012-3456",
                position="Staff AI Engineer",
                department_id=depts_dict["ENG"].id,
                joining_date=today + datetime.timedelta(days=14),
                salary=160000.00,
                employment_type="Full-Time",
                status="In Progress"
            )
            db.add(onb)
            db.flush()

            offer = OfferLetter(
                onboarding_id=onb.id,
                candidate_name="Lisa Wong",
                email="lisa.wong@example.com",
                position="Staff AI Engineer",
                department_name="Engineering",
                joining_date=today + datetime.timedelta(days=14),
                salary=160000.00,
                employment_type="Full-Time",
                reporting_manager_name="Alexander Vance",
                terms="Standard employment agreement with 401(k) matching, health insurance, and annual stock options."
            )
            db.add(offer)

        # 7. Seed Payroll for current month
        pay_period = today.strftime("%Y-%m")
        for emp in all_employees:
            pay = db.query(Payroll).filter(Payroll.employee_id == emp.id, Payroll.pay_period == pay_period).first()
            if not pay:
                basic = float(emp.salary) / 12
                allowances = basic * 0.15
                bonus = 500.00
                deductions = basic * 0.05
                tax = basic * 0.12
                net = basic + allowances + bonus - deductions - tax

                pay = Payroll(
                    employee_id=emp.id,
                    pay_period=pay_period,
                    basic_salary=basic,
                    allowances=allowances,
                    bonus=bonus,
                    deductions=deductions,
                    tax=tax,
                    net_salary=net,
                    payment_status="Processed",
                    payment_date=today
                )
                db.add(pay)
                db.flush()

                payslip = Payslip(
                    payroll_id=pay.id,
                    employee_id=emp.id,
                    payslip_number=f"NZ-PAY-{pay_period.replace('-', '')}-{emp.id:03d}",
                    pay_period=pay_period
                )
                db.add(payslip)

        # 8. Seed Holidays & Calendar Events
        holidays_data = [
            {"title": "New Year's Day", "date": datetime.date(current_year, 1, 1), "description": "Official Company Holiday"},
            {"title": "Independence Day", "date": datetime.date(current_year, 7, 4), "description": "Official Public Holiday"},
            {"title": "Labor Day", "date": datetime.date(current_year, 9, 7), "description": "National Labor Holiday"},
            {"title": "Thanksgiving Day", "date": datetime.date(current_year, 11, 26), "description": "Official Company Holiday"},
            {"title": "Christmas Day", "date": datetime.date(current_year, 12, 25), "description": "Official Holiday"}
        ]
        for h in holidays_data:
            existing_h = db.query(Holiday).filter(Holiday.date == h["date"]).first()
            if not existing_h:
                db.add(Holiday(title=h["title"], date=h["date"], description=h["description"]))

        events_data = [
            {
                "title": "NEUZEN AI Quarterly All-Hands",
                "event_type": "Company Event",
                "start_date": today + datetime.timedelta(days=3),
                "end_date": today + datetime.timedelta(days=3),
                "description": "Company-wide roadmap presentation and Q3 review."
            },
            {
                "title": "New Engineer Onboarding Orientation",
                "event_type": "Onboarding",
                "start_date": today + datetime.timedelta(days=14),
                "end_date": today + datetime.timedelta(days=15),
                "description": "Orientation sessions for incoming engineering team members."
            }
        ]
        for ev in events_data:
            existing_ev = db.query(CalendarEvent).filter(CalendarEvent.title == ev["title"]).first()
            if not existing_ev:
                db.add(CalendarEvent(
                    title=ev["title"],
                    event_type=ev["event_type"],
                    start_date=ev["start_date"],
                    end_date=ev["end_date"],
                    description=ev["description"]
                ))

        # 9. Seed Notifications
        admin_u = db.query(User).filter(User.email == "admin@neuzenai.com").first()
        if admin_u:
            if not db.query(Notification).filter(Notification.user_id == admin_u.id).first():
                db.add(Notification(
                    user_id=admin_u.id,
                    title="Welcome to NEUZEN AI HRMS",
                    message="System initialization complete. Executive dashboard statistics updated.",
                    type="SUCCESS"
                ))

        emp_u = db.query(User).filter(User.email == "employee@neuzenai.com").first()
        if emp_u:
            if not db.query(Notification).filter(Notification.user_id == emp_u.id).first():
                db.add(Notification(
                    user_id=emp_u.id,
                    title="August Payslip Available",
                    message="Your payslip for August 2026 has been generated and ready for viewing.",
                    type="INFO"
                ))

        db.commit()
        print("Database seeding completed successfully!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
