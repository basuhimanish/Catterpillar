from sqlalchemy import Column, Integer, String, Date, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from db import Base


class Equipment(Base):
    __tablename__ = "equipment"

    equipment_id = Column(Integer, primary_key=True, index=True)
    type = Column(String, nullable=False)
    status = Column(String, nullable=False)  # available, rented, maintenance

    # Relationships
    rentals = relationship("Rental", back_populates="equipment")
    usage_logs = relationship("UsageLog", back_populates="equipment")


class Customer(Base):
    __tablename__ = "customers"

    customer_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    contact = Column(String, nullable=True)

    # Relationships
    sites = relationship("Site", back_populates="customer")
    rentals = relationship("Rental", back_populates="customer")


class Site(Base):
    __tablename__ = "sites"

    site_id = Column(Integer, primary_key=True, index=True)
    location = Column(String, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.customer_id"), nullable=False)

    # Relationships
    customer = relationship("Customer", back_populates="sites")
    rentals = relationship("Rental", back_populates="site")


class Operator(Base):
    __tablename__ = "operators"

    operator_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    assigned_site = Column(String, nullable=True)

    # Relationships
    rentals = relationship("Rental", back_populates="last_operator")


class Rental(Base):
    __tablename__ = "rentals"

    rental_id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(Integer, ForeignKey("equipment.equipment_id"), nullable=False)
    site_id = Column(Integer, ForeignKey("sites.site_id"), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.customer_id"), nullable=False)
    check_out_date = Column(Date, nullable=False)
    check_in_date = Column(Date, nullable=True)
    engine_hours_per_day = Column(Float, nullable=True)
    idle_hours_per_day = Column(Float, nullable=True)
    operating_days = Column(Integer, nullable=True)
    last_operator_id = Column(Integer, ForeignKey("operators.operator_id"), nullable=True)

    # Relationships
    equipment = relationship("Equipment", back_populates="rentals")
    site = relationship("Site", back_populates="rentals")
    customer = relationship("Customer", back_populates="rentals")
    last_operator = relationship("Operator", back_populates="rentals")


class UsageLog(Base):
    __tablename__ = "usage_logs"

    log_id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(Integer, ForeignKey("equipment.equipment_id"), nullable=False)
    date = Column(Date, nullable=False)
    runtime_hours = Column(Float, nullable=False)
    idle_hours = Column(Float, nullable=False)
    fuel_usage = Column(Float, nullable=True)

    # Relationships
    equipment = relationship("Equipment", back_populates="usage_logs") 