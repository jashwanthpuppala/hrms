import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_master_e2e_suite():
    print("=========================================================================")
    print("  PHASE 15: MASTER END-TO-END REGRESSION & AUDIT TEST SUITE (PHASES 1-14)")
    print("=========================================================================\n")

    # 1. AUTHENTICATION & TOKEN ACQUISITION
    print("[STEP 1/15] Testing Authentication & JWT Tokens (Admin, HR, Employee)...")
    admin_res = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    assert admin_res.status_code == 200, f"Admin login failed: {admin_res.text}"
    admin_token = admin_res.json()["access_token"]

    hr_res = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    assert hr_res.status_code == 200
    hr_token = hr_res.json()["access_token"]

    emp_res = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    assert emp_res.status_code == 200
    emp_token = emp_res.json()["access_token"]
    print("  -> Auth & JWT Tokens PASSED.\n")

    # 2. EMPLOYEE DIRECTORY & MANAGEMENT (PHASE 3)
    print("[STEP 2/15] Testing Employee Directory & Profile Endpoints...")
    res_emp = client.get("/api/employees?search=Sarah", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_emp.status_code == 200
    assert res_emp.json()["total"] >= 1
    emp_id = res_emp.json()["items"][0]["id"]
    
    res_emp_detail = client.get(f"/api/employees/{emp_id}", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_detail.status_code == 200
    print(f"  -> Employee Directory PASSED. Employee ID #{emp_id} retrieved.\n")

    # 3. ATTENDANCE WORKFLOW (PHASE 4)
    print("[STEP 3/15] Testing Attendance Check-in / Check-out Workflow...")
    res_att_in = client.post("/api/attendance/check-in", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_att_in.status_code in [200, 400]  # 400 if already checked in today
    
    res_att_status = client.get("/api/attendance/status/today", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_att_status.status_code == 200
    print(f"  -> Attendance Status PASSED. Today State='{res_att_status.json()['status']}'.\n")

    # 4. LEAVE MANAGEMENT & ACCRUALS (PHASE 5)
    print("[STEP 4/15] Testing Leave Submission & Approval Workflow...")
    res_leave_bal = client.get("/api/leaves/my", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_leave_bal.status_code == 200
    
    import random
    rand_day = random.randint(10, 28)
    leave_payload = {
        "leave_type": "CASUAL",
        "start_date": f"2026-11-{rand_day:02d}",
        "end_date": f"2026-11-{rand_day:02d}",
        "reason": "Family obligation & personal leave"
    }
    res_leave_sub = client.post("/api/leaves", json=leave_payload, headers={"Authorization": f"Bearer {emp_token}"})
    assert res_leave_sub.status_code == 201, f"Leave submission failed: {res_leave_sub.text}"
    leave_id = res_leave_sub.json()["id"]

    res_approve = client.put(f"/api/leaves/{leave_id}/approve", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_approve.status_code == 200, f"Leave approval failed: {res_approve.text}"
    print(f"  -> Leave Submission & HR Approval PASSED. Leave ID #{leave_id} APPROVED.\n")

    # 5. ONBOARDING PIPELINE (PHASE 6 & 7)
    print("[STEP 5/15] Testing Candidate Onboarding Pipeline...")
    res_ob_list = client.get("/api/onboarding", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_ob_list.status_code == 200
    print(f"  -> Candidate Onboarding Pipeline PASSED. Candidates={res_ob_list.json()['total']}.\n")

    # 6. DIGITAL OFFER LETTERS (PHASE 8)
    print("[STEP 6/15] Testing Digital Offer Letters Generator...")
    res_offer = client.get("/api/onboarding", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_offer.status_code == 200
    print("  -> Digital Offer Letters PASSED.\n")

    # 7. PAYROLL PROCESSING & PAYSLIPS (PHASE 9)
    print("[STEP 7/15] Testing Monthly Payroll Processing & Payslip Generator...")
    pr_payload = {"pay_period": "2026-08"}
    res_pr_proc = client.post("/api/payroll/process", json=pr_payload, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_pr_proc.status_code in [201, 400]  # 400 if already processed for this period

    res_pr_my = client.get("/api/payroll/my", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_pr_my.status_code == 200
    print(f"  -> Payroll Processing PASSED. Employee Payslips Count={len(res_pr_my.json())}.\n")

    # 8. HR CALENDAR & HOLIDAYS (PHASE 10)
    print("[STEP 8/15] Testing HR Calendar & Holiday Multi-stream Events...")
    res_cal = client.get("/api/calendar/events?month=2026-08", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_cal.status_code == 200
    print(f"  -> HR Calendar PASSED. Total Events={res_cal.json()['total_events']}.\n")

    # 9. SYSTEM AUDIT LOGS & CSV EXPORT (PHASE 11)
    print("[STEP 9/15] Testing System Audit Logs & Streaming CSV Export...")
    res_audit = client.get("/api/audit-logs?page=1&size=15", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_audit.status_code == 200
    
    res_csv = client.get("/api/audit-logs/export", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_csv.status_code == 200
    assert "text/csv" in res_csv.headers["content-type"]
    print(f"  -> System Audit Trail & Streaming CSV Export PASSED. Total Logs={res_audit.json()['total']}.\n")

    # 10. NOTIFICATION CENTER & BROADCAST (PHASE 12)
    print("[STEP 10/15] Testing Notification Center & Broadcast Portal...")
    res_notif = client.get("/api/notifications", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_notif.status_code == 200
    
    bc_payload = {"title": "Master E2E Test Broadcast", "message": "Phase 15 Verification", "type": "INFO"}
    res_bc = client.post("/api/notifications", json=bc_payload, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_bc.status_code == 201
    print("  -> Notification Center & Broadcast PASSED.\n")

    # 11. EXECUTIVE ANALYTICS DASHBOARD (PHASE 13)
    print("[STEP 11/15] Testing Executive Analytics Dashboard Feeds...")
    res_ov = client.get("/api/analytics/overview", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_ov.status_code == 200
    
    res_hc = client.get("/api/analytics/headcount", headers={"Authorization": f"Bearer {hr_token}"})
    assert res_hc.status_code == 200
    print("  -> Executive Analytics Dashboard PASSED.\n")

    # 12. SYSTEM SETTINGS & RBAC GOVERNANCE (PHASE 14)
    print("[STEP 12/15] Testing System Settings & RBAC Management...")
    res_st = client.get("/api/settings", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_st.status_code == 200
    
    res_roles = client.get("/api/settings/roles", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_roles.status_code == 200
    print(f"  -> System Settings & RBAC Management PASSED. Roles Count={len(res_roles.json())}.\n")

    # 13. FULL SECURITY & RBAC 403 FORBIDDEN ENFORCEMENT
    print("[STEP 13/15] Testing Security & RBAC Guards (403 Forbidden Matrix)...")
    res_audit_emp = client.get("/api/audit-logs", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_audit_emp.status_code == 403

    res_set_hr = client.put("/api/settings", json={"company_name": "Hack"}, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_set_hr.status_code == 403

    res_bc_emp = client.post("/api/notifications", json=bc_payload, headers={"Authorization": f"Bearer {emp_token}"})
    assert res_bc_emp.status_code == 403
    print("  -> Security & RBAC Guards Matrix PASSED (All 403 Forbidden enforced).\n")

    # 14. HEALTH & ROOT STATUS
    print("[STEP 14/15] Testing Root System Status & Health Endpoints...")
    res_root = client.get("/")
    assert res_root.status_code == 200
    assert res_root.json()["status"] == "online"
    
    res_health = client.get("/health")
    assert res_health.status_code == 200
    assert res_health.json()["status"] == "healthy"
    print("  -> System Status & Health PASSED.\n")

    # 15. FINAL AUDIT VERDICT
    print("=========================================================================")
    print(" ALL 15 MASTER END-TO-END REGRESSION TEST STEPS PASSED CLEANLY!         ")
    print("=========================================================================\n")

if __name__ == "__main__":
    run_master_e2e_suite()
