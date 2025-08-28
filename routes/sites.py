from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from db import get_db
import schemas
import crud

router = APIRouter(prefix="/sites", tags=["sites"])


@router.post("/", response_model=schemas.SiteRead)
def create_site(payload: schemas.SiteCreate, db: Session = Depends(get_db)):
    return crud.create_site(db, payload)


@router.get("/", response_model=list[schemas.SiteRead])
def list_sites(db: Session = Depends(get_db)):
    return crud.list_sites(db)


@router.get("/{site_id}", response_model=schemas.SiteRead)
def get_site(site_id: int, db: Session = Depends(get_db)):
    obj = crud.get_site(db, site_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Site not found")
    return obj


@router.put("/{site_id}", response_model=schemas.SiteRead)
def update_site(site_id: int, payload: schemas.SiteUpdate, db: Session = Depends(get_db)):
    obj = crud.update_site(db, site_id, payload)
    if not obj:
        raise HTTPException(status_code=404, detail="Site not found")
    return obj


@router.delete("/{site_id}")
def delete_site(site_id: int, db: Session = Depends(get_db)):
    ok = crud.delete_site(db, site_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Site not found")
    return {"ok": True}

