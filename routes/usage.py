from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import select, func
from db import get_db
import schemas
import crud
from models import UsageLog

router = APIRouter(prefix="/usage", tags=["usage"]) 


@router.post("/", response_model=schemas.UsageLogRead)
def create_usage(payload: schemas.UsageLogCreate, db: Session = Depends(get_db)):
    return crud.create_usage_log(db, payload)


@router.get("/", response_model=list[schemas.UsageLogRead])
def list_usage(db: Session = Depends(get_db)):
    return crud.list_usage_logs(db)


# Static path before dynamic /{log_id}
@router.get("/runtime_idle_by_equipment")
def runtime_idle_by_equipment(db: Session = Depends(get_db)):
    stmt = (
        select(
            UsageLog.equipment_id,
            func.sum(UsageLog.runtime_hours).label("runtime_hours"),
            func.sum(UsageLog.idle_hours).label("idle_hours"),
        )
        .group_by(UsageLog.equipment_id)
        .order_by(UsageLog.equipment_id)
    )
    rows = db.execute(stmt).all()
    return [
        {"equipment_id": r[0], "runtime_hours": float(r[1] or 0), "idle_hours": float(r[2] or 0)}
        for r in rows
    ]


@router.get("/{log_id}", response_model=schemas.UsageLogRead)
def get_usage(log_id: int, db: Session = Depends(get_db)):
    obj = crud.get_usage_log(db, log_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Usage log not found")
    return obj


@router.put("/{log_id}", response_model=schemas.UsageLogRead)
def update_usage(log_id: int, payload: schemas.UsageLogUpdate, db: Session = Depends(get_db)):
    obj = crud.update_usage_log(db, log_id, payload)
    if not obj:
        raise HTTPException(status_code=404, detail="Usage log not found")
    return obj


@router.delete("/{log_id}")
def delete_usage(log_id: int, db: Session = Depends(get_db)):
    ok = crud.delete_usage_log(db, log_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Usage log not found")
    return {"ok": True}

