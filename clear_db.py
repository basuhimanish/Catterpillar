from db import SessionLocal
from models import Equipment, Customer, Site, Rental, UsageLog, Operator

def clear_database():
    """Delete all data from all tables"""
    db = SessionLocal()
    try:
        print("Clearing all data from database...")
        
        # Delete data from all tables in reverse dependency order
        print("Deleting usage logs...")
        db.query(UsageLog).delete()
        
        print("Deleting rentals...")
        db.query(Rental).delete()
        
        print("Deleting sites...")
        db.query(Site).delete()
        
        print("Deleting operators...")
        db.query(Operator).delete()
        
        print("Deleting customers...")
        db.query(Customer).delete()
        
        print("Deleting equipment...")
        db.query(Equipment).delete()
        
        # Commit the changes
        db.commit()
        print("✅ All data has been deleted from the database!")
        
    except Exception as e:
        print(f"❌ Error clearing database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    clear_database()
