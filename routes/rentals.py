from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import select
from db import get_db
import schemas
import crud
from models import Rental, Equipment
from datetime import date

router = APIRouter(prefix="/rentals", tags=["rentals"]) 


@router.post("/", response_model=schemas.RentalRead)
def create_rental(payload: schemas.RentalCreate, db: Session = Depends(get_db)):
    try:
        return crud.create_rental(db, payload)
    except Exception as e:
        print(f"Error in create_rental endpoint: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/", response_model=list[schemas.RentalRead])
def list_rentals(db: Session = Depends(get_db)):
    return crud.list_rentals(db)


# Static paths first to avoid conflict with /{rental_id}
@router.get("/active", response_model=list[schemas.RentalRead])
def active_rentals(db: Session = Depends(get_db)):
    stmt = select(Rental).where((Rental.check_in_date.is_(None)) | (Rental.check_in_date > date.today()))
    return db.execute(stmt).scalars().all()


@router.get("/equipment-status/summary")
def equipment_status_summary(db: Session = Depends(get_db)):
    rows = db.execute(select(Equipment.status)).scalars().all()
    summary: dict[str, int] = {}
    for status in rows:
        summary[status] = summary.get(status, 0) + 1
    return summary


@router.get("/{rental_id}", response_model=schemas.RentalRead)
def get_rental(rental_id: int, db: Session = Depends(get_db)):
    obj = crud.get_rental(db, rental_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Rental not found")
    return obj


@router.put("/{rental_id}", response_model=schemas.RentalRead)
def update_rental(rental_id: int, payload: schemas.RentalUpdate, db: Session = Depends(get_db)):
    obj = crud.update_rental(db, rental_id, payload)
    if not obj:
        raise HTTPException(status_code=404, detail="Rental not found")
    return obj


@router.delete("/{rental_id}")
def delete_rental(rental_id: int, db: Session = Depends(get_db)):
    ok = crud.delete_rental(db, rental_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Rental not found")
    return {"ok": True}

