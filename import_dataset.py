import json
from datetime import datetime
from db import SessionLocal
from models import Equipment, Customer, Site, Rental, UsageLog, Operator

def parse_date(date_str):
    """Parse date string to datetime object"""
    if not date_str:
        return None
    try:
        return datetime.strptime(date_str, "%Y-%m-%d").date()
    except:
        return None

def import_dataset():
    """Import data from smart_rental_dataset.json into database"""
    db = SessionLocal()
    
    try:
        print("Loading smart_rental_dataset.json...")
        with open('smart_rental_dataset.json', 'r') as f:
            data = json.load(f)
        
        print("Starting data import...")
        
        # Import Equipment
        print("Importing equipment...")
        for eq_data in data.get('equipment', []):
            equipment = Equipment(
                equipment_id=eq_data['equipment_id'],
                type=eq_data['type'],
                status=eq_data['status']
            )
            db.add(equipment)
        print(f"✅ Imported {len(data.get('equipment', []))} equipment items")
        
        # Import Customers
        print("Importing customers...")
        for cust_data in data.get('customers', []):
            customer = Customer(
                customer_id=cust_data['customer_id'],
                name=cust_data['name'],
                contact=cust_data.get('contact', '')
            )
            db.add(customer)
        print(f"✅ Imported {len(data.get('customers', []))} customers")
        
        # Import Sites
        print("Importing sites...")
        for site_data in data.get('sites', []):
            site = Site(
                site_id=site_data['site_id'],
                location=site_data['location'],
                customer_id=site_data['customer_id']
            )
            db.add(site)
        print(f"✅ Imported {len(data.get('sites', []))} sites")
        
        # Import Operators (if they exist in the dataset)
        print("Importing operators...")
        operators_data = data.get('operators', [])
        if operators_data:
            for op_data in operators_data:
                operator = Operator(
                    operator_id=op_data['operator_id'],
                    name=op_data['name'],
                    assigned_site=op_data.get('assigned_site', '')
                )
                db.add(operator)
            print(f"✅ Imported {len(operators_data)} operators")
        else:
            print("⚠️ No operators data found in dataset")
        
        # Import Rentals
        print("Importing rentals...")
        for rental_data in data.get('rentals', []):
            rental = Rental(
                rental_id=rental_data['rental_id'],
                equipment_id=rental_data['equipment_id'],
                site_id=rental_data['site_id'],
                customer_id=rental_data['customer_id'],
                check_out_date=parse_date(rental_data['check_out_date']),
                check_in_date=parse_date(rental_data.get('check_in_date')),
                engine_hours_per_day=rental_data.get('engine_hours_per_day'),
                idle_hours_per_day=rental_data.get('idle_hours_per_day'),
                operating_days=rental_data.get('operating_days'),
                last_operator_id=rental_data.get('last_operator_id')
            )
            db.add(rental)
        print(f"✅ Imported {len(data.get('rentals', []))} rentals")
        
        # Import Usage Logs
        print("Importing usage logs...")
        for log_data in data.get('usage_logs', []):
            usage_log = UsageLog(
                log_id=log_data['log_id'],
                equipment_id=log_data['equipment_id'],
                date=parse_date(log_data['date']),
                runtime_hours=log_data['runtime_hours'],
                idle_hours=log_data['idle_hours'],
                fuel_usage=log_data.get('fuel_usage')
            )
            db.add(usage_log)
        print(f"✅ Imported {len(data.get('usage_logs', []))} usage logs")
        
        # Commit all changes
        db.commit()
        print("🎉 Dataset import completed successfully!")
        
        # Print summary
        print("\n📊 Import Summary:")
        print(f"Equipment: {len(data.get('equipment', []))} items")
        print(f"Customers: {len(data.get('customers', []))} customers")
        print(f"Sites: {len(data.get('sites', []))} sites")
        print(f"Operators: {len(data.get('operators', []))} operators")
        print(f"Rentals: {len(data.get('rentals', []))} rentals")
        print(f"Usage Logs: {len(data.get('usage_logs', []))} logs")
        
    except Exception as e:
        print(f"❌ Error importing dataset: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    import_dataset()
