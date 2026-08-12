import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_all_auth_tests():
    print("\n===========================================")
    print("  RUNNING PHASE 3 AUTH & RBAC TEST SUITE   ")
    print("===========================================\n")

    # 1. Test Admin Login
    print("[1/8] Testing Admin Login (admin@neuzenai.com)...")
    res_admin = client.post(
        "/api/auth/login",
        json={"email": "admin@neuzenai.com", "password": "Admin@123"}
    )
    assert res_admin.status_code == 200, f"Admin login failed: {res_admin.text}"
    admin_data = res_admin.json()
    assert "access_token" in admin_data
    assert admin_data["user"]["role"] == "ADMIN"
    admin_token = admin_data["access_token"]
    print("  -> Admin Login PASSED. Role: ADMIN, Token issued.")

    # 2. Test HR Login
    print("[2/8] Testing HR Login (hr@neuzenai.com)...")
    res_hr = client.post(
        "/api/auth/login",
        json={"email": "hr@neuzenai.com", "password": "HRPass@123"}
    )
    assert res_hr.status_code == 200, f"HR login failed: {res_hr.text}"
    hr_data = res_hr.json()
    assert hr_data["user"]["role"] == "HR"
    hr_token = hr_data["access_token"]
    print("  -> HR Login PASSED. Role: HR, Token issued.")

    # 3. Test Employee Login
    print("[3/8] Testing Employee Login (employee@neuzenai.com)...")
    res_emp = client.post(
        "/api/auth/login",
        json={"email": "employee@neuzenai.com", "password": "EmpPass@123"}
    )
    assert res_emp.status_code == 200, f"Employee login failed: {res_emp.text}"
    emp_data = res_emp.json()
    assert emp_data["user"]["role"] == "EMPLOYEE"
    emp_token = emp_data["access_token"]
    print("  -> Employee Login PASSED. Role: EMPLOYEE, Token issued.")

    # 4. Test Invalid Credentials Rejection
    print("[4/8] Testing Invalid Password Rejection...")
    res_invalid = client.post(
        "/api/auth/login",
        json={"email": "admin@neuzenai.com", "password": "WrongPassword123"}
    )
    assert res_invalid.status_code == 401, f"Expected 401, got {res_invalid.status_code}"
    print("  -> Invalid credentials correctly rejected with 401 Unauthorized.")

    # 5. Test /api/auth/me Endpoint
    print("[5/8] Testing /api/auth/me with Bearer token...")
    res_me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {emp_token}"}
    )
    assert res_me.status_code == 200
    assert res_me.json()["email"] == "employee@neuzenai.com"
    print("  -> /api/auth/me PASSED.")

    # 6. Test Admin-Only Endpoint RBAC Matrix
    print("[6/8] Testing Admin-Only Endpoint RBAC Rules...")
    # Admin access -> ALLOWED (200)
    r_admin = client.get("/api/rbac-test/admin-only", headers={"Authorization": f"Bearer {admin_token}"})
    assert r_admin.status_code == 200, f"Admin was blocked: {r_admin.text}"
    
    # HR access -> FORBIDDEN (403)
    r_hr_on_admin = client.get("/api/rbac-test/admin-only", headers={"Authorization": f"Bearer {hr_token}"})
    assert r_hr_on_admin.status_code == 403, f"HR was not blocked on Admin route: {r_hr_on_admin.status_code}"

    # Employee access -> FORBIDDEN (403)
    r_emp_on_admin = client.get("/api/rbac-test/admin-only", headers={"Authorization": f"Bearer {emp_token}"})
    assert r_emp_on_admin.status_code == 403, f"Employee was not blocked on Admin route: {r_emp_on_admin.status_code}"
    print("  -> Admin-Only RBAC Matrix PASSED (Admin: 200, HR: 403, Employee: 403).")

    # 7. Test HR/Admin Endpoint RBAC Matrix
    print("[7/8] Testing HR/Admin Endpoint RBAC Rules...")
    # HR access -> ALLOWED (200)
    r_hr = client.get("/api/rbac-test/hr-or-admin", headers={"Authorization": f"Bearer {hr_token}"})
    assert r_hr.status_code == 200

    # Employee access -> FORBIDDEN (403)
    r_emp_on_hr = client.get("/api/rbac-test/hr-or-admin", headers={"Authorization": f"Bearer {emp_token}"})
    assert r_emp_on_hr.status_code == 403
    print("  -> HR/Admin RBAC Matrix PASSED (HR: 200, Employee: 403).")

    # 8. Test General Authenticated Endpoint RBAC Matrix
    print("[8/8] Testing General Endpoint RBAC Rules...")
    # Employee access -> ALLOWED (200)
    r_emp = client.get("/api/rbac-test/all-roles", headers={"Authorization": f"Bearer {emp_token}"})
    assert r_emp.status_code == 200

    # Unauthenticated access -> UNAUTHORIZED (401)
    r_no_auth = client.get("/api/rbac-test/all-roles")
    assert r_no_auth.status_code == 401
    print("  -> General RBAC Matrix PASSED (Employee: 200, Unauthenticated: 401).")

    print("\n===========================================")
    print(" ALL 8 PHASE 3 SECURITY TESTS PASSED!     ")
    print("===========================================\n")

if __name__ == "__main__":
    run_all_auth_tests()
