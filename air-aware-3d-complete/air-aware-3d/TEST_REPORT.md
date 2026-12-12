# AIR AWARE 3D — Test & Verification Report

Generated from actual test executions on **2026-12-12** across the Node.js/Express backend, Python FastAPI + Scikit-learn ML microservice, and React/Vite/Three.js/Leaflet frontend.

---

## Summary Matrix

| Suite | Tooling | Scope | Result |
| --- | --- | --- | --- |
| Backend Unit, API, Security & RBAC | Vitest + Supertest (`api.test.ts`, `roles_and_routes.test.ts`) | CPCB NAQI math, 21-city registry, auth, Guest/Citizen/Moderator/Admin RBAC, XSS, magic-byte file upload, upstream stale/unavailable & ML fallbacks, AERO AI | **14 / 14 Passed** |
| Frontend Unit, Component & 15-Page Suite | Vitest + Testing Library + axe-core (`cpcb.test.tsx`, `pages.test.tsx`) | CPCB categories, compass helpers, daily advice, `AqiGauge` ARIA/contrast, `ErrorBoundary`, `AeroCharacter3D`, `CitySearchBar`, all 15 application pages | **7 / 7 Passed** |
| Python ML & FastAPI Service | Pytest + FastAPI TestClient (`test_forecaster.py`) | CPCB breakpoints, chronological 75/25 split, MAE/RMSE/R², `<48h` fallback | **4 / 4 Passed** |
| End-to-End, Role Lifecycle & WCAG 2.2 AA Browser Audit | Playwright (Chrome) + `@axe-core/playwright` (`app.spec.ts`, `roles-and-lifecycle.spec.ts`) | All 15 user journeys, mobile drawer, Guest -> Citizen (15 pages + CSV + report + logout) -> Moderator (moderate + logout) -> Admin (role management + reject + logout) | **4 / 4 Passed (31.2s)** |
| Production Builds | `tsc` (Backend) + `tsc -b && vite build` (Frontend) | Strict TypeScript compilation & code-split production bundle | **Passed (0 errors)** |

---

## Detailed Test Cases

### A. Backend Unit, Integration, RBAC & Security Tests (`backend/tests/`)
| Test Name | Type | Expected Result | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- |
| `computes exact sub-indices at CPCB breakpoints` | Unit | Exact breakpoint mapping (`30->50`, `60->100`, `90->200`, `120->300`) and `null` for negative input | Matched all expected CPCB values | **PASS** |
| `uses MAX sub-index rule instead of averaging` | Unit | `PM2.5=90 (200)`, `PM10=50 (50)`, `NO2=40 (50)` yields `200` (`Moderate`), prominent `PM2.5` | Returned `200`, `Moderate`, `PM2.5` | **PASS** |
| `flags partial estimates when fewer than 3 pollutants or no PM` | Unit | `isOfficialCpcbValid === false` when PM missing or `< 3` pollutants | Returned `false` in both cases | **PASS** |
| `classifies all 6 Indian CPCB AQI categories accurately` | Unit | Good, Satisfactory, Moderate, Poor, Very Poor, Severe mapped across `0–500` | All 6 classified accurately | **PASS** |
| `computes Haversine station distance accurately` | Unit | Pune–Mumbai distance between 110–140 km | Computed within expected range | **PASS** |
| `includes all 13 Maharashtra locations and 8 other Indian cities` | Unit | 21 total cities, 13 Maharashtra, Lonavala/Shirur/Shikrapur `hasDirectStation=false` | Verified 21 total, 13 MH, 3 towns flagged | **PASS** |
| `returns healthy status from /api/health` | Integration | HTTP `200`, `cityCount: 21`, `x-content-type-options: nosniff` | Returned `200` with Helmet security headers | **PASS** |
| `filters cities by query and maharashtra flag` | Integration | `?q=pune` returns Pune; `?maharashtra=true` returns 13 cities | Verified exact counts | **PASS** |
| `rejects invalid coordinates and unknown cities safely` | API Edge | `lat=999` returns `400`; unknown city returns `404` | Returned `400` and `404` | **PASS** |
| `enforces authentication on protected routes and rejects invalid uploads` | Security | `401` unauthenticated, XSS stripped, `MZ` forged PNG rejected (`400`), valid PNG accepted (`201` `unverified`), citizen moderation blocked (`403`) | All security assertions passed | **PASS** |
| `produces evidence-backed Pollution Detective insights without invented percentages` | Unit | Contributors populated, disclaimer present, no fabricated `% traffic` strings | Verified evidence-only output | **PASS** |
| `enforces full auth lifecycle: login failure, profile fetch, preference updates, and role restrictions` | RBAC | Bad login `401`, preferences validated (`400`/`200`), `/api/admin/users` blocks Guest (`401`), Citizen (`403`), Moderator (`403`), allows Admin (`200`), blocks self-demotion (`400`) | All role assertions passed | **PASS** |
| `enforces Citizen vs Moderator vs Admin report submission and moderation lifecycle` | RBAC | Citizen submits `unverified` + XSS stripped; Citizen moderate `403`; Moderator `under_review` & `acknowledged`; Admin `rejected` hides from public feed | Full moderation lifecycle verified | **PASS** |
| `handles upstream live response, stale fallback, unavailable honesty, prediction fallback, and AERO AI modes` | Resilience | Mocked Open-Meteo success, ML-offline `atmospheric_model` fallback, all 7 AERO AI question modes, and honest `unavailable` (`aqi: null`) on upstream timeout | All resilience checks passed | **PASS** |

