# integrate_ml.py
"""
Script to integrate ML API endpoints into the main FastAPI application.
This can be imported into main.py to add ML functionality.
"""

from fastapi import APIRouter, HTTPException
from sqlalchemy import create_engine, text
import pandas as pd
import numpy as np
import joblib
from datetime import datetime
from dateutil.relativedelta import relativedelta
import os
from typing import List, Optional
from pydantic import BaseModel

# Use the same database URL as your main application
ENGINE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg2://postgres:postgres@localhost:5432/catrentals")
engine = create_engine(ENGINE_URL)

# Load the trained model
model_path = os.path.join(os.path.dirname(__file__), "demand_model.pkl")
if os.path.exists(model_path):
    bundle = joblib.load(model_path)
    model = bundle["model"]
    FEATURES = bundle["feature_cols"]
else:
    print("Warning: demand_model.pkl not found. Please run train_demand.py first.")
    model = None
    FEATURES = []

# Create router for ML endpoints
ml_router = APIRouter(prefix="/ml", tags=["Machine Learning"])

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

def build_features_for_prediction(df):
    # same as training
    def complete(df):
        out = []
        for (cid, et), sub in df.groupby(["customer_id","equipment_type"]):
            idx = pd.period_range(sub["month"].min(), sub["month"].max(), freq="M").to_timestamp()
            s = sub.set_index("month").reindex(idx).fillna(0.0)
            s["customer_id"] = cid
            s["equipment_type"] = et
            s["rental_cnt"] = s[0] if 0 in s.columns else s["rental_cnt"]
            s["month"] = s.index
            out.append(s.reset_index(drop=True))
        return pd.concat(out, ignore_index=True)

    grid = complete(df).sort_values(["customer_id","equipment_type","month"])
    for k in (1,2,3):
        grid[f"lag_{k}"] = grid.groupby(["customer_id","equipment_type"])["rental_cnt"].shift(k)
    grid["ma_3"] = grid[["lag_1","lag_2","lag_3"]].mean(axis=1)
    grid["month_num"] = pd.to_datetime(grid["month"]).dt.month
    grid["cust_total_so_far"] = (grid
        .groupby("customer_id")["rental_cnt"]
        .cumsum().shift(1))
    grid = grid.dropna().reset_index(drop=True)
    return grid

# ---------- ML endpoints ----------

@ml_router.get("/forecast/{customer_id}", response_model=ForecastResponse)
def forecast_customer(customer_id: int, months_ahead: int = 1):
    """Return predicted rentals per equipment_type for the given customer for next N months."""
    if model is None:
        raise HTTPException(500, "ML model not loaded. Please run train_demand.py first.")
    
    grp = monthly_grid(engine)
    grp = grp[grp["customer_id"] == customer_id]
    if grp.empty:
        raise HTTPException(404, "No history for this customer")

    grid = build_features_for_prediction(grp)

    # last month rows per equipment_type (latest feature row)
    latest_month = grid["month"].max()
    base = grid[grid["month"] == latest_month].copy()

    forecasts = []
    current_month = latest_month
    # recursive month-ahead predictions
    for h in range(months_ahead):
        base["month_num"] = (current_month + relativedelta(months=1+h)).month
        X = base[FEATURES].values
        yhat = model.predict(X)
        out = base[["customer_id","equipment_type"]].copy()
        out["forecast_month"] = (current_month + relativedelta(months=1+h)).strftime("%Y-%m")
        out["predicted_rentals"] = np.maximum(0, np.round(yhat, 2))
        forecasts.append(out)

        # feed the predicted count back into lag chain for multi-step
        base["rental_cnt"] = yhat
        base["lag_3"] = base["lag_2"]
        base["lag_2"] = base["lag_1"]
        base["lag_1"] = base["rental_cnt"]
        base["ma_3"] = base[["lag_1","lag_2","lag_3"]].mean(axis=1)
        base["cust_total_so_far"] = base["cust_total_so_far"] + base["rental_cnt"]

    ans = pd.concat(forecasts).sort_values(["forecast_month","equipment_type"])
    return {"customer_id": customer_id,
            "forecasts": ans.to_dict(orient="records")}

@ml_router.get("/usage-alerts", response_model=UsageAlertsResponse)
def usage_alerts(min_operating_days: int = 3):
    """
    Flag over/under use from recent rentals (engine vs idle hours).
    Overused: util > 0.85, Underused: util < 0.40
    """
    q = """
    SELECT r.rental_id, r.equipment_id, r.customer_id, r.engine_hours_per_day, r.idle_hours_per_day,
           r.operating_days, e.type AS equipment_type
    FROM rentals r JOIN equipment e ON e.equipment_id = r.equipment_id
    WHERE r.operating_days >= :min_days
    """
    df = pd.read_sql(text(q), engine, params={"min_days": min_operating_days})
    df = df.dropna(subset=["engine_hours_per_day","idle_hours_per_day"]).copy()
    denom = (df["engine_hours_per_day"] + df["idle_hours_per_day"]).replace(0, np.nan)
    df["utilization_rate"] = (df["engine_hours_per_day"] / denom).clip(0,1)
    df["status"] = np.where(df["utilization_rate"] > 0.85, "Overused",
                     np.where(df["utilization_rate"] < 0.40, "Underused", "Normal"))
    alerts = df[df["status"]!="Normal"].copy()
    alerts["utilization_rate"] = alerts["utilization_rate"].round(3)
    return {"alerts": alerts.sort_values("utilization_rate", ascending=False).to_dict(orient="records")}

@ml_router.get("/health")
def health_check():
    """Health check endpoint for ML service"""
    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "database_connected": True
    }

@ml_router.get("/model-info")
def model_info():
    """Get information about the loaded model"""
    if model is None:
        raise HTTPException(500, "ML model not loaded")
    
    return {
        "model_type": type(model).__name__,
        "feature_columns": FEATURES,
        "n_features": len(FEATURES),
        "model_path": model_path
    }

# Function to get the router for integration
def get_ml_router():
    return ml_router
