import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_phase14_settings_tests():
    print("\n========================================================")
    print(" RUNNING PHASE 14 SYSTEM SETTINGS & RBAC ENGINE TESTS   ")
    print("========================================================\n")

    # 1. Login Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test GET /api/settings
    print("[1/4] Testing GET /api/settings as Employee...")
    res_get = client.get("/api/settings", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_get.status_code == 200, f"Get settings failed: {res_get.text}"
    st_data = res_get.json()
    assert "company_name" in st_data
    assert "casual_leave_quota" in st_data
    print(f"  -> GET Settings PASSED. Company: '{st_data['company_name']}', Timezone: '{st_data['timezone']}'")

    # 3. Test PUT /api/settings as Admin
    print("\n[2/4] Testing PUT /api/settings as Admin (Update Settings & Trigger Audit Log)...")
    update_payload = {
        "company_name": "NEUZEN AI Global Enterprise HRMS",
        "company_phone": "+1 (800) 777-9900",
        "casual_leave_quota": 14,
        "auto_approve_leaves": True
    }
    res_put = client.put("/api/settings", json=update_payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert res_put.status_code == 200, f"Update settings failed: {res_put.text}"
    put_data = res_put.json()
    assert put_data["company_name"] == "NEUZEN AI Global Enterprise HRMS"
    assert put_data["casual_leave_quota"] == 14
    assert put_data["auto_approve_leaves"] == True
    print(f"  -> PUT Settings PASSED. Updated Company Name: '{put_data['company_name']}'")

    # 4. Test PUT /api/settings RBAC Guard (HR/Employee blocked from editing settings)
    print("\n[3/4] Testing PUT /api/settings RBAC Guard (HR blocked from modifying settings)...")
    res_hr_put = client.put("/api/settings", json=update_payload, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_hr_put.status_code == 403
    print("  -> HR Update Settings RBAC Guard PASSED (403 Forbidden).")

    # 5. Test GET /api/settings/roles
    print("\n[4/4] Testing GET /api/settings/roles as HR/Admin...")
    res_roles = client.get("/api/settings/roles", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_roles.status_code == 200
    roles_list = res_roles.json()
    assert len(roles_list) >= 3
    role_names = [r["name"] for r in roles_list]
    assert "ADMIN" in role_names and "HR" in role_names and "EMPLOYEE" in role_names
    print(f"  -> GET Roles Matrix PASSED. Roles Found: {role_names}")

    print("\n========================================================")
    print(" ALL 4 PHASE 14 SETTINGS INTEGRATION TESTS PASSED!      ")
    print("========================================================\n")

if __name__ == "__main__":
    run_phase14_settings_tests()
