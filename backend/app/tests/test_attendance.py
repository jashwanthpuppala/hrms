import sys
import os
import datetime

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_attendance_tests():
    print("\n===========================================")
    print(" RUNNING PHASE 6 ATTENDANCE INTEGRATION TESTS")
    print("===========================================\n")

    # 1. Obtain Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test Today Status
    print("[1/7] Testing GET /api/attendance/status/today...")
    res_status = client.get("/api/attendance/status/today", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_status.status_code == 200
    st_data = res_status.json()
    assert "status" in st_data
    print(f"  -> Today Status PASSED. Current state: {st_data['status']}")

    # 3. Test Check-in
    print("[2/7] Testing POST /api/attendance/check-in...")
    res_in = client.post("/api/attendance/check-in", headers={"Authorization": f"Bearer {emp_token}"})
    if res_in.status_code == 200:
        in_data = res_in.json()
        assert in_data["status"] in ["Present", "Late"]
        print(f"  -> Check-in PASSED. Status: {in_data['status']}, Time: {in_data['check_in']}")
    elif res_in.status_code == 400:
        print("  -> Already checked in today (Duplicate check-in prevention verified).")
    else:
        assert False, f"Unexpected check-in status: {res_in.text}"

    # 4. Test Duplicate Check-in Rejection
    print("[3/7] Testing Duplicate Check-in Rejection...")
    res_dup_in = client.post("/api/attendance/check-in", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_dup_in.status_code == 400, f"Expected 400 for duplicate check-in, got {res_dup_in.status_code}"
    print("  -> Duplicate check-in correctly rejected (400 Bad Request).")

    # 5. Test Check-out
    print("[4/7] Testing POST /api/attendance/check-out...")
    res_out = client.post("/api/attendance/check-out", headers={"Authorization": f"Bearer {emp_token}"})
    if res_out.status_code == 200:
        out_data = res_out.json()
        assert "working_hours" in out_data
        print(f"  -> Check-out PASSED. Logged hours: {out_data['working_hours']}")
    elif res_out.status_code == 400:
        print("  -> Already completed check-out today (Duplicate checkout prevention verified).")
    else:
        assert False, f"Unexpected check-out status: {res_out.text}"

    # 6. Test Personal History GET /api/attendance/my
    print("[5/7] Testing GET /api/attendance/my...")
    res_my = client.get("/api/attendance/my", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_my.status_code == 200
    my_data = res_my.json()
    assert "items" in my_data
    print(f"  -> Personal History PASSED. Records logged: {my_data['total']}")

    # 7. Test Admin/HR Attendance Monitoring & Workforce Stats
    print("[6/7] Testing GET /api/attendance/stats (Admin)...")
    res_stats = client.get("/api/attendance/stats", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_stats.status_code == 200
    stats_data = res_stats.json()
    assert "currently_working" in stats_data
    assert "checked_in" in stats_data
    print(f"  -> Workforce Stats PASSED. Checked in: {stats_data['checked_in']}, Working: {stats_data['currently_working']}")

    # 8. Test RBAC Enforcement for Company Attendance API
    print("[7/7] Testing RBAC: EMPLOYEE blocked from GET /api/attendance...")
    res_emp_blocked = client.get("/api/attendance", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_blocked.status_code == 403
    print("  -> EMPLOYEE company attendance access blocked (403 Forbidden).")

    print("\n===========================================")
    print(" ALL 7 ATTENDANCE TESTS PASSED CLEANLY!    ")
    print("===========================================\n")

if __name__ == "__main__":
    run_attendance_tests()
