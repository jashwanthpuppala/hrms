import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_employee_tests():
    print("\n===========================================")
    print("  RUNNING PHASE 5 EMPLOYEE CRUD TEST SUITE ")
    print("===========================================\n")

    # 1. Obtain Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "employee@neuzenai.com", "password": "EmpPass@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test Listing Employees as Admin
    print("[1/8] Testing GET /api/employees (Admin)...")
    res = client.get("/api/employees", headers={"Authorization": f"Bearer {admin_token}"})
    assert res.status_code == 200
    data = res.json()
    assert "items" in data
    assert data["total"] >= 6
    print(f"  -> Listing PASSED. Total employees: {data['total']}")

    # 3. Test Search & Filter
    print("[2/8] Testing GET /api/employees with search='Marcus'...")
    res_search = client.get("/api/employees?search=Marcus", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_search.status_code == 200
    search_items = res_search.json()["items"]
    assert len(search_items) >= 1
    assert search_items[0]["first_name"] == "Marcus"
    print("  -> Search filter PASSED.")

    # 4. Test Employee Creation as Admin
    print("[3/8] Testing POST /api/employees (Create Employee)...")
    new_emp_payload = {
        "first_name": "Jessica",
        "last_name": "Taylor",
        "email": "jessica.taylor@neuzenai.com",
        "phone": "+1 (555) 019-9988",
        "date_of_birth": "1995-03-15",
        "gender": "Female",
        "address": "500 Market St, San Francisco, CA",
        "department_id": 1,
        "designation": "Cloud Platform Engineer",
        "joining_date": "2026-08-01",
        "employment_type": "Full-Time",
        "salary": 140000.0,
        "status": "Active",
        "password": "EmpPassword@123"
    }
    res_create = client.post("/api/employees", json=new_emp_payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert res_create.status_code == 201, f"Create failed: {res_create.text}"
    created_emp = res_create.json()
    assert created_emp["email"] == "jessica.taylor@neuzenai.com"
    created_id = created_emp["id"]
    print(f"  -> Create Employee PASSED. Code: {created_emp['employee_code']}, ID: {created_id}")

    # 5. Test Employee Detail View with Sub-Summaries
    print("[4/8] Testing GET /api/employees/{id} (Detail Profile View)...")
    res_detail = client.get(f"/api/employees/{created_id}", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_detail.status_code == 200
    detail_data = res_detail.json()
    assert "employee" in detail_data
    assert "attendance_summary" in detail_data
    assert "leave_summary" in detail_data
    assert "payroll_summary" in detail_data
    print("  -> Detail Profile View PASSED with all 3 sub-summaries.")

    # 6. Test Employee Update
    print("[5/8] Testing PUT /api/employees/{id} (Update Employee)...")
    update_payload = {"designation": "Principal Cloud Architect", "salary": 155000.0}
    res_update = client.put(f"/api/employees/{created_id}", json=update_payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert res_update.status_code == 200
    assert res_update.json()["designation"] == "Principal Cloud Architect"
    print("  -> Update Employee PASSED.")

    # 7. Test Employee Deactivation (Admin Only)
    print("[6/8] Testing DELETE /api/employees/{id} (Deactivate Employee)...")
    res_delete = client.delete(f"/api/employees/{created_id}", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_delete.status_code == 200
    print("  -> Deactivation PASSED.")

    # 8. Test RBAC Rules for Employee Management
    print("[7/8] Testing RBAC: EMPLOYEE role blocked from GET /api/employees...")
    res_emp_block = client.get("/api/employees", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_block.status_code == 403
    print("  -> EMPLOYEE list access blocked (403 Forbidden).")

    print("[8/8] Testing RBAC: HR role blocked from DELETE /api/employees/{id}...")
    res_hr_block = client.delete(f"/api/employees/{created_id}", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_hr_block.status_code == 403
    print("  -> HR deactivation blocked (403 Forbidden).")

    print("\n===========================================")
    print(" ALL 8 EMPLOYEE CRUD TESTS PASSED CLEANLY! ")
    print("===========================================\n")

if __name__ == "__main__":
    run_employee_tests()
