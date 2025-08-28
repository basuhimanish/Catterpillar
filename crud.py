from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import select
from models import Equipment, Customer, Site, Rental, UsageLog, Operator
import schemas


# Generic helpers

def get_or_none(db: Session, model, id_field_name: str, id_value: int):
    stmt = select(model).where(getattr(model, id_field_name) == id_value)
    return db.execute(stmt).scalar_one_or_none()


# Equipment

def create_equipment(db: Session, data: schemas.EquipmentCreate) -> Equipment:
    # Remove equipment_id if it exists to let the database auto-generate it
    data_dict = data.dict()
    if 'equipment_id' in data_dict:
        del data_dict['equipment_id']
    
    try:
        # Get the max equipment_id and increment by 1
        from sqlalchemy import text
        result = db.execute(text("SELECT COALESCE(MAX(equipment_id), 0) + 1 FROM equipment"))
        next_id = result.scalar()
        
        # Create the equipment with the next ID
        obj = Equipment(equipment_id=next_id, **data_dict)
        db.add(obj)
        db.commit()
        db.refresh(obj)
        return obj
    except Exception as e:
        db.rollback()
        print(f"Error creating equipment: {e}")
        # Fallback: try without specifying equipment_id
        try:
            obj = Equipment(**data_dict)
            db.add(obj)
            db.commit()
            db.refresh(obj)
            return obj
        except Exception as e2:
            db.rollback()
            print(f"Fallback error creating equipment: {e2}")
            raise


def list_equipment(db: Session) -> List[Equipment]:
    return db.execute(select(Equipment)).scalars().all()


def get_equipment(db: Session, equipment_id: int) -> Optional[Equipment]:
    return get_or_none(db, Equipment, "equipment_id", equipment_id)


def update_equipment(db: Session, equipment_id: int, data: schemas.EquipmentUpdate) -> Optional[Equipment]:
    obj = get_equipment(db, equipment_id)
    if not obj:
        return None
    for field, value in data.dict(exclude_unset=True).items():
        setattr(obj, field, value)
    db.commit()
    db.refresh(obj)
    return obj


def delete_equipment(db: Session, equipment_id: int) -> bool:
    obj = get_equipment(db, equipment_id)
    if not obj:
        return False
    db.delete(obj)
    db.commit()
    return True


# Customers

def create_customer(db: Session, data: schemas.CustomerCreate) -> Customer:
    # Remove customer_id if it exists to let the database auto-generate it
    data_dict = data.dict()
    if 'customer_id' in data_dict:
        del data_dict['customer_id']
    
    try:
        # Get the max customer_id and increment by 1
        from sqlalchemy import text
        result = db.execute(text("SELECT COALESCE(MAX(customer_id), 0) + 1 FROM customers"))
        next_id = result.scalar()
        
        # Create the customer with the next ID
        obj = Customer(customer_id=next_id, **data_dict)
        db.add(obj)
        db.commit()
        db.refresh(obj)
        return obj
    except Exception as e:
        db.rollback()
        print(f"Error creating customer: {e}")
        # Fallback: try without specifying customer_id
        try:
            obj = Customer(**data_dict)
            db.add(obj)
            db.commit()
            db.refresh(obj)
            return obj
        except Exception as e2:
            db.rollback()
            print(f"Fallback error creating customer: {e2}")
            raise


def list_customers(db: Session) -> List[Customer]:
    return db.execute(select(Customer)).scalars().all()


def get_customer(db: Session, customer_id: int) -> Optional[Customer]:
    return get_or_none(db, Customer, "customer_id", customer_id)


def update_customer(db: Session, customer_id: int, data: schemas.CustomerUpdate) -> Optional[Customer]:
    obj = get_customer(db, customer_id)
    if not obj:
        return None
    for field, value in data.dict(exclude_unset=True).items():
        setattr(obj, field, value)
    db.commit()
    db.refresh(obj)
    return obj


def delete_customer(db: Session, customer_id: int) -> bool:
    obj = get_customer(db, customer_id)
    if not obj:
        return False
    db.delete(obj)
    db.commit()
    return True


# Sites

