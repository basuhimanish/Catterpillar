#!/usr/bin/env python3
"""
Simple script to run the ML API separately.
This allows you to use ML features without integrating them into the main backend.
"""

import uvicorn
from ml.simple_ml_api import app

if __name__ == "__main__":
    print("Starting ML API on http://localhost:8001")
    print("Available endpoints:")
    print("  - GET /api/v1/health")
    print("  - GET /api/v1/model-info")
    print("  - GET /api/v1/forecast/{customer_id}")
    print("  - GET /api/v1/usage-alerts")
    print("\nAccess the API docs at: http://localhost:8001/docs")
    
    uvicorn.run("ml.simple_ml_api:app", host="127.0.0.1", port=8001, reload=True)
