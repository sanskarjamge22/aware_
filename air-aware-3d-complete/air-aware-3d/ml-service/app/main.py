from typing import Any, Dict, List
from fastapi import FastAPI
from pydantic import BaseModel, Field
from .forecaster import run_forecast_pipeline

app = FastAPI(title="AirAware 3D ML Forecasting Service", version="1.0.0")


class PredictRequest(BaseModel):
    city_id: str = Field(..., min_length=1)
    city_name: str = Field(..., min_length=1)
    history: List[Dict[str, Any]]
    atmospheric_forecast: List[Dict[str, Any]]


@app.get("/health")
def health():
    return {"status": "ok", "service": "air-aware-3d-ml", "engine": "scikit-learn"}


@app.post("/predict")
def predict(req: PredictRequest):
    return run_forecast_pipeline(
        city_id=req.city_id,
        city_name=req.city_name,
        history=req.history,
        atmospheric_forecast=req.atmospheric_forecast,
    )
