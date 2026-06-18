# OdometerGuard — Automotive Odometer Fraud Detection

A full-stack web application for detecting and analysing automotive odometer fraud. The system ingests multi-source odometer records, normalises units, and surfaces tampering indicators such as rollbacks, implausible mileage jumps, and sequence anomalies across an entire vehicle fleet.

---

## Table of Contents

1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Architecture](#architecture)
4. [Project Structure](#project-structure)
5. [Quick Start](#quick-start)
6. [Features](#features)
7. [API Reference](#api-reference)
8. [Data Formats](#data-formats)
9. [Fraud Detection Logic](#fraud-detection-logic)
10. [Unit Conversion System](#unit-conversion-system)
11. [Running Tests](#running-tests)
12. [Reset Sample Data](#reset-sample-data)
13. [Known Limitations](#known-limitations)

---

## Overview

OdometerGuard monitors vehicle service histories to surface odometer tampering indicators. It accepts records in both kilometres and miles, stores them exactly as received, and converts all display values on the fly to whichever unit the user selects via the top-bar toggle.

Key capabilities:

- Fleet-wide fraud risk dashboard with live statistics
- Per-vehicle odometer progression charts, record table, and timeline
- Automatic fraud analysis triggered on every vehicle detail request
- CSV bulk upload of historical odometer records
- Manual single-record entry form
- Global KM / MI display toggle with localStorage persistence
- Interactive analytics (alert trends, mileage distribution, risk scatter)

---

## Technology Stack

| Layer    | Technology                                                                  |
| -------- | --------------------------------------------------------------------------- |
| Frontend | React 19 · Vite 6 · Tailwind CSS 3 · Framer Motion · Recharts · React Query 5 |
| Backend  | Python 3.10+ · FastAPI 0.115 · Pydantic 2 · Uvicorn                        |
| Storage  | JSON flat-files (no external database required)                             |
| Testing  | Vitest + Testing Library (frontend) · pytest + pytest-asyncio (backend)     |

---

## Architecture

```
Browser
  └── React SPA (Vite dev server :5173)
        └── axios → FastAPI (:8000)
                  ├── /api/vehicles     — CRUD + fraud analysis
                  ├── /api/records      — Odometer record management
                  ├── /api/alerts       — Aggregated fraud alerts
                  ├── /api/statistics   — Dashboard aggregates
                  └── /api/upload       — CSV bulk import
```

### Backend Layers

```
FastAPI Routes (api/)
    ↓
Pydantic Models (models/)
    ↓
Repositories — JSON I/O (repositories/)
    ↓
Fraud Detection Service (services/fraud_detection.py)
```

The fraud detection service is stateless and pure — it accepts a list of `OdometerRecord` objects and returns a dict containing `alerts`, `risk_score`, and `analysis_notes`. Analysis is re-run on every GET request for a vehicle detail or vehicle list; there is no cached fraud state in the data files.

### Frontend Layers

```
Pages (pages/)
  └── Hooks — React Query (hooks/)
        └── API client — axios (services/api.js)

Shared state:
  DisplayUnitContext (context/)   ← global KM/MI toggle
  utils/units.js                  ← conversion helpers
```

---

## Project Structure

```
Capstone-Project/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── alerts.py       # GET /api/alerts
│   │   │   ├── records.py      # GET+POST /api/records
│   │   │   ├── statistics.py   # GET /api/statistics
│   │   │   ├── upload.py       # POST /api/upload (CSV)
│   │   │   └── vehicles.py     # GET+POST /api/vehicles, GET /api/vehicles/{id}
│   │   ├── data/
│   │   │   ├── records.json    # Persisted odometer records (auto-generated)
│   │   │   ├── seed_data.py    # 50-vehicle + 500-record seed generator
│   │   │   └── vehicles.json   # Persisted vehicles (auto-generated)
│   │   ├── models/
│   │   │   ├── alert.py        # Alert, AlertType, AlertSeverity
│   │   │   ├── record.py       # OdometerRecord, OdometerRecordCreate
│   │   │   └── vehicle.py      # Vehicle, VehicleCreate, VehicleSummary, VehicleDetail
│   │   ├── repositories/
│   │   │   ├── record_repository.py   # JSON-backed record store
│   │   │   └── vehicle_repository.py  # JSON-backed vehicle store
│   │   ├── services/
│   │   │   └── fraud_detection.py     # Core fraud analysis engine
│   │   ├── dependencies.py     # FastAPI dependency injection factories
│   │   └── main.py             # App factory + CORS + lifespan
│   ├── tests/
│   │   ├── test_api.py         # Async integration tests (httpx + ASGITransport)
│   │   └── test_fraud_detection.py    # Unit tests for fraud detection service
│   ├── pytest.ini
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AlertCard.jsx       # Single fraud alert card
│   │   │   ├── FraudIndicator.jsx  # Risk score gauge
│   │   │   ├── Layout.jsx          # App shell + KM/MI toggle
│   │   │   ├── LoadingSkeleton.jsx # Skeleton placeholders
│   │   │   ├── OdometerChart.jsx   # Area + trend line charts (unit-aware)
│   │   │   ├── Sidebar.jsx         # Navigation sidebar
│   │   │   ├── StatCard.jsx        # Animated KPI card
│   │   │   └── VehicleTable.jsx    # Sortable fleet table (unit-aware)
│   │   ├── context/
│   │   │   └── DisplayUnitContext.jsx  # Global KM/MI display state
│   │   ├── hooks/
│   │   │   ├── useAlerts.js
│   │   │   ├── useStatistics.js
│   │   │   ├── useSystemStatus.js
│   │   │   └── useVehicles.js
│   │   ├── pages/
│   │   │   ├── AddVehicle.jsx      # Register new vehicle form
│   │   │   ├── Analytics.jsx       # Fleet-wide charts and metrics
│   │   │   ├── Dashboard.jsx       # Main overview / KPI hub
│   │   │   ├── Investigation.jsx   # Cross-vehicle alert search
│   │   │   ├── Upload.jsx          # CSV upload + manual entry
│   │   │   └── VehicleDetails.jsx  # Per-vehicle history + analysis
│   │   ├── services/
│   │   │   └── api.js              # Axios API client
│   │   ├── tests/
│   │   │   ├── Dashboard.test.jsx
│   │   │   ├── api.test.js
│   │   │   ├── components.test.jsx
│   │   │   └── setup.js
│   │   ├── utils/
│   │   │   └── units.js            # Unit conversion and formatting helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── sample_upload.csv       # Example CSV for the upload page
└── README.md
```

---

## Quick Start

### Prerequisites

- **Node.js** ≥ 18
- **Python** ≥ 3.10
- `pip` and `npm` on PATH

---

### 1 — Backend

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv

# macOS / Linux
source .venv/bin/activate
# Windows
.venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the development server (auto-reloads on file changes)
uvicorn app.main:app --reload
```

The API runs at **http://localhost:8000**

| URL | Description |
| --- | --- |
| http://localhost:8000/api/docs | Interactive Swagger UI |
| http://localhost:8000/api/redoc | ReDoc documentation |
| http://localhost:8000/api/health | Health check endpoint |

Sample data (50 vehicles · 500+ odometer records) is generated automatically on first startup into `backend/app/data/`.

---

### 2 — Frontend

```bash
cd frontend

npm install
npm run dev
```

The UI runs at **http://localhost:5173**

> The frontend proxies API requests to `http://localhost:8000` via the Vite dev server. Both services must be running simultaneously.

---

## Features

### Dashboard
- Fleet KPI cards: total vehicles, records, suspicious vehicles, fraud alerts, average mileage
- Fraud alert trend chart (monthly)
- Risk distribution pie chart
- Mileage distribution bar chart
- Top-5 highest-risk vehicles
- Recent fraud alerts feed

### Vehicle Fleet
- Sortable table of all registered vehicles with risk scores and latest readings
- Click any row to open the per-vehicle detail view

### Vehicle Detail
- Odometer progression area chart
- Record history in three views: table, timeline, chart
- Fraud risk assessment gauge
- Vehicle metadata panel (VIN, make, model, year, color, country, owner type, total distance)
- All detected fraud alerts for the vehicle

### Upload
- **CSV upload** — drag-and-drop or file picker; validates columns and vehicle IDs before import
- **Manual entry form** — add individual records with vehicle selector, date, reading, unit, and source
- Pending records queue with preview before submit
- Downloadable sample CSV

### Add Vehicle
- Registration form with VIN, make, model, year, country of origin, color, owner type, and primary unit

### Investigation
- Cross-fleet alert search and filtering by alert type, severity, and vehicle

### Analytics
- Monthly fraud alert trend
- Vehicles-by-risk-score distribution
- Alert type breakdown (pie chart)
- Average mileage by manufacturer
- Fleet mileage distribution
- Risk score vs record count scatter plot

### KM / MI Display Toggle
A small switch in the top bar lets you view all mileage values in kilometres or miles. The preference is saved to `localStorage` and applied app-wide without requiring a page reload. Records are stored in their original unit; conversion happens entirely on the frontend at render time.

---

## API Reference

### System

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Returns `{"status": "ok"}` |

### Vehicles

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/vehicles` | List all vehicles with computed risk summary. Optional query param: `?risk_level=low\|medium\|high\|critical` |
| POST | `/api/vehicles` | Register a new vehicle. Returns 409 on duplicate VIN. |
| GET | `/api/vehicles/{id}` | Full vehicle detail with records, alerts, and analysis notes |
| GET | `/api/vehicles/{id}/alerts` | Fraud alerts for a specific vehicle |

### Records

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/records` | All records. Optional query param: `?vehicle_id=V001` |
| POST | `/api/records` | Add a single odometer record |

### Alerts

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/alerts` | All fraud alerts across the fleet |

### Statistics

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/statistics` | Aggregate dashboard statistics |

### Upload

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/upload` | Upload a CSV file of odometer records |

---

## Data Formats

### Vehicle

```json
{
  "id": "V001",
  "vin": "1HGCM82633A004352",
  "make": "Toyota",
  "model": "Camry",
  "year": 2019,
  "country_of_origin": "Japan",
  "primary_unit": "km",
  "color": "Midnight Blue",
  "owner_type": "private"
}
```

`primary_unit` — the unit the vehicle's odometer reads in; accepted values: `km`, `mi`.  
`owner_type` — one of `private`, `fleet`, `dealership`.

### Odometer Record

```json
{
  "id": "rec-uuid-v4",
  "vehicle_id": "V001",
  "date": "2024-06-15",
  "reading": 75000,
  "unit": "km",
  "source": "service",
  "notes": "Routine oil change"
}
```

`unit` — accepted values: `km`, `mi`, `miles` (case-insensitive).  
`source` — one of `service`, `inspection`, `insurance`, `resale`, `fleet`.

### Fraud Alert

```json
{
  "id": "alert-uuid-v4",
  "vehicle_id": "V001",
  "alert_type": "rollback",
  "severity": "critical",
  "description": "Odometer decreased from 85,000 km to 60,000 km between 2023-03-01 and 2023-06-01",
  "record_id": "rec-uuid-v4",
  "detected_at": "2023-06-01",
  "reading_before": 85000.0,
  "reading_after": 60000.0,
  "daily_rate_km": null
}
```

`alert_type` — one of `rollback`, `mileage_jump`, `unit_inconsistency`, `sequence_anomaly`.  
`severity` — one of `critical`, `high`, `medium`, `low`.

### Statistics Response

```json
{
  "total_vehicles": 50,
  "total_records": 543,
  "suspicious_vehicles": 12,
  "fraud_alerts": 28,
  "average_mileage": 87432.0,
  "risk_distribution": { "low": 22, "medium": 10, "high": 8, "critical": 4 },
  "alerts_trend": [{ "month": "2024-01", "count": 2 }],
  "mileage_distribution": {
    "0-50k": 8, "50k-100k": 22, "100k-150k": 12, "150k-200k": 5, "200k+": 3
  }
}
```

### CSV Upload Format

```
vehicle_id,date,reading,unit,source,notes
V001,2025-01-01,50000,km,service,
V001,2025-06-01,55000,mi,inspection,Summer check
```

| Column | Required | Description |
| --- | --- | --- |
| `vehicle_id` | Yes | Must match an existing vehicle ID |
| `date` | Yes | ISO format `YYYY-MM-DD` |
| `reading` | Yes | Positive numeric odometer value |
| `unit` | Yes | `km` or `mi` / `miles` (case-insensitive) |
| `source` | Yes | `service`, `inspection`, `insurance`, `resale`, or `fleet` |
| `notes` | No | Free-text note |

Column names are case-insensitive. Rows that fail validation are skipped and reported in the response.

---

## Fraud Detection Logic

The fraud detection service is located in `backend/app/services/fraud_detection.py`. It is called on every vehicle detail or vehicle list request and receives the complete record history for one vehicle.

### Process

1. **Sort** — Records are sorted into chronological order by date before any comparisons are made.
2. **Normalise** — Each reading is converted to kilometres via `_normalize_to_km(reading, unit)`. The unit lookup is case-insensitive and handles `km`, `mi`, and `miles`.
3. **Pair-wise checks** — Consecutive pairs in chronological order are evaluated:
   - **Rollback** — if the odometer decreases by more than the calibration tolerance (50 km), a `CRITICAL` rollback alert is raised.
   - **Mileage Jump** — if the daily average rate exceeds 700 km/day, a `HIGH` or `CRITICAL` jump alert is raised.
4. **Risk score** — Each alert type contributes a weighted score (rollback 40, jump 30, unit inconsistency 20, sequence anomaly 10). A length-of-history dampener slightly reduces the score for vehicles with more records.
5. **Risk level** — Mapped from score: `< 15` → `low`, `< 40` → `medium`, `< 70` → `high`, `≥ 70` → `critical`.

### Configuration Constants

| Constant | Value | Purpose |
| --- | --- | --- |
| `SUSPICIOUS_DAILY_KM_THRESHOLD` | 700.0 km | Flags jumps above this daily rate |
| `CALIBRATION_TOLERANCE_KM` | 50.0 km | Decrease below this is ignored as instrument variance |
| `KM_PER_MILE` | 1.60934 | Imperial conversion factor |

### Alert Types

| Type | Description |
| --- | --- |
| `rollback` | Odometer reading drops by more than the calibration tolerance |
| `mileage_jump` | Daily travel rate exceeds the suspicious threshold |
| `unit_inconsistency` | Anomaly detected in metric/imperial conversion context |
| `sequence_anomaly` | Structural irregularity in the record sequence |

---

## Unit Conversion System

### Backend

The backend stores records exactly as submitted (unit field preserved). All fraud analysis converts readings to kilometres internally using `_normalize_to_km(reading, unit)` in `fraud_detection.py`. The function normalises the unit string (trim + lowercase) before lookup, supporting `km`, `mi`, and `miles`.

### Frontend

All API responses are consumed as-is. Conversion to the user's chosen display unit happens at render time using helpers in `frontend/src/utils/units.js`:

| Helper | Purpose |
| --- | --- |
| `normalizeUnit(unit)` | Returns canonical `"km"` or `"mi"` from any alias |
| `convertDistance(value, fromUnit, toUnit)` | Converts a reading between units |
| `formatDistance(value, options)` | Converts and formats with locale separators |
| `convertMileageBucketLabel(label, toUnit)` | Rewrites bucket labels (e.g. `50k-100k`) for the selected unit |

The selected unit is managed by `DisplayUnitContext` (`frontend/src/context/DisplayUnitContext.jsx`) and persisted to `localStorage` under the key `odometerguard.displayUnit`. The top-bar KM / MI toggle in `Layout.jsx` updates this context app-wide.

Components that display mileage values consume `useDisplayUnit()` to get the current unit and convert accordingly:

- `VehicleTable` — latest reading column
- `OdometerChart` — Y-axis ticks and tooltip values
- `AlertCard` — rollback before/after readings and daily rate
- `VehicleDetails` — record table, timeline, and info panel
- `Dashboard` — average mileage KPI and mileage distribution chart labels
- `Analytics` — average mileage by make and fleet distribution charts

---

## Running Tests

### Backend

```bash
cd backend
source .venv/bin/activate   # or .venv\Scripts\activate on Windows

# All tests
pytest -v

# Fraud detection unit tests only
pytest tests/test_fraud_detection.py -v

# API integration tests only
pytest tests/test_api.py -v
```

### Frontend

```bash
cd frontend

# Run all tests once
npm test

# Run in watch mode
npm run test:watch
```

---

## Reset Sample Data

To regenerate the seed data from scratch:

```bash
# macOS / Linux
rm backend/app/data/vehicles.json backend/app/data/records.json

# Windows
del backend\app\data\vehicles.json
del backend\app\data\records.json
```

Restart `uvicorn` — fresh data (50 vehicles · 500+ records) is generated automatically.

---

## Known Limitations

- **No authentication** — the API has no auth layer; it is intended for local development use only.
- **In-memory repositories** — vehicle and record data is loaded into memory on first access and written back to JSON files on every mutation. Concurrent write requests may cause race conditions.
- **Mileage distribution buckets** — the statistics endpoint computes distribution brackets in km using raw stored readings without unit normalisation. Vehicles tracked in miles will appear in lower brackets than their true km equivalent.
- **Same-day mileage jumps** — two records on the same calendar date produce a `days_elapsed` of 0, causing the daily rate calculation to return 0. Extreme same-day jumps are therefore not flagged by the mileage jump detector.
- **Rollback tolerance** — a decrease of ≤ 50 km is silently accepted as instrument calibration variance. Genuine rollbacks smaller than this threshold will not be flagged.
