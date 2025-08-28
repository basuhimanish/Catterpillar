from datetime import date, timedelta
from db import SessionLocal
from models import Equipment, Customer, Site, Rental, UsageLog, Operator


def main() -> None:
    db = SessionLocal()
    try:
        # Seed Customers
        if db.query(Customer).count() == 0:
            cust1 = Customer(name="ACME Construction", contact="acme@example.com")
            cust2 = Customer(name="BuildRight Ltd", contact="ops@buildright.com")
            db.add_all([cust1, cust2])
            db.commit()

        customers = db.query(Customer).all()

        # Seed Sites
        if db.query(Site).count() == 0 and customers:
            s1 = Site(location="Houston Plant", customer_id=customers[0].customer_id)
            s2 = Site(location="Dallas Yard", customer_id=customers[-1].customer_id)
            db.add_all([s1, s2])
            db.commit()

        sites = db.query(Site).all()

        # Seed Equipment
        if db.query(Equipment).count() == 0:
            e1 = Equipment(type="Excavator", status="available")
            e2 = Equipment(type="Bulldozer", status="rented")
            e3 = Equipment(type="Generator", status="maintenance")
            db.add_all([e1, e2, e3])
            db.commit()

        equipment = db.query(Equipment).all()

        # Seed Operators
        if db.query(Operator).count() == 0:
            op1 = Operator(name="John Doe", assigned_site="Houston Plant")
            op2 = Operator(name="Jane Smith", assigned_site="Dallas Yard")
            db.add_all([op1, op2])
            db.commit()

        operators = db.query(Operator).all()

        # Seed Rentals (make one active)
        if db.query(Rental).count() == 0 and equipment and sites and customers:
            active_rental = Rental(
                equipment_id=equipment[1].equipment_id,
                site_id=sites[0].site_id,
                customer_id=customers[0].customer_id,
                check_out_date=date.today() - timedelta(days=3),
                check_in_date=None,
                engine_hours_per_day=5.0,
                idle_hours_per_day=2.0,
                operating_days=3,
                last_operator_id=operators[0].operator_id if operators else None,
            )
            past_rental = Rental(
                equipment_id=equipment[0].equipment_id,
                site_id=sites[-1].site_id,
                customer_id=customers[-1].customer_id,
                check_out_date=date.today() - timedelta(days=10),
                check_in_date=date.today() - timedelta(days=2),
                engine_hours_per_day=6.0,
                idle_hours_per_day=1.0,
                operating_days=8,
                last_operator_id=operators[-1].operator_id if operators else None,
            )
            # Update equipment statuses to reflect rentals
            equipment[1].status = "rented"
            db.add_all([active_rental, past_rental])
            db.commit()

        # Seed Usage Logs
        if db.query(UsageLog).count() == 0 and equipment:
            today = date.today()
            logs = []
            for i in range(3):
                logs.append(UsageLog(
                    equipment_id=equipment[1].equipment_id,
                    date=today - timedelta(days=i+1),
                    runtime_hours=4.0 + i,
                    idle_hours=1.0,
                    fuel_usage=10.0 + i,
                ))
            for i in range(2):
                logs.append(UsageLog(
                    equipment_id=equipment[0].equipment_id,
                    date=today - timedelta(days=i+5),
                    runtime_hours=3.0 + i,
                    idle_hours=0.5,
                    fuel_usage=8.0 + i,
                ))
            db.add_all(logs)
            db.commit()

        print("Seeded sample data.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
