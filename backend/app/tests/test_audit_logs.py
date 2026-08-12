import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_phase11_tests():
    print("\n========================================================")
    print(" RUNNING PHASE 11 SYSTEM AUDIT LOGS & COMPLIANCE TESTS ")
    print("========================================================\n")

    # 1. Login Tokens & Audit Event Generation
    print("[1/5] Testing Auth Login (Triggers Audit Event Generation)...")
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    assert hr_login.status_code == 200
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    assert emp_login.status_code == 200
    emp_token = emp_login.json()["access_token"]
    print("  -> Auth logins successful. Audit events recorded.")

    # 2. Test Fetching Audit Logs as Admin
    print("\n[2/5] Testing GET /api/audit-logs as ADMIN...")
    res_logs = client.get("/api/audit-logs?page=1&size=10", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_logs.status_code == 200, f"Get audit logs failed: {res_logs.text}"
    logs_data = res_logs.json()
    assert "items" in logs_data
    assert len(logs_data["items"]) > 0
    print(f"  -> GET Audit Logs PASSED. Total Log Entries: {logs_data['total']}, Pages: {logs_data['pages']}")
    print(f"     Sample Action: '{logs_data['items'][0]['action']}' by '{logs_data['items'][0]['user_email']}'")

    # 3. Test Exporting Audit Trail CSV
    print("\n[3/5] Testing GET /api/audit-logs/export (CSV Download)...")
    res_csv = client.get("/api/audit-logs/export", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_csv.status_code == 200
    assert "Audit Log ID" in res_csv.text
    print(f"  -> Export CSV Audit Trail PASSED. CSV length: {len(res_csv.text)} bytes.")

    # 4. Test Filtering Audit Logs by Action
    print("\n[4/5] Testing GET /api/audit-logs?action=AUTH_LOGIN...")
    res_filter = client.get("/api/audit-logs?action=AUTH_LOGIN", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_filter.status_code == 200
    assert all(item["action"] == "AUTH_LOGIN" for item in res_filter.json()["items"])
    print(f"  -> Action Filter PASSED. Filtered AUTH_LOGIN Count: {res_filter.json()['total']}")

    # 5. Test RBAC Guards (HR and Employee blocked)
    print("\n[5/5] Testing RBAC Guards: HR and Employee blocked from viewing audit logs...")
    res_hr = client.get("/api/audit-logs", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_hr.status_code == 403

    res_emp = client.get("/api/audit-logs", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp.status_code == 403
    print("  -> RBAC Guards PASSED (403 Forbidden for non-Admin users).")

    print("\n========================================================")
    print(" ALL 5 PHASE 11 INTEGRATION TESTS PASSED CLEANLY!       ")
    print("========================================================\n")

if __name__ == "__main__":
    run_phase11_tests()
