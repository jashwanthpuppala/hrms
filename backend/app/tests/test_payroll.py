import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_phase9_tests():
    print("\n===========================================")
    print(" RUNNING PHASE 9 PAYROLL & PAYSLIP TESTS   ")
    print("===========================================\n")

    # 1. Login Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test Processing Batch Payroll as Admin/HR
    print("[1/5] Testing POST /api/payroll/process (Admin/HR Batch Process)...")
    res_batch = client.post("/api/payroll/process", json={"pay_period": "2026-08"}, headers={"Authorization": f"Bearer {admin_token}"})
    assert res_batch.status_code == 201, f"Batch payroll process failed: {res_batch.text}"
    batch_data = res_batch.json()
    assert len(batch_data) > 0
    sample_rec = batch_data[0]
    print(f"  -> Batch Process PASSED. Processed {len(batch_data)} records for 2026-08.")
    print(f"  -> Sample Net Salary Formula Check: Basic=${sample_rec['basic_salary']}, Allowances=${sample_rec['allowances']}, Tax=${sample_rec['tax']}, Deductions=${sample_rec['deductions']} => Net=${sample_rec['net_salary']}")

    # 3. Test Listing Company Payroll as Admin/HR
    print("\n[2/5] Testing GET /api/payroll (Company Payroll Ledger)...")
    res_list = client.get("/api/payroll?pay_period=2026-08", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_list.status_code == 200
    list_data = res_list.json()
    assert list_data["total"] > 0
    assert "total_net_disbursed" in list_data
    print(f"  -> Listing PASSED. Total Disbursed: ${list_data['total_net_disbursed']:,.2f}, Total Tax: ${list_data['total_tax_collected']:,.2f}")

    # 4. Test Employee Viewing Personal Payroll History
    print("\n[3/5] Testing GET /api/payroll/my (Employee Personal Payroll)...")
    res_my = client.get("/api/payroll/my", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_my.status_code == 200
    my_data = res_my.json()
    assert len(my_data) > 0
    emp_payslip_id = my_data[0]["payslip_id"]
    print(f"  -> Personal Payroll PASSED. Found {len(my_data)} records. Payslip ID: {emp_payslip_id}")

    # 5. Test Fetching Payslip Document
    print("\n[4/5] Testing GET /api/payslips/{id}...")
    res_ps = client.get(f"/api/payslips/{emp_payslip_id}", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_ps.status_code == 200
    ps_data = res_ps.json()
    assert ps_data["id"] == emp_payslip_id
    assert "payslip_number" in ps_data
    print(f"  -> Payslip Fetch PASSED. Payslip #: {ps_data['payslip_number']}")

    # 6. Test RBAC Rules for Payroll
    print("\n[5/5] Testing RBAC: EMPLOYEE blocked from /api/payroll/process...")
    res_emp_block = client.post("/api/payroll/process", json={"pay_period": "2026-08"}, headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_block.status_code == 403
    print("  -> Employee RBAC guards PASSED (403 Forbidden).")

    print("\n===========================================")
    print(" ALL 5 PHASE 9 INTEGRATION TESTS PASSED!   ")
    print("===========================================\n")

if __name__ == "__main__":
    run_phase9_tests()
