import sys
import os
import datetime

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app
from app.db.database import SessionLocal
from app.models import LeaveRequest, LeaveBalance, Employee, User

client = TestClient(app)

def run_leave_tests():
    print("\n===========================================")
    print("  RUNNING PHASE 7 LEAVE MANAGEMENT TESTS   ")
    print("===========================================\n")

    db = SessionLocal()

    # Clean test leave requests for sarah.jenkins to ensure pristine reproducibility
    sarah = db.query(Employee).filter(Employee.email == "sarah.jenkins@neuzenai.com").first()
    if sarah:
        db.query(LeaveRequest).filter(LeaveRequest.employee_id == sarah.id).delete()
        # Reset balance
        bal = db.query(LeaveBalance).filter(LeaveBalance.employee_id == sarah.id).first()
        if bal:
            bal.casual_used = 0
            bal.sick_used = 0
            bal.annual_used = 0
        db.commit()

    # 1. Login Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test Invalid Date Range (end_date < start_date)
    print("[1/10] Testing Invalid Date Range Rejection...")
    res_inv_dates = client.post(
        "/api/leaves",
        json={
            "leave_type": "Casual",
            "start_date": "2026-09-10",
            "end_date": "2026-09-05",
            "reason": "Invalid backward dates"
        },
        headers={"Authorization": f"Bearer {emp_token}"}
    )
    assert res_inv_dates.status_code == 400
    print(f"  -> Invalid date range rejected (400 Bad Request): {res_inv_dates.json()['detail']}")

    # 3. Test Insufficient Balance Rejection
    print("[2/10] Testing Insufficient Balance Rejection...")
    res_exceed = client.post(
        "/api/leaves",
        json={
            "leave_type": "Casual",
            "start_date": "2026-10-01",
            "end_date": "2026-10-30", # 30 days > 12 allocated
            "reason": "Vacation exceed quota"
        },
        headers={"Authorization": f"Bearer {emp_token}"}
    )
    assert res_exceed.status_code == 400
    print(f"  -> Insufficient balance rejected (400 Bad Request): {res_exceed.json()['detail']}")

    # 4. Test Valid Leave Submission
    print("[3/10] Testing Valid Leave Submission...")
    res_sub = client.post(
        "/api/leaves",
        json={
            "leave_type": "Casual",
            "start_date": "2026-09-15",
            "end_date": "2026-09-17", # 3 days
            "reason": "Personal family event"
        },
        headers={"Authorization": f"Bearer {emp_token}"}
    )
    assert res_sub.status_code == 201, f"Submission failed: {res_sub.text}"
    req_data = res_sub.json()
    assert req_data["total_days"] == 3.0
    assert req_data["status"] == "Pending"
    leave_id_1 = req_data["id"]
    print(f"  -> Leave Submission PASSED. Request ID: {leave_id_1}, Days: {req_data['total_days']}")

    # 5. Test Overlapping Leave Rejection
    print("[4/10] Testing Overlapping Leave Rejection...")
    res_overlap = client.post(
        "/api/leaves",
        json={
            "leave_type": "Casual",
            "start_date": "2026-09-16",
            "end_date": "2026-09-18",
            "reason": "Overlapping request"
        },
        headers={"Authorization": f"Bearer {emp_token}"}
    )
    assert res_overlap.status_code == 400
    print(f"  -> Overlap rejected (400 Bad Request): {res_overlap.json()['detail']}")

    # 6. Test Personal Leave Journey GET /api/leaves/my
    print("[5/10] Testing GET /api/leaves/my (Employee Journey)...")
    res_my = client.get("/api/leaves/my", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_my.status_code == 200
    journey = res_my.json()
    assert "balances" in journey
    assert "recent_requests" in journey
    print(f"  -> Personal Journey PASSED. Casual remaining: {journey['balances']['casual_remaining']} days")

    initial_used = journey["balances"]["casual_used"]

    # 7. Test Admin/HR Approval & Balance Auto-Deduction
    print("[6/10] Testing PUT /api/leaves/{id}/approve (Admin Approval & Balance Deduction)...")
    res_app = client.put(f"/api/leaves/{leave_id_1}/approve", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_app.status_code == 200
    assert res_app.json()["status"] == "Approved"

    # Verify balance was auto-deducted
    res_my_after = client.get("/api/leaves/my", headers={"Authorization": f"Bearer {emp_token}"}).json()
    assert res_my_after["balances"]["casual_used"] == initial_used + 3.0
    print(f"  -> Approval PASSED. Status: Approved, Casual Used updated from {initial_used} to: {res_my_after['balances']['casual_used']} days")

    # 8. Test Idempotency (Cannot approve already approved request)
    print("[7/10] Testing Re-approval Prevention...")
    res_reapp = client.put(f"/api/leaves/{leave_id_1}/approve", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_reapp.status_code == 400
    print("  -> Re-approval correctly rejected (400 Bad Request).")

    # 9. Test Rejection Workflow with Mandatory Reason
    print("[8/10] Testing Rejection Workflow & Rejection Comment Requirement...")
    # Submit second request for rejection testing
    res_sub2 = client.post(
        "/api/leaves",
        json={
            "leave_type": "Sick",
            "start_date": "2026-11-02",
            "end_date": "2026-11-03",
            "reason": "Medical checkup"
        },
        headers={"Authorization": f"Bearer {emp_token}"}
    )
    leave_id_2 = res_sub2.json()["id"]

    # Reject without comment -> Should Fail (400)
    res_rej_nocomment = client.put(f"/api/leaves/{leave_id_2}/reject", json={"rejection_reason": ""}, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_rej_nocomment.status_code == 400

    # Reject with valid comment -> Should Succeed
    res_rej = client.put(f"/api/leaves/{leave_id_2}/reject", json={"rejection_reason": "Department workload too high on target dates"}, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_rej.status_code == 200
    assert res_rej.json()["status"] == "Rejected"
    assert res_rej.json()["rejection_reason"] == "Department workload too high on target dates"
    print("  -> Rejection with mandatory comment PASSED.")

    # 10. Test RBAC Enforcement
    print("[9/10] Testing RBAC: EMPLOYEE blocked from GET /api/leaves...")
    res_emp_block = client.get("/api/leaves", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_block.status_code == 403

    print("[10/10] Testing RBAC: EMPLOYEE blocked from approving leave...")
    res_emp_approve = client.put(f"/api/leaves/{leave_id_2}/approve", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_approve.status_code == 403
    print("  -> Employee RBAC guards PASSED (403 Forbidden).")

    db.close()
    print("\n===========================================")
    print(" ALL 10 LEAVE INTEGRATION TESTS PASSED!    ")
    print("===========================================\n")

if __name__ == "__main__":
    run_leave_tests()
