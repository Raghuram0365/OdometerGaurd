from fastapi import APIRouter, Depends, Query
from typing import List, Optional

from ..models.alert import Alert, AlertSeverity, AlertType
from ..repositories.vehicle_repository import VehicleRepository
from ..repositories.record_repository import RecordRepository
from ..services.fraud_detection import analyze_vehicle_records
from ..dependencies import get_vehicle_repo, get_record_repo

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("", response_model=List[Alert])
async def list_alerts(
    vehicle_id: Optional[str] = Query(None),
    severity: Optional[AlertSeverity] = Query(None),
    alert_type: Optional[AlertType] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    vehicle_repo: VehicleRepository = Depends(get_vehicle_repo),
    record_repo: RecordRepository = Depends(get_record_repo),
):
    """Return all fraud alerts across the fleet, with optional filters."""
    vehicles = vehicle_repo.get_all()
    all_alerts: List[Alert] = []

    if vehicle_id:
        vehicles = [v for v in vehicles if v.id == vehicle_id]

    for vehicle in vehicles:
        records = record_repo.get_by_vehicle_id(vehicle.id)
        analysis = analyze_vehicle_records(records)
        all_alerts.extend(analysis["alerts"])

    if severity:
        all_alerts = [a for a in all_alerts if a.severity == severity]
    if alert_type:
        all_alerts = [a for a in all_alerts if a.alert_type == alert_type]

    # Most recent first
    all_alerts.sort(key=lambda a: a.detected_at, reverse=True)
    return all_alerts[:limit]
