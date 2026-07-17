import requests
import sys
import random

BASE_URL = "http://localhost:8000/api"

def test_flow():
    # 1. Register a new user
    username = f"test_citizen_{random.randint(1000, 9999)}"
    email = f"{username}@example.com"
    password = "testpassword123"
    
    print(f"Registering user: {username}...")
    register_res = requests.post(f"{BASE_URL}/register/", json={
        "username": username,
        "email": email,
        "password": password,
        "password2": password,
        "role": "citizen"
    })
    
    if register_res.status_code != 201:
        print(f"Registration failed: {register_res.status_code} - {register_res.text}")
        sys.exit(1)
    print("Registration successful!")

    # 2. Login with registered user
    print(f"Logging in as {username}...")
    login_res = requests.post(f"{BASE_URL}/login/", json={
        "username": username,
        "password": password
    })
    
    if login_res.status_code != 200:
        print(f"Login failed: {login_res.status_code} - {login_res.text}")
        sys.exit(1)
        
    login_data = login_res.json()
    access_token = login_data["access"]
    print("Login successful! Got access token.")

    # 3. Submit report
    print("Submitting waste report with test.png...")
    headers = {
        "Authorization": f"Bearer {access_token}"
    }
    
    # Open our test image
    try:
        with open("test.png", "rb") as f:
            files = {
                "photo": ("test.png", f, "image/png")
            }
            data = {
                "latitude": "27.7172",
                "longitude": "85.3240",
                "description": "Programmatic verification of Cloudinary & Leaflet mapping"
            }
            
            submit_res = requests.post(
                f"{BASE_URL}/reports/submit/",
                headers=headers,
                data=data,
                files=files
            )
    except FileNotFoundError:
        print("Error: test.png not found. Please generate it first.")
        sys.exit(1)

    if submit_res.status_code != 201:
        print(f"Submit report failed: {submit_res.status_code} - {submit_res.text}")
        sys.exit(1)
        
    submit_data = submit_res.json()
    print("Report submitted successfully!")
    print(f"Report ID: {submit_data.get('report_id')}")
    print(f"Cloudinary URL: {submit_data.get('photo_url')}")
    print(f"AI Detection: {submit_data.get('waste_type')} ({submit_data.get('category')})")
    
    # 4. Retrieve reports
    print("Retrieving my reports list...")
    reports_res = requests.get(f"{BASE_URL}/reports/my-reports/", headers=headers)
    if reports_res.status_code != 200:
        print(f"Fetch reports failed: {reports_res.status_code} - {reports_res.text}")
        sys.exit(1)
        
    reports_data = reports_res.json()
    my_reports = reports_data.get("reports", [])
    print(f"Verified! Found {len(my_reports)} reports in history.")
    
    # Check if our new report is in the list
    new_report = next((r for r in my_reports if r["id"] == submit_data.get("report_id")), None)
    if new_report:
        print("Verification success: New report is present in history with Cloudinary URL!")
    else:
        print("Error: New report not found in user history.")
        sys.exit(1)

if __name__ == "__main__":
    test_flow()
