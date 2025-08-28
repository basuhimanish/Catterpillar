from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db import Base, engine
from routes import equipment as equipment_routes
from routes import customers as customer_routes
from routes import sites as site_routes
from routes import rentals as rental_routes
from routes import usage as usage_routes
from routes import ml_routes

app = FastAPI(title="CAT Smart Rental Tracking API")

# Allow frontend applications
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8501",  # Streamlit
        "http://127.0.0.1:8501",  # Streamlit
        "http://localhost:3000",  # Next.js
        "http://127.0.0.1:3000",  # Next.js
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


app.include_router(equipment_routes.router)
app.include_router(customer_routes.router)
app.include_router(site_routes.router)
app.include_router(rental_routes.router)
app.include_router(usage_routes.router)
app.include_router(ml_routes.router)


@app.get("/")
def root():
    return {"message": "CAT Smart Rental Tracking API"}

