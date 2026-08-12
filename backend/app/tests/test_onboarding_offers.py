import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_phase8_tests():
    print("\n===========================================")
    print(" RUNNING PHASE 8 ONBOARDING & OFFERS TESTS ")
    print("===========================================\n")

    # 1. Login Tokens
    admin_login = client.post("/api/auth/login", json={"email": "admin@neuzenai.com", "password": "Admin@123"})
    admin_token = admin_login.json()["access_token"]

    hr_login = client.post("/api/auth/login", json={"email": "hr@neuzenai.com", "password": "HRPass@123"})
    hr_token = hr_login.json()["access_token"]

    emp_login = client.post("/api/auth/login", json={"email": "sarah.jenkins@neuzenai.com", "password": "Password@123"})
    emp_token = emp_login.json()["access_token"]

    # 2. Test Listing Pipeline as Admin/HR
    print("[1/6] Testing GET /api/onboarding (Admin/HR)...")
    res_list = client.get("/api/onboarding", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_list.status_code == 200
    list_data = res_list.json()
    assert "items" in list_data
    print(f"  -> Listing PASSED. Total candidates in pipeline: {list_data['total']}")

    # 3. Test Creating Candidate
    print("[2/6] Testing POST /api/onboarding (Initiate Candidate)...")
    cand_payload = {
        "candidate_name": "Alexander Hayes",
        "email": "alex.hayes@example.com",
        "phone": "+1 (555) 019-8833",
        "position": "Staff AI Systems Architect",
        "department_id": 1,
        "joining_date": "2026-09-01",
        "salary": 185000.0,
        "employment_type": "Full-Time"
    }
    res_create = client.post("/api/onboarding", json=cand_payload, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_create.status_code == 201, f"Create candidate failed: {res_create.text}"
    cand_data = res_create.json()
    assert cand_data["candidate_name"] == "Alexander Hayes"
    cand_id = cand_data["id"]
    print(f"  -> Candidate Created PASSED. Candidate ID: {cand_id}, Stage: {cand_data['status']}")

    # 4. Test Advancing Stage Status
    print("[3/6] Testing PUT /api/onboarding/{id} (Advance Stage Status)...")
    res_adv = client.put(f"/api/onboarding/{cand_id}", json={"status": "Documents Pending"}, headers={"Authorization": f"Bearer {hr_token}"})
    assert res_adv.status_code == 200
    assert res_adv.json()["status"] == "Documents Pending"
    print("  -> Stage Advancement PASSED.")

    # 5. Test Generating Offer Letter
    print("[4/6] Testing POST /api/offer-letters (Generate Offer Letter)...")
    res_offer = client.post("/api/offer-letters", json={"onboarding_id": cand_id}, headers={"Authorization": f"Bearer {admin_token}"})
    assert res_offer.status_code == 201, f"Offer generation failed: {res_offer.text}"
    offer_data = res_offer.json()
    assert offer_data["candidate_name"] == "Alexander Hayes"
    offer_id = offer_data["id"]
    print(f"  -> Offer Letter Generation PASSED. Offer ID: {offer_id}")

    # 6. Test Fetching Offer Letter
    print("[5/6] Testing GET /api/offer-letters/{id}...")
    res_get_offer = client.get(f"/api/offer-letters/{offer_id}", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_get_offer.status_code == 200
    assert res_get_offer.json()["id"] == offer_id
    print("  -> Fetch Offer Letter PASSED.")

    # 7. Test RBAC Rules for Onboarding & Offers
    print("[6/6] Testing RBAC: EMPLOYEE blocked from /api/onboarding & /api/offer-letters...")
    res_emp_ob = client.get("/api/onboarding", headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_ob.status_code == 403

    res_emp_off = client.post("/api/offer-letters", json={"onboarding_id": cand_id}, headers={"Authorization": f"Bearer {emp_token}"})
    assert res_emp_off.status_code == 403
    print("  -> Employee RBAC guards PASSED (403 Forbidden).")

    print("\n===========================================")
    print(" ALL 6 PHASE 8 INTEGRATION TESTS PASSED!   ")
    print("===========================================\n")

if __name__ == "__main__":
    run_phase8_tests()
