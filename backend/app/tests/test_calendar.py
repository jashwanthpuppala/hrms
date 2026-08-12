import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_phase10_tests():
    print("\n===========================================")
    print(" RUNNING PHASE 10 HR CALENDAR & HOLIDAY TESTS ")
    print("===========================================\n")

    # 1. Login Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test Fetching Consolidated Calendar Events
    print("[1/5] Testing GET /api/calendar/events (Consolidated Events)...")
    res_events = client.get("/api/calendar/events?month=2026-08", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_events.status_code == 200, f"Get calendar events failed: {res_events.text}"
    cal_data = res_events.json()
    assert "events" in cal_data
    print(f"  -> Consolidated Events PASSED. Month: {cal_data['month']}, Total Events: {cal_data['total_events']}")
    print(f"     (Holidays: {cal_data['holidays_count']}, Leaves: {cal_data['leaves_count']}, Onboarding: {cal_data['onboarding_count']}, Company: {cal_data['company_events_count']})")

    # 3. Test Scheduling Company Event as Admin/HR
    print("\n[2/5] Testing POST /api/calendar/events (Schedule Event)...")
    ev_payload = {
        "title": "NEUZEN AI Q3 Innovation Summit",
        "event_type": "Company Event",
        "start_date": "2026-08-25",
        "end_date": "2026-08-26",
        "description": "Annual AI Architecture and Product Strategy Summit."
    }
    res_create_ev = client.post("/api/calendar/events", json=ev_payload, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_create_ev.status_code == 201
    ev_data = res_create_ev.json()
    assert ev_data["title"] == "NEUZEN AI Q3 Innovation Summit"
    print(f"  -> Create Calendar Event PASSED. Event ID: {ev_data['id']}")

    # 4. Test Adding Statutory Holiday as Admin/HR
    print("\n[3/5] Testing POST /api/calendar/holidays (Add Statutory Holiday)...")
    h_payload = {
        "title": "Summer Civic Holiday",
        "date": "2026-08-31",
        "description": "Statutory Paid Company Holiday"
    }
    res_h = client.post("/api/calendar/holidays", json=h_payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert res_h.status_code == 201
    print(f"  -> Add Holiday PASSED. Holiday: '{res_h.json()['title']}' on {res_h.json()['date']}")

    # 5. Test Fetching Holidays List
    print("\n[4/5] Testing GET /api/calendar/holidays...")
    res_get_h = client.get("/api/calendar/holidays", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_get_h.status_code == 200
    assert len(res_get_h.json()) > 0
    print(f"  -> List Holidays PASSED. Total holidays in DB: {len(res_get_h.json())}")

    # 6. Test RBAC Guards for Scheduling Events / Holidays
    print("\n[5/5] Testing RBAC: EMPLOYEE blocked from scheduling events/holidays...")
    res_emp_ev = client.post("/api/calendar/events", json=ev_payload, headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_ev.status_code == 403

    res_emp_h = client.post("/api/calendar/holidays", json=h_payload, headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_h.status_code == 403
    print("  -> Employee RBAC guards PASSED (403 Forbidden).")

    print("\n===========================================")
    print(" ALL 5 PHASE 10 INTEGRATION TESTS PASSED!  ")
    print("===========================================\n")

if __name__ == "__main__":
    run_phase10_tests()
