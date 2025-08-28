# train_demand.py
import pandas as pd
import numpy as np
from sqlalchemy import create_engine, text
from dateutil.relativedelta import relativedelta
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import joblib
from datetime import date
import os

# ---- DB SETUP ----
# Use the same database URL as your main application
ENGINE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg2://postgres:postgres@localhost:5432/catrentals")
engine = create_engine(ENGINE_URL)

# ---- LOAD RENTALS + EQUIPMENT ----
q = """
SELECT r.rental_id, r.customer_id, r.equipment_id, e.type AS equipment_type,
       r.check_out_date::date AS check_out_date,
       r.engine_hours_per_day, r.idle_hours_per_day, r.operating_days
FROM rentals r
JOIN equipment e ON e.equipment_id = r.equipment_id
"""
rentals = pd.read_sql(text(q), engine)

# ---- BUILD MONTH KEY & AGGREGATE DEMAND ----
rentals["month"] = pd.to_datetime(rentals["check_out_date"]).dt.to_period("M").dt.to_timestamp()
grp = (rentals
       .groupby(["customer_id", "equipment_type", "month"])
       .size()
       .reset_index(name="rental_cnt"))

# ensure full monthly grid so lags exist
def complete_grid(df):
    out = []
    for (cid, et), sub in df.groupby(["customer_id", "equipment_type"]):
        idx = pd.period_range(sub["month"].min(), sub["month"].max(), freq="M").to_timestamp()
        s = sub.set_index("month").reindex(idx).fillna(0.0)
        s["customer_id"] = cid
        s["equipment_type"] = et
        s["rental_cnt"] = s[0] if 0 in s.columns else s["rental_cnt"]
        s = s[["customer_id","equipment_type","rental_cnt"]]
        s["month"] = s.index
        out.append(s.reset_index(drop=True))
    return pd.concat(out, ignore_index=True)

grid = complete_grid(grp)

# ---- LAGS & FEATURES ----
grid = grid.sort_values(["customer_id","equipment_type","month"])
for k in (1, 2, 3):
    grid[f"lag_{k}"] = grid.groupby(["customer_id","equipment_type"])["rental_cnt"].shift(k)
grid["ma_3"] = grid[["lag_1","lag_2","lag_3"]].mean(axis=1)
grid["month_num"] = pd.to_datetime(grid["month"]).dt.month
grid["cust_total_so_far"] = (grid
    .groupby("customer_id")["rental_cnt"]
    .cumsum().shift(1))

# drop first few months with no lags
grid = grid.dropna().reset_index(drop=True)

# Next-month target: move rental_cnt back by -1 within series
grid["target_next_month"] = (grid
    .groupby(["customer_id","equipment_type"])["rental_cnt"]
    .shift(-1))
grid = grid.dropna(subset=["target_next_month"])

feature_cols = ["lag_1","lag_2","lag_3","ma_3","month_num","cust_total_so_far"]
X = grid[feature_cols].values
y = grid["target_next_month"].values

X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, shuffle=True, random_state=42)

model = GradientBoostingRegressor(random_state=42)
model.fit(X_train, y_train)
preds = model.predict(X_val)
print("MAE:", round(mean_absolute_error(y_val, preds), 3))

# Save model in the ml folder
model_path = os.path.join(os.path.dirname(__file__), "demand_model.pkl")
joblib.dump({"model": model, "feature_cols": feature_cols}, model_path)
print(f"Saved: {model_path}")

# Print some model info
print(f"Training data shape: {X_train.shape}")
print(f"Validation data shape: {X_val.shape}")
print(f"Feature columns: {feature_cols}")
print(f"Number of customers in training: {grid['customer_id'].nunique()}")
print(f"Number of equipment types: {grid['equipment_type'].nunique()}")

