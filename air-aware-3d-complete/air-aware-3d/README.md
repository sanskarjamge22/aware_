# AIR AWARE 3D
> **"Know Your Air. Predict Pollution. Protect Every Breath."**

AIR AWARE 3D is a full-stack, AI-assisted environmental intelligence platform for India (with dedicated Maharashtra depth) combining live atmospheric & station telemetry, official Indian CPCB NAQI calculations, chronologically validated Scikit-learn pollution forecasting, interactive 3D Earth & 2D Leaflet mapping, source intelligence (*Pollution Detective*), public health awareness (*Breathe Safe*), and citizen reporting (*Your City, Your Air*).

---

## Key Capabilities

1. **Official Indian CPCB NAQI Engine**
   - Implements exact CPCB concentration breakpoints for `PM2.5`, `PM10`, `NO2`, `SO2`, `CO` (mg/m³), `O3`, and `NH3`.
   - Computes overall AQI via the official **maximum sub-index rule** (never simple averaging) and enforces the minimum 3-pollutant + particulate requirement.
   - Displays all 6 official categories: Good (0–50), Satisfactory (51–100), Moderate (101–200), Poor (201–300), Very Poor (301–400), Severe (401–500).

2. **21 Indian Cities & Maharashtra Explorer (13 Maharashtra + 8 Major Cities)**
   - **Maharashtra**: Mumbai, Pune, Nashik, Nagpur, Kolhapur, Chhatrapati Sambhajinagar, Thane, Navi Mumbai, Solapur, Amravati, Lonavala, Shirur, Shikrapur.
   - **Other Indian Metros**: Bengaluru, Delhi, Hyderabad, Chennai, Kolkata, Ahmedabad, Lucknow, Jaipur.
   - Towns without dedicated CAAQMS hardware (Lonavala, Shirur, Shikrapur) honestly display coordinate-level Open-Meteo atmospheric observations alongside Haversine distance to the nearest CPCB/MPCB station.

3. **Interactive 3D Earth, Animated AERO Guardian & 2D Leaflet Map**
   - **Three.js / React Three Fiber** 3D Earth centered on India and Maharashtra with selectable color-coded city markers, atmospheric particles, aerosol grid toggle, and accessible low-power fallback.
   - **AERO 3D** interactive environmental guardian & detective mascot.
   - **Leaflet 2D Map** with 7 toggleable layers (AQI, PM2.5, PM10, 24h Forecast, Monitoring Stations, Weather & Wind, Alerts & Citizen Reports).

4. **Python FastAPI + Scikit-learn Prediction Engine (6h–72h)**
   - Evaluates `RandomForestRegressor`, `GradientBoostingRegressor`, and `Ridge` on a strict chronological 75%/25% held-out time-series split (preventing future data leakage).
   - Reports real held-out `MAE`, `RMSE`, `R²`, and residual uncertainty intervals. Falls back honestly to atmospheric model forecast if `< 48h` history is available.

5. **Pollution Detective – Source Intelligence**
   - Analyzes `PM2.5/PM10` ratios, `NO2/CO` traffic markers, `SO2` industrial/power signatures, photochemical `O3`, and wind-speed trapping conditions.
   - Distinguishes measured pollutants, possible contributors, model estimates, and verified source apportionment — never inventing fake percentage attributions.

6. **AERO AI Assistant, Breathe Safe Health Center & Citizen Reporting**
   - Grounded chatbot citing selected city, timestamp, and provider without medical diagnosis or invented readings.
   - Original SVG respiratory & particle-size educational diagrams.
   - Authenticated citizen reporting with server-side validation, HTML sanitization, rate limiting, and magic-byte image verification.

---

## Local Quick Start

### 1. Environment Variables
```bash
cp .env.example .env
```

### 2. Python ML Service (`http://localhost:8000`)
```bash
cd ml-service
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Node.js Backend (`http://localhost:4000`)
```bash
cd backend
npm install
npm run dev
```

### 4. React Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

---

## Running Tests

- **Backend Unit, Integration & Security Tests**: `npm --prefix backend test`
- **Frontend Unit & Axe Accessibility Tests**: `npm --prefix frontend test`
- **Python ML Pipeline & FastAPI Tests**: `python -m pytest ml-service/tests -v`
- **End-to-End & WCAG Playwright Suite**: `npx playwright test`

See [TEST_REPORT.md](./TEST_REPORT.md) and [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed results and production deployment instructions.