def create_site(db: Session, data: schemas.SiteCreate) -> Site:
    # Remove site_id if it exists to let the database auto-generate it
    data_dict = data.dict()
    if 'site_id' in data_dict:
        del data_dict['site_id']
    
    try:
        # Get the max site_id and increment by 1
        from sqlalchemy import text
        result = db.execute(text("SELECT COALESCE(MAX(site_id), 0) + 1 FROM sites"))
        next_id = result.scalar()
        
        # Create the site with the next ID
        obj = Site(site_id=next_id, **data_dict)
        db.add(obj)
        db.commit()
        db.refresh(obj)
        return obj
    except Exception as e:
        db.rollback()
        print(f"Error creating site: {e}")
        # Fallback: try without specifying site_id
        try:
            obj = Site(**data_dict)
            db.add(obj)
            db.commit()
            db.refresh(obj)
            return obj
        except Exception as e2:
            db.rollback()
            print(f"Fallback error creating site: {e2}")
            raise


def list_sites(db: Session) -> List[Site]:
    return db.execute(select(Site)).scalars().all()


def get_site(db: Session, site_id: int) -> Optional[Site]:
    return get_or_none(db, Site, "site_id", site_id)


def update_site(db: Session, site_id: int, data: schemas.SiteUpdate) -> Optional[Site]:
    obj = get_site(db, site_id)
    if not obj:
        return None
    for field, value in data.dict(exclude_unset=True).items():
        setattr(obj, field, value)
    db.commit()
    db.refresh(obj)
    return obj


def delete_site(db: Session, site_id: int) -> bool:
    obj = get_site(db, site_id)
    if not obj:
        return False
    db.delete(obj)
    db.commit()
    return True


# Rentals

def create_rental(db: Session, data: schemas.RentalCreate) -> Rental:
    # Remove rental_id if it exists to let the database auto-generate it
    data_dict = data.dict()
    if 'rental_id' in data_dict:
        del data_dict['rental_id']
    
    try:
        # Get t
        from sqlalchemy import text
        result = db.execute(text("SELECT COALESCE(MAX(rental_id), 0) + 1 FROM rentals"))
        next_id = result.scalar()
        
        # Create the rental with the next ID
        obj = Rental(rental_id=next_id, **data_dict)
        db.add(obj)
        db.commit()
        db.refresh(obj)
        return obj
    except Exception as e:
        db.rollback()
        print(f"Error creating rental: {e}")
        # Fallback: try without specifying rental_id
        try:
            obj = Rental(**data_dict)
            db.add(obj)
            db.commit()
            db.refresh(obj)
            return obj
        except Exception as e2:
            db.rollback()
            print(f"Fallback error creating rental: {e2}")
            raise


def list_rentals(db: Session) -> List[Rental]:
    return db.execute(select(Rental)).scalars().all()


def get_rental(db: Session, rental_id: int) -> Optional[Rental]:
    return get_or_none(db, Rental, "rental_id", rental_id)


def update_rental(db: Session, rental_id: int, data: schemas.RentalUpdate) -> Optional[Rental]:
    obj = get_rental(db, rental_id)
    if not obj:
        return None
    for field, value in data.dict(exclude_unset=True).items():
        setattr(obj, field, value)
    db.commit()
    db.refresh(obj)
    return obj


def delete_rental(db: Session, rental_id: int) -> bool:
    obj = get_rental(db, rental_id)
    if not obj:
        return False
    db.delete(obj)
    db.commit()
    return True


# Usage Logs

def create_usage_log(db: Session, data: schemas.UsageLogCreate) -> UsageLog:
    obj = UsageLog(**data.dict())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def list_usage_logs(db: Session) -> List[UsageLog]:
    return db.execute(select(UsageLog)).scalars().all()


def get_usage_log(db: Session, log_id: int) -> Optional[UsageLog]:
    return get_or_none(db, UsageLog, "log_id", log_id)


def update_usage_log(db: Session, log_id: int, data: schemas.UsageLogUpdate) -> Optional[UsageLog]:
    obj = get_usage_log(db, log_id)
    if not obj:
        return None
    for field, value in data.dict(exclude_unset=True).items():
        setattr(obj, field, value)
    db.commit()
    db.refresh(obj)
    return obj


def delete_usage_log(db: Session, log_id: int) -> bool:
    obj = get_usage_log(db, log_id)
    if not obj:
        return False
    db.delete(obj)
    db.commit()
    return True

