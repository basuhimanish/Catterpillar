# CAT Smart Rental Tracking System

Backend: FastAPI (PostgreSQL via SQLAlchemy)
Frontend: Streamlit dashboard

## Setup
1. Create and configure a PostgreSQL database.
2. Set environment variables (or a `.env` file):
   - DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/catrentals

## Install
```bash
python -m venv .venv
. .venv/Scripts/activate  # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Run API
```bash
uvicorn main:app --reload
```

## Run Streamlit
```bash
streamlit run streamlit_app.py
```

The Streamlit app expects the API at http://localhost:8000.

