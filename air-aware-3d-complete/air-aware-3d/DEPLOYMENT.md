# AIR AWARE 3D — Deployment Guide

## Architecture Overview
AirAware 3D uses a decoupled three-service production architecture:
1. **Frontend (`frontend/`)**: React + TypeScript + Vite + Three.js + Leaflet + Recharts → Deploy to **Vercel**.
2. **Backend (`backend/`)**: Node.js + Express + TypeScript REST API, security middleware, CPCB engine, AERO AI proxy → Deploy to **Render** or **Railway**.
3. **ML Forecasting Microservice (`ml-service/`)**: Python 3.11 + FastAPI + Scikit-learn → Deploy to **Render** or **Railway**.
4. **Database (`supabase/migrations/`)**: **Supabase PostgreSQL** with 12 relational tables and Row-Level Security (RLS).

---

## 1. Supabase Database Setup
1. Create a new Supabase project.
2. Run the SQL migrations in `supabase/migrations/` in exact numeric order using the Supabase SQL Editor or CLI:
   - `001_schema.sql` (12 tables, PKs, FKs, constraints, indexes)
   - `002_rls.sql` (Row-Level Security policies)
   - `003_seed_cities.sql` (21 supported Indian cities & Maharashtra towns)
3. Copy `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` into your backend environment variables.

---

## 2. Python ML Microservice (Render / Railway)
- **Root Directory**: `ml-service`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Endpoint**: `GET /health`

---

## 3. Node.js Backend API (Render / Railway)
- **Root Directory**: `backend`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Health Endpoint**: `GET /api/health`
- **Required Production Env Vars**:
  - `NODE_ENV=production`
  - `JWT_SECRET=<strong 64+ char random secret>`
  - `ALLOWED_ORIGINS=https://your-vercel-app.vercel.app`
  - `ML_SERVICE_URL=https://your-ml-service.onrender.com`
  - `SUPABASE_URL=...`
  - `SUPABASE_SERVICE_ROLE_KEY=...`
- **Optional Env Vars**:
  - `DATA_GOV_IN_API_KEY` (for official CPCB data.gov.in live station feed)
  - `GEMINI_API_KEY` or `OPENAI_API_KEY` (for LLM-powered AERO AI replies; deterministic grounded fallback runs automatically if omitted)

---

## 4. React Frontend (Vercel)
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Output Directory**: `dist`
- **Env Vars**:
  - `VITE_API_BASE_URL=https://your-backend-service.onrender.com/api`

---

## 5. Post-Deploy Verification
1. Open `https://your-backend/api/health` and confirm `status: "ok"`, `databaseMode: "supabase_postgres"`, and `mlServiceStatus: "healthy"`.
2. Open your Vercel frontend URL, search **Pune**, and verify live CPCB AQI, timestamp, station distance, 3D globe, 2D map, ML forecast, and Pollution Detective.
