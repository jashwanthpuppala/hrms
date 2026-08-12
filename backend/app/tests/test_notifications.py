import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_phase12_tests():
    print("\n========================================================")
    print(" RUNNING PHASE 12 NOTIFICATION CENTER & BROADCAST TESTS ")
    print("========================================================\n")

    # 1. Login Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test Fetching User Notifications
    print("[1/5] Testing GET /api/notifications as Employee...")
    res_get = client.get("/api/notifications", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_get.status_code == 200, f"Get notifications failed: {res_get.text}"
    notif_data = res_get.json()
    assert "notifications" in notif_data
    assert notif_data["unread_count"] > 0
    print(f"  -> GET Notifications PASSED. Total: {notif_data['total_count']}, Unread: {notif_data['unread_count']}")
    first_id = notif_data["notifications"][0]["id"]

    # 3. Test Marking Single Notification as Read
    print(f"\n[2/5] Testing PATCH /api/notifications/{first_id}/read...")
    res_read = client.patch(f"/api/notifications/{first_id}/read", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_read.status_code == 200
    assert res_read.json()["is_read"] == True
    print(f"  -> Mark Notification Read PASSED. Notification ID #{first_id} is_read=True.")

    # 4. Test Marking All Notifications as Read
    print("\n[3/5] Testing POST /api/notifications/read-all...")
    res_read_all = client.post("/api/notifications/read-all", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_read_all.status_code == 200
    
    # Verify unread count is 0
    res_after = client.get("/api/notifications", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_after.json()["unread_count"] == 0
    print("  -> Mark All Read PASSED. Unread count is now 0.")

    # 5. Test Broadcasting Announcement as HR/Admin
    print("\n[4/5] Testing POST /api/notifications (Broadcast Announcement as HR)...")
    bc_payload = {
        "title": "NEUZEN AI System Upgrade Notice",
        "message": "Scheduled infrastructure maintenance will occur on Sunday at 02:00 UTC.",
        "type": "WARNING"
    }
    res_bc = client.post("/api/notifications", json=bc_payload, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_bc.status_code == 201
    print(f"  -> Broadcast Announcement PASSED. Recipients count: {res_bc.json()['recipients_count']}")

    # 6. Test RBAC Guards (Employee blocked from broadcasting)
    print("\n[5/5] Testing RBAC Guards: Employee blocked from broadcasting notifications...")
    res_emp_bc = client.post("/api/notifications", json=bc_payload, headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_bc.status_code == 403
    print("  -> Employee Broadcast RBAC Guard PASSED (403 Forbidden).")

    print("\n========================================================")
    print(" ALL 5 PHASE 12 INTEGRATION TESTS PASSED CLEANLY!       ")
    print("========================================================\n")

if __name__ == "__main__":
    run_phase12_tests()
