"""
Integration tests for the FastAPI endpoints.
Uses httpx.AsyncClient with ASGITransport for in-process testing.
"""

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
import uuid

from app.main import app
from app.data.seed_data import generate_seed_data
from app.dependencies import _vehicle_repo, _record_repo


# ---------------------------------------------------------------------------
# Fixtures — bootstrap isolated in-memory data for each test session
# ---------------------------------------------------------------------------

@pytest.fixture(scope="session", autouse=True)
def seed_repos():
    """Populate repositories with generated seed data before running tests."""
    vehicles, records = generate_seed_data()

    v_repo = _vehicle_repo()
    r_repo = _record_repo()

    # Force a fresh in-memory state (bypass file I/O)
    from app.models.vehicle import Vehicle
    from app.models.record import OdometerRecord

    v_repo._cache = {v["id"]: Vehicle(**v) for v in vehicles}
    v_repo._loaded = True

    r_repo._cache = {}
    r_repo._vehicle_index = {}
    for r in records:
        rec = OdometerRecord(**r)
        r_repo._cache[rec.id] = rec
        r_repo._vehicle_index.setdefault(rec.vehicle_id, []).append(rec.id)
    r_repo._loaded = True


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_health(client):
    resp = await client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


# ---------------------------------------------------------------------------
# Vehicles
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_list_vehicles_returns_list(client):
    resp = await client.get("/api/vehicles")
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) >= 1


@pytest.mark.asyncio
async def test_vehicle_has_required_fields(client):
    resp = await client.get("/api/vehicles")
    vehicle = resp.json()[0]
    for field in ("id", "vin", "make", "model", "year", "risk_score", "risk_level"):
        assert field in vehicle, f"Missing field: {field}"


@pytest.mark.asyncio
async def test_get_vehicle_by_id(client):
    list_resp = await client.get("/api/vehicles")
    first_id = list_resp.json()[0]["id"]

    resp = await client.get(f"/api/vehicles/{first_id}")
    assert resp.status_code == 200
    assert resp.json()["id"] == first_id


@pytest.mark.asyncio
async def test_get_unknown_vehicle_returns_404(client):
    resp = await client.get("/api/vehicles/NONEXISTENT")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_create_vehicle_returns_201(client):
    payload = {
        "vin": "9BWZZZ377VT004251",
        "make": "Volkswagen",
        "model": "Golf",
        "year": 2021,
        "country_of_origin": "Germany",
        "primary_unit": "km",
        "color": "Silver",
        "owner_type": "private",
    }
    resp = await client.post("/api/vehicles", json=payload)
    assert resp.status_code == 201
    body = resp.json()
    assert body["id"].startswith("V")
    assert body["vin"] == payload["vin"]


@pytest.mark.asyncio
async def test_create_vehicle_duplicate_vin_returns_409(client):
    payload = {
        "vin": "WDB1111111TESTVIN",
        "make": "Mercedes-Benz",
        "model": "C200",
        "year": 2020,
        "country_of_origin": "Germany",
        "primary_unit": "km",
        "owner_type": "private",
    }
    first = await client.post("/api/vehicles", json=payload)
    assert first.status_code == 201

    second = await client.post("/api/vehicles", json=payload)
    assert second.status_code == 409


@pytest.mark.asyncio
async def test_vehicle_detail_contains_records(client):
    list_resp = await client.get("/api/vehicles")
    first_id = list_resp.json()[0]["id"]
    resp = await client.get(f"/api/vehicles/{first_id}")
    detail = resp.json()
    assert "records" in detail
    assert isinstance(detail["records"], list)


# ---------------------------------------------------------------------------
# Alerts
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_list_alerts_returns_list(client):
    resp = await client.get("/api/alerts")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


@pytest.mark.asyncio
async def test_alert_has_required_fields(client):
    resp = await client.get("/api/alerts")
    alerts = resp.json()
    if alerts:
        for field in ("id", "vehicle_id", "alert_type", "severity", "description"):
            assert field in alerts[0]


# ---------------------------------------------------------------------------
# Statistics
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_statistics_returns_expected_keys(client):
    resp = await client.get("/api/statistics")
    assert resp.status_code == 200
    data = resp.json()
    for key in (
        "total_vehicles", "total_records", "suspicious_vehicles",
        "fraud_alerts", "average_mileage",
    ):
        assert key in data, f"Missing statistics key: {key}"


@pytest.mark.asyncio
async def test_statistics_counts_are_positive(client):
    data = (await client.get("/api/statistics")).json()
    assert data["total_vehicles"] > 0
    assert data["total_records"] > 0


# ---------------------------------------------------------------------------
# Records
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_create_record_for_existing_vehicle(client):
    resp = await client.post("/api/records", json={
        "vehicle_id": "V001",
        "date": "2025-03-15",
        "reading": 999_000,
        "unit": "km",
        "source": "service",
    })
    assert resp.status_code == 201
    assert resp.json()["vehicle_id"] == "V001"


@pytest.mark.asyncio
async def test_create_record_for_missing_vehicle_returns_404(client):
    resp = await client.post("/api/records", json={
        "vehicle_id": "GHOST",
        "date": "2025-01-01",
        "reading": 10_000,
        "unit": "km",
        "source": "service",
    })
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_miles_records_do_not_false_flag_fraud(client):
    vin = f"MILES{uuid.uuid4().hex[:12].upper()}"
    vehicle_payload = {
        "vin": vin,
        "make": "Ford",
        "model": "Focus",
        "year": 2021,
        "country_of_origin": "USA",
        "primary_unit": "mi",
        "owner_type": "private",
    }
    vehicle_resp = await client.post("/api/vehicles", json=vehicle_payload)
    assert vehicle_resp.status_code == 201
    vehicle_id = vehicle_resp.json()["id"]

    for date_value, reading in [
        ("2025-01-01", 50_000),
        ("2025-03-01", 52_000),
        ("2025-06-01", 54_000),
    ]:
        rec_resp = await client.post(
            "/api/records",
            json={
                "vehicle_id": vehicle_id,
                "date": date_value,
                "reading": reading,
                "unit": "mi",
                "source": "service",
            },
        )
        assert rec_resp.status_code == 201

    detail_resp = await client.get(f"/api/vehicles/{vehicle_id}")
    assert detail_resp.status_code == 200
    detail = detail_resp.json()
    assert detail["alerts"] == []
    assert detail["risk_score"] == 0.0
    assert detail["risk_level"] == "low"