### B. Python ML & FastAPI Tests (`ml-service/tests/test_forecaster.py`)
| Test Name | Type | Expected Result | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- |
| `test_cpcb_sub_index_and_max_rule` | Unit | Python CPCB sub-index and max-rule match TypeScript implementation | Passed | **PASS** |
| `test_ml_pipeline_trains_and_validates_chronologically` | ML Validation | Chronological 75/25 split computes MAE/RMSE/R², 5 horizon forecasts with `uncertaintyLow <= predictedAqi <= uncertaintyHigh` | Passed | **PASS** |
| `test_ml_pipeline_honest_fallback_when_insufficient_history` | Fallback | `< 48h` history switches to `atmospheric_model` with `validationMetrics: null` | Passed | **PASS** |
| `test_fastapi_endpoints` | Integration | `/health` returns `ok`; `/predict` returns 72 hourly points | Passed | **PASS** |

### C. Frontend Unit, Component & 15-Page Render Tests (`frontend/src/test/`)
| Test Name | Type | Expected Result | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- |
| `classifies all 6 Indian AQI categories correctly` | Unit | All 6 CPCB categories match | Passed | **PASS** |
| `returns color-independent labels and compass directions` | Unit | Text badges (`POOR`, `201–300`) and compass (`E`, `S`) returned | Passed | **PASS** |
| `generates contextual advice without claiming zero risk` | Unit | High-AQI advice explicitly states no mask eliminates all risk | Passed | **PASS** |
| `renders numeric AQI, text category badge, and prominent driver without axe violations` | Component + A11y | Renders `164`, `MODERATE`, `Driver: PM2.5`, 0 axe violations | Passed | **PASS** |
| `renders ErrorBoundary recovery UI when a child throws` | Component | Displays fallback alert with error message | Passed | **PASS** |
| `renders AeroCharacter3D and CitySearchBar cleanly` | Component | Renders detective mode & combobox cleanly | Passed | **PASS** |
| `renders all 15 application pages without errors` | Integration | All 15 routes render their primary `<h1>` cleanly under mocked telemetry | Passed | **PASS** |

### D. Live End-to-End, Role Lifecycle & Accessibility Suite (`e2e/`)
| Test | Type | Expected Result | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- |
| `1-12 & 15: Core navigation, city search, dashboard, map 2D/3D, analytics, prediction, detective, health, AERO AI` | E2E + A11y | All core pages work end-to-end with 0 critical/serious axe-core violations | Passed (`10.5s`) | **PASS** |
| `13: Register user and submit a citizen pollution report` | E2E + Auth | Citizen account registered and report submitted as `unverified` | Passed (`3.2s`) | **PASS** |
| `14: Mobile navigation drawer works cleanly` | Responsive E2E | Mobile menu (`390x844`) opens and navigates to `/dashboard` | Passed (`4.0s`) | **PASS** |
| `Complete lifecycle: Guest -> Citizen (all 15 pages + logout) -> Moderator (moderate + logout) -> Admin (role mgmt + reject + logout)` | 100% Role E2E | Verifies Guest restrictions, Citizen registration/preferences/all 15 pages/CSV download/report/logout, Moderator moderation controls & lack of Admin access, Admin role management & report rejection, and final logout | Passed (`12.0s`) | **PASS** |

---

## Bugs Found & Fixed During Testing

1. **Express v5 Parameter Typing (`backend/src/routes/api.ts`)**: Normalized `req.params.reportId` via `String(...)` for `@types/express@5` compatibility.
2. **Vite `ImportMeta.env` Types (`frontend/src/vite-env.d.ts`)**: Added Vite client reference so `tsc -b` builds cleanly.
3. **WCAG 4.1.2 Combobox ARIA (`frontend/src/components/CitySearchBar.tsx`)**: Added `role="combobox"`, `aria-haspopup="listbox"`, and conditional `aria-controls` to resolve critical `axe-core` `aria-allowed-attr` finding.
4. **Pandas 3.1 Deprecation & Pytest Path (`ml-service/app/forecaster.py`, `ml-service/pytest.ini`)**: Switched to `dt.day_of_week` and configured `pythonpath = .`.
5. **72-Hour Forecast Horizon Truncation (`backend/src/services/airQualityService.ts`)**: Discovered via `roles-and-lifecycle.spec.ts` that Open-Meteo `forecast_days=3` starts at `00:00` local time, leaving `< 72` remaining hours later in the afternoon (causing `+72 Hours` to be omitted). Updated `forecast_days=4` so all `+6h`, `+12h`, `+24h`, `+48h`, and `+72h` horizons are always populated.
