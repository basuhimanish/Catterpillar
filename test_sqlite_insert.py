import sqlite3
from datetime import datetime

def test_sqlite_insert():
    try:
        # Connect to the database
        conn = sqlite3.connect('catrentals.db')
        cursor = conn.cursor()
        
        # Test inserting a rental directly
        insert_sql = """
        INSERT INTO rentals (equipment_id, site_id, customer_id, check_out_date, 
                           engine_hours_per_day, idle_hours_per_day, operating_days, last_operator_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """
        
        values = (1, 4, 2, '2024-01-15', 8.0, 2.0, 7, 2)
        
        print("Testing direct SQLite insertion...")
        print(f"SQL: {insert_sql}")
        print(f"Values: {values}")
        
        cursor.execute(insert_sql, values)
        conn.commit()
        
        # Get the inserted rental
        rental_id = cursor.lastrowid
        print(f"✅ Success! Inserted rental with ID: {rental_id}")
        
        # Verify the insertion
        cursor.execute("SELECT * FROM rentals WHERE rental_id = ?", (rental_id,))
        result = cursor.fetchone()
        print(f"Retrieved rental: {result}")
        
        conn.close()
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_sqlite_insert()
 the api mig or goin