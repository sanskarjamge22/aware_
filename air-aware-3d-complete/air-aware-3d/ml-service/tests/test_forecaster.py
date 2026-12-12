from datetime import datetime, timedelta
from fastapi.testclient import TestClient

from app.cpcb import calculate_sub_index, classify_cpcb_aqi, compute_cpcb_aqi
from app.forecaster import run_forecast_pipeline
from app.main import app


def _make_series(hours: int, start: datetime, base_aqi: float = 110.0, is_forecast: bool = False):
    rows = []
    for i in range(hours):
        t = start + timedelta(hours=i)
        aqi = max(20, min(420, round(base_aqi + 18 * ((i % 24) - 12) / 12.0)))
        rows.append(
            {
                "time": t.strftime("%Y-%m-%dT%H:%M"),
                "aqi": aqi,
                "pm25": round(aqi * 0.55, 1),
                "pm10": round(aqi * 1.05, 1),
                "no2": 32.0 + (i % 6),
                "so2": 14.0,
                "coMgM3": 0.9,
                "o3": 45.0,
                "temperatureC": 26.0 + (i % 8) * 0.5,
                "humidityPct": 58.0,
                "windSpeedKmh": 9.5,
                "windDirectionDeg": 220.0,
                "pressureHpa": 1012.0,
                "precipitationMm": 0.0,
                "isForecast": is_forecast,
            }
        )
    return rows


def test_cpcb_sub_index_and_max_rule():
    # PM2.5 = 60 ug/m3 -> exactly 100 (Satisfactory)
    assert calculate_sub_index("PM2.5", 60.0) == 100
    # Overall AQI must be MAX(sub-indices), never average
    aqi, cat = compute_cpcb_aqi({"PM2.5": 90.0, "PM10": 50.0, "NO2": 40.0})
    assert aqi == 200
    assert cat == "Moderate"
    assert classify_cpcb_aqi(305) == "Very Poor"


def test_ml_pipeline_trains_and_validates_chronologically():
    now = datetime(2026, 12, 1, 0, 0)
    history = _make_series(168, now, base_aqi=135.0, is_forecast=False)
    forecast = _make_series(72, now + timedelta(hours=168), base_aqi=130.0, is_forecast=True)

    result = run_forecast_pipeline("pune", "Pune", history, forecast)
    assert result["forecastMethod"] == "ml_trained"
    summary = result["modelSummary"]
    assert summary["validationMetrics"] is not None
    assert "mae" in summary["validationMetrics"]
    assert "rmse" in summary["validationMetrics"]
    assert "r2" in summary["validationMetrics"]
    assert len(result["horizonForecasts"]) == 5
    for h in result["horizonForecasts"]:
        assert h["uncertaintyLow"] <= h["predictedAqi"] <= h["uncertaintyHigh"]


def test_ml_pipeline_honest_fallback_when_insufficient_history():
    now = datetime(2026, 12, 1, 0, 0)
    short_history = _make_series(20, now, base_aqi=100.0)
    forecast = _make_series(72, now + timedelta(hours=20), base_aqi=105.0, is_forecast=True)

    result = run_forecast_pipeline("lonavala", "Lonavala", short_history, forecast)
    assert result["forecastMethod"] == "atmospheric_model"
    assert result["modelSummary"]["validationMetrics"] is None


def test_fastapi_endpoints():
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    now = datetime(2026, 12, 1, 0, 0)
    pred_res = client.post(
        "/predict",
        json={
            "city_id": "pune",
            "city_name": "Pune",
            "history": _make_series(120, now),
            "atmospheric_forecast": _make_series(72, now + timedelta(hours=120), is_forecast=True),
        },
    )
    assert pred_res.status_code == 200
    body = pred_res.json()
    assert body["cityId"] == "pune"
    assert len(body["hourlySeries"]) == 72
