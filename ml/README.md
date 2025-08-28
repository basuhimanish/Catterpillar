# Machine Learning Components

This folder contains the machine learning components for the Smart Rental system.

## Files

- `train_demand.py` - Script to train the demand prediction model
- `ml_api.py` - Standalone FastAPI service for ML endpoints
- `integrate_ml.py` - Integration script to add ML endpoints to main FastAPI app
- `demand_model.pkl` - Trained model file (generated after training)

## Setup

1. **Install ML dependencies:**
   ```bash
   pip install -r ../requirements.txt
   ```

2. **Train the model:**
   ```bash
   python train_demand.py
   ```
   This will:
   - Load rental data from your PostgreSQL database
   - Train a Gradient Boosting model for demand prediction
   - Save the model as `demand_model.pkl`

3. **Use the ML API:**

   **Option A: Standalone ML API (port 8001)**
   ```bash
   python ml_api.py
   ```
   Access at: http://localhost:8001

   **Option B: Integrate with main API**
   Add to your `main.py`:
   ```python
   from ml.integrate_ml import get_ml_router
   
   # Add ML router to your app
   app.include_router(get_ml_router())
   ```

## API Endpoints

### Demand Forecasting
- `GET /ml/forecast/{customer_id}?months_ahead=3`
  - Predicts rental demand for a customer
  - Returns forecasts per equipment type for next N months

### Usage Alerts
- `GET /ml/usage-alerts?min_operating_days=3`
  - Identifies overused/underused equipment
  - Overused: utilization > 85%
  - Underused: utilization < 40%

### Health & Info
- `GET /ml/health` - Health check
- `GET /ml/model-info` - Model information

## Model Details

The demand prediction model uses:
- **Algorithm**: Gradient Boosting Regressor
- **Features**: 
  - Lag features (1, 2, 3 months)
  - Moving average (3-month)
  - Month number
  - Customer total rentals so far
- **Target**: Next month's rental count per customer/equipment type

## Example Usage

```python
# Get forecast for customer 1, next 3 months
import requests
response = requests.get("http://localhost:8000/ml/forecast/1?months_ahead=3")
forecasts = response.json()

# Get usage alerts
alerts = requests.get("http://localhost:8000/ml/usage-alerts").json()
```

## Database Requirements

The ML components require:
- `rentals` table with: rental_id, customer_id, equipment_id, check_out_date, engine_hours_per_day, idle_hours_per_day, operating_days
- `equipment` table with: equipment_id, type

Make sure your database has sufficient historical data for meaningful predictions.
