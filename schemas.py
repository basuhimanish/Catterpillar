from typing import Optional, List
from datetime import date
from pydantic import BaseModel


# Equipment
class EquipmentBase(BaseModel):
    type: str
    status: str


class EquipmentCreate(EquipmentBase):
    pass


class EquipmentUpdate(BaseModel):
    type: Optional[str] = None
    status: Optional[str] = None


class EquipmentRead(EquipmentBase):
    equipment_id: int

    class Config:
        from_attributes = True


# Customer
class CustomerBase(BaseModel):
    name: str
    contact: Optional[str] = None


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    contact: Optional[str] = None


class CustomerRead(CustomerBase):
    customer_id: int

    class Config:
        from_attributes = True


# Site
class SiteBase(BaseModel):
    location: str
    customer_id: int


class SiteCreate(SiteBase):
    pass


class SiteUpdate(BaseModel):
    location: Optional[str] = None
    customer_id: Optional[int] = None


class SiteRead(SiteBase):
    site_id: int

    class Config:
        from_attributes = True


# Operator (minimal for last_operator_id FK)
class OperatorBase(BaseModel):
    name: str
    assigned_site: Optional[str] = None


class OperatorCreate(OperatorBase):
    pass


class OperatorRead(OperatorBase):
    operator_id: int

    class Config:
        from_attributes = True


# Rental
class RentalBase(BaseModel):
    equipment_id: int
    site_id: int
    customer_id: int
    check_out_date: date
    check_in_date: Optional[date] = None
    engine_hours_per_day: Optional[float] = None
    idle_hours_per_day: Optional[float] = None
    operating_days: Optional[int] = None
    last_operator_id: Optional[int] = None


class RentalCreate(RentalBase):
    pass


class RentalUpdate(BaseModel):
    equipment_id: Optional[int] = None
    site_id: Optional[int] = None
    customer_id: Optional[int] = None
    check_out_date: Optional[date] = None
    check_in_date: Optional[date] = None
    engine_hours_per_day: Optional[float] = None
    idle_hours_per_day: Optional[float] = None
    operating_days: Optional[int] = None
    last_operator_id: Optional[int] = None


class RentalRead(RentalBase):
    rental_id: int

    class Config:
        from_attributes = True


# UsageLog
class UsageLogBase(BaseModel):
    equipment_id: int
    date: date
    runtime_hours: float
    idle_hours: float
    fuel_usage: Optional[float] = None


class UsageLogCreate(UsageLogBase):
    pass


class UsageLogUpdate(BaseModel):
    equipment_id: Optional[int] = None
    date: Optional[date] = None
    runtime_hours: Optional[float] = None
    idle_hours: Optional[float] = None
    fuel_usage: Optional[float] = None


class UsageLogRead(UsageLogBase):
    log_id: int

    class Config:
        from_attributes = True

