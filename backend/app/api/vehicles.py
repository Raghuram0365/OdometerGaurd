from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
import re

from ..models.vehicle import VehicleSummary, VehicleDetail, VehicleCreate, Vehicle
from ..models.alert import Alert
from ..repositories.vehicle_repository import VehicleRepository
from ..repositories.record_repository import RecordRepository
from ..services.fraud_detection import analyze_vehicle_records, compute_risk_level
from ..dependencies import get_vehicle_repo, get_record_repo

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


def _generate_vehicle_id(vehicle_repo: VehicleRepository) -> str:
    """Generate the next sequential vehicle id like V001."""
    max_num = 0
    pattern = re.compile(r"^V(\d+)$")

    for vehicle in vehicle_repo.get_all():
        m = pattern.match(vehicle.id)
        if m:
            max_num = max(max_num, int(m.group(1)))

    return f"V{max_num + 1:03d}"


@router.get("", response_model=List[VehicleSummary])
async def list_vehicles(
    risk_level: Optional[str] = Query(None, description="Filter by risk level"),
    vehicle_repo: VehicleRepository = Depends(get_vehicle_repo),
    record_repo: RecordRepository = Depends(get_record_repo),
):
    """Return all vehicles with their computed risk summary."""
    vehicles = vehicle_repo.get_all()
    summaries = []

    for v in vehicles:
        records = record_repo.get_by_vehicle_id(v.id)
        analysis = analyze_vehicle_records(records)
        score = analysis["risk_score"]
        level = compute_risk_level(score)

        latest = None
        latest_date = None
        if records:
            latest = records[-1].reading
            latest_date = records[-1].date

        summary = VehicleSummary(
            **v.model_dump(),
            risk_score=score,
            alert_count=len(analysis["alerts"]),
            latest_reading=latest,
            latest_reading_date=latest_date,
            total_records=len(records),
            risk_level=level,
        )
        summaries.append(summary)

    if risk_level:
        summaries = [s for s in summaries if s.risk_level == risk_level]

    summaries.sort(key=lambda s: s.risk_score, reverse=True)
    return summaries


@router.post("", response_model=Vehicle, status_code=201)
async def create_vehicle(
    payload: VehicleCreate,
    vehicle_repo: VehicleRepository = Depends(get_vehicle_repo),
):
    """Register a new vehicle in the fleet."""
    vin = payload.vin.strip()

    if any(v.vin.strip().lower() == vin.lower() for v in vehicle_repo.get_all()):
        raise HTTPException(status_code=409, detail=f"Vehicle with VIN '{vin}' already exists")

    vehicle_data = payload.model_dump()
    vehicle_data["vin"] = vin
    vehicle = Vehicle(id=_generate_vehicle_id(vehicle_repo), **vehicle_data)
    return vehicle_repo.create(vehicle)


@router.get("/{vehicle_id}", response_model=VehicleDetail)
async def get_vehicle(
    vehicle_id: str,
    vehicle_repo: VehicleRepository = Depends(get_vehicle_repo),
    record_repo: RecordRepository = Depends(get_record_repo),
):
    """Return a single vehicle with its full record history and fraud analysis."""
    vehicle = vehicle_repo.get_by_id(vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail=f"Vehicle '{vehicle_id}' not found")

    records = record_repo.get_by_vehicle_id(vehicle_id)
    analysis = analyze_vehicle_records(records)
    score = analysis["risk_score"]
    level = compute_risk_level(score)

    total_distance = 0.0
    if len(records) >= 2:
        total_distance = abs(records[-1].reading - records[0].reading)

    return VehicleDetail(
        **vehicle.model_dump(),
        records=records,
        alerts=analysis["alerts"],
        risk_score=score,
        risk_level=level,
        total_distance_km=total_distance,
        analysis_notes=analysis["analysis_notes"],
    )


@router.get("/{vehicle_id}/alerts", response_model=List[Alert])
async def get_vehicle_alerts(
    vehicle_id: str,
    vehicle_repo: VehicleRepository = Depends(get_vehicle_repo),
    record_repo: RecordRepository = Depends(get_record_repo),
):
    """Return fraud alerts for a specific vehicle."""
    if not vehicle_repo.exists(vehicle_id):
        raise HTTPException(status_code=404, detail=f"Vehicle '{vehicle_id}' not found")

    records = record_repo.get_by_vehicle_id(vehicle_id)
    analysis = analyze_vehicle_records(records)
    return analysis["alerts"]
