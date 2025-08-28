from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from db import get_db
import schemas
import crud

router = APIRouter(prefix="/equipment", tags=["equipment"])


@router.post("/", response_model=schemas.EquipmentRead)
def create_equipment(payload: schemas.EquipmentCreate, db: Session = Depends(get_db)):
    return crud.create_equipment(db, payload)


@router.get("/", response_model=list[schemas.EquipmentRead])
def list_equipment(db: Session = Depends(get_db)):
    return crud.list_equipment(db)


@router.get("/{equipment_id}", response_model=schemas.EquipmentRead)
def get_equipment(equipment_id: int, db: Session = Depends(get_db)):
    obj = crud.get_equipment(db, equipment_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Equipment not found")
    return obj


@router.put("/{equipment_id}", response_model=schemas.EquipmentRead)
def update_equipment(equipment_id: int, payload: schemas.EquipmentUpdate, db: Session = Depends(get_db)):
    obj = crud.update_equipment(db, equipment_id, payload)
    if not obj:
        raise HTTPException(status_code=404, detail="Equipment not found")
    return obj


@router.delete("/{equipment_id}")
def delete_equipment(equipment_id: int, db: Session = Depends(get_db)):
    ok = crud.delete_equipment(db, equipment_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Equipment not found")
    return {"ok": True}

