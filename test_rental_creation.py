import requests
import json

# Test rental creation
def test_rental_creation():
    url = "http://localhost:8000/rentals/"
    
    # Test data with different date format
    rental_data = {
        "equipment_id": 1,
        "site_id": 4,
        "customer_id": 2,
        "check_out_date": "2024-01-15T00:00:00",
        "engine_hours_per_day": 8.0,
        "idle_hours_per_day": 2.0,
        "operating_days": 7,
        "last_operator_id": 2
    }
    
    print("Testing rental creation...")
    print(f"URL: {url}")
    print(f"Data: {json.dumps(rental_data, indent=2)}")
    
    try:
        response = requests.post(url, json=rental_data)
        print(f"Status Code: {response.status_code}")
        print(f"Headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            print("✅ Success!")
            print(f"Response: {response.json()}")
        else:
            print("❌ Error!")
            print(f"Response Text: {response.text}")
            print(f"Response Content: {response.content}")
            
    except Exception as e:
        print(f"❌ Exception: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_rental_creation()
