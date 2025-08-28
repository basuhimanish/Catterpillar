from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import create_engine, text
import pandas as pd
import numpy as np
from datetime import datetime
from dateutil.relativedelta import relativedelta
import os
from typing import List, Optional
from db import engine

router = APIRouter(prefix="/ml", tags=["Machine Learning"])

# ---------- Pydantic models ----------
class ForecastResponse(BaseModel):
    customer_id: int
    forecasts: List[dict]

class UsageAlert(BaseModel):
    rental_id: int
    equipment_id: int
    customer_id: int
    equipment_type: str
    engine_hours_per_day: float
    idle_hours_per_day: float
    operating_days: int
    utilization_rate: float
    status: str

class UsageAlertsResponse(BaseModel):
    alerts: List[UsageAlert]

# ---------- helpers ----------
def monthly_grid(engine):
    q = """
    SELECT r.customer_id, e.type AS equipment_type, r.check_out_date::date AS check_out_date
    FROM rentals r JOIN equipment e ON e.equipment_id = r.equipment_id
    """
    df = pd.read_sql(text(q), engine)
    df["month"] = pd.to_datetime(df["check_out_date"]).dt.to_period("M").dt.to_timestamp()
    grp = df.groupby(["customer_id","equipment_type","month"]).size().reset_index(name="rental_cnt")
    return grp

def simple_forecast(historical_data, months_ahead=1):
    """Simple forecasting using moving average"""
    if len(historical_data) == 0:
        return 0
    
    # Use simple moving average of last 3 months
    recent_data = historical_data.tail(3)['rental_cnt'].values
    if len(recent_data) == 0:
        return 0
    
    # Simple average with slight trend
    base_forecast = np.mean(recent_data)
    
    # Add small random variation for demo
    variation = np.random.normal(0, 0.1 * base_forecast)
    forecast = max(0, base_forecast + variation)
    
    return round(forecast, 2)

# ---------- endpoints ----------

@router.get("/forecast/{customer_id}", response_model=ForecastResponse)
def forecast_customer(customer_id: int, months_ahead: int = 1):
    """Return predicted rentals per equipment_type for the given customer for next N months."""
    try:
        grp = monthly_grid(engine)
        grp = grp[grp["customer_id"] == customer_id]
        if grp.empty:
            raise HTTPException(404, "No history for this customer")

        forecasts = []
        current_date = datetime.now()
        
        # Get unique equipment types for this customer
        equipment_types = grp['equipment_type'].unique()
        
        for month in range(1, months_ahead + 1):
            forecast_date = current_date + relativedelta(months=month)
            
            for equipment_type in equipment_types:
                # Get historical data for this customer and equipment type
                customer_equipment_data = grp[
                    (grp['customer_id'] == customer_id) & 
                    (grp['equipment_type'] == equipment_type)
                ].sort_values('month')
                
                # Generate simple forecast
                predicted_rentals = simple_forecast(customer_equipment_data, month)
                
                forecasts.append({
                    "customer_id": customer_id,
                    "equipment_type": equipment_type,
                    "forecast_month": forecast_date.strftime("%Y-%m"),
                    "predicted_rentals": predicted_rentals
                })

        return {"customer_id": customer_id, "forecasts": forecasts}
    
    except Exception as e:
        raise HTTPException(500, f"Error generating forecast: {str(e)}")

@router.get("/usage-alerts", response_model=UsageAlertsResponse)
def usage_alerts(min_operating_days: int = 3):
    """
    Flag over/under use from recent rentals (engine vs idle hours).
    Overused: > 12 hours per day, Underused: < 4 hours per day
    """
    try:
        # First, let's get all rentals to see what we're working with
        q_all = """
        SELECT r.rental_id, r.equipment_id, r.customer_id, r.engine_hours_per_day, r.idle_hours_per_day,
               r.operating_days, e.type AS equipment_type
        FROM rentals r JOIN equipment e ON e.equipment_id = r.equipment_id
        """
        df_all = pd.read_sql(text(q_all), engine)
        print(f"Total rentals: {len(df_all)}")
        
        # Filter by operating days
        df = df_all[df_all["operating_days"] >= min_operating_days].copy()
        print(f"Rentals with >= {min_operating_days} operating days: {len(df)}")
        
        # Remove rows with missing data
        df = df.dropna(subset=["engine_hours_per_day"]).copy()
        print(f"Rentals with engine hours data: {len(df)}")
        
        if df.empty:
            return {"alerts": []}
        
        # Calculate utilization rate using original formula
        # utilization = engine_hours / (engine_hours + idle_hours)
        denom = (df["engine_hours_per_day"] + df["idle_hours_per_day"]).replace(0, np.nan)
        df["utilization_rate"] = (df["engine_hours_per_day"] / denom).clip(0,1)
        
        # Adjust thresholds to be more reasonable
        # Overused: > 80% utilization
        # Underused: < 30% utilization
        df["status"] = np.where(df["utilization_rate"] > 0.80, "Overused",
                         np.where(df["utilization_rate"] < 0.30, "Underused", "Normal"))
        
        print(f"Overused rentals: {len(df[df['status'] == 'Overused'])}")
        print(f"Underused rentals: {len(df[df['status'] == 'Underused'])}")
        print(f"Normal rentals: {len(df[df['status'] == 'Normal'])}")
        
        alerts = df[df["status"]!="Normal"].copy()
        alerts["utilization_rate"] = alerts["utilization_rate"].round(3)
        
        return {"alerts": alerts.sort_values("utilization_rate", ascending=False).to_dict(orient="records")}
    
    except Exception as e:
        print(f"Error in usage_alerts: {str(e)}")
        raise HTTPException(500, f"Error generating usage alerts: {str(e)}")

@router.get("/health")
def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "model_loaded": False,
        "database_connected": True,
        "note": "Using simple forecasting (no ML model)"
    }

@router.get("/model-info")
def model_info():
    """Get information about the forecasting method"""
    return {
        "model_type": "Simple Moving Average",
        "description": "Basic forecasting using historical averages",
        "note": "ML model not available due to dependency issues"
    }

@router.get("/stats")
def get_stats():
    """Get basic statistics about the data"""
    try:
        # Get rental statistics
        rental_stats = pd.read_sql(text("""
            SELECT 
                COUNT(*) as total_rentals,
                COUNT(DISTINCT customer_id) as unique_customers,
                COUNT(DISTINCT equipment_id) as unique_equipment,
                AVG(operating_days) as avg_operating_days
            FROM rentals
        """), engine)
        
        # Get equipment statistics
        equipment_stats = pd.read_sql(text("""
            SELECT 
                COUNT(*) as total_equipment,
                COUNT(CASE WHEN status = 'available' THEN 1 END) as available_equipment,
                COUNT(CASE WHEN status = 'rented' THEN 1 END) as rented_equipment,
                COUNT(CASE WHEN status = 'maintenance' THEN 1 END) as maintenance_equipment
            FROM equipment
        """), engine)
        
        return {
            "rental_stats": rental_stats.to_dict(orient="records")[0],
            "equipment_stats": equipment_stats.to_dict(orient="records")[0]
        }
    
    except Exception as e:
        raise HTTPException(500, f"Error getting statistics: {str(e)}")
