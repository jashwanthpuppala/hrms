import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_phase13_analytics_tests():
    print("\n========================================================")
    print(" RUNNING PHASE 13 EXECUTIVE ANALYTICS DASHBOARD TESTS  ")
    print("========================================================\n")

    # 1. Login Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test GET /api/analytics/overview
    print("[1/5] Testing GET /api/analytics/overview as Admin...")
    res_ov = client.get("/api/analytics/overview", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_ov.status_code == 200, f"Overview failed: {res_ov.text}"
    ov_data = res_ov.json()
    assert "total_employees" in ov_data
    assert "monthly_payroll_expense" in ov_data
    print(f"  -> Overview PASSED. Active Workforce: {ov_data['active_employees']}, Payroll Run-rate: ${ov_data['monthly_payroll_expense']}")

    # 3. Test GET /api/analytics/headcount
    print("\n[2/5] Testing GET /api/analytics/headcount as HR...")
    res_hc = client.get("/api/analytics/headcount", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_hc.status_code == 200
    hc_list = res_hc.json()
    assert isinstance(hc_list, list)
    print(f"  -> Headcount Distribution PASSED. Departments Count: {len(hc_list)}")

    # 4. Test GET /api/analytics/attendance-trends
    print("\n[3/5] Testing GET /api/analytics/attendance-trends as Admin...")
    res_att = client.get("/api/analytics/attendance-trends", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_att.status_code == 200
    att_list = res_att.json()
    assert len(att_list) > 0
    print(f"  -> Attendance Trends PASSED. Data Points: {len(att_list)}")

    # 5. Test GET /api/analytics/leave-utilization
    print("\n[4/5] Testing GET /api/analytics/leave-utilization as HR...")
    res_lv = client.get("/api/analytics/leave-utilization", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_lv.status_code == 200
    lv_list = res_lv.json()
    assert len(lv_list) == 5
    print(f"  -> Leave Utilization PASSED. Leave Categories Analyzed: {len(lv_list)}")

    # 6. Test GET /api/analytics/payroll-trends
    print("\n[5/5] Testing GET /api/analytics/payroll-trends as Admin...")
    res_pr = client.get("/api/analytics/payroll-trends", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_pr.status_code == 200
    pr_list = res_pr.json()
    assert len(pr_list) == 6
    print(f"  -> Payroll Cost Trajectory PASSED. 6-Month History: {len(pr_list)} months.")

    print("\n========================================================")
    print(" ALL 5 PHASE 13 ANALYTICS INTEGRATION TESTS PASSED!     ")
    print("========================================================\n")

if __name__ == "__main__":
    run_phase13_analytics_tests()
