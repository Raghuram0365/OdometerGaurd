from collections import defaultdict
from fastapi import APIRouter, Depends
from typing import Any, Dict

from ..repositories.vehicle_repository import VehicleRepository
from ..repositories.record_repository import RecordRepository
from ..services.fraud_detection import analyze_vehicle_records, compute_risk_level
from ..dependencies import get_vehicle_repo, get_record_repo

router = APIRouter(prefix="/statistics", tags=["statistics"])


@router.get("", response_model=Dict[str, Any])
async def get_statistics(
    vehicle_repo: VehicleRepository = Depends(get_vehicle_repo),
    record_repo: RecordRepository = Depends(get_record_repo),
):
    """Aggregate statistics for the dashboard."""
    vehicles = vehicle_repo.get_all()
    all_records = record_repo.get_all()

    total_vehicles = len(vehicles)
    total_records = len(all_records)

    # Per-vehicle analysis
    risk_buckets: Dict[str, int] = {"low": 0, "medium": 0, "high": 0, "critical": 0}
    alerts_by_month: Dict[str, int] = defaultdict(int)
    all_latest_readings = []
    suspicious_count = 0
    total_alert_count = 0

    for vehicle in vehicles:
        records = record_repo.get_by_vehicle_id(vehicle.id)
        analysis = analyze_vehicle_records(records)
        score = analysis["risk_score"]
        level = compute_risk_level(score)
        risk_buckets[level] += 1

        alert_list = analysis["alerts"]
        total_alert_count += len(alert_list)
        if level in ("high", "critical"):
            suspicious_count += 1

        for alert in alert_list:
            month_key = alert.detected_at[:7]  # YYYY-MM
            alerts_by_month[month_key] += 1

        if records:
            all_latest_readings.append(records[-1].reading)

    avg_mileage = (
        sum(all_latest_readings) / len(all_latest_readings)
        if all_latest_readings
        else 0.0
    )

    # Mileage distribution buckets (in km)
    mileage_distribution = {
        "0-50k": 0,
        "50k-100k": 0,
        "100k-150k": 0,
        "150k-200k": 0,
        "200k+": 0,
    }
    for reading in all_latest_readings:
        if reading < 50_000:
            mileage_distribution["0-50k"] += 1
        elif reading < 100_000:
            mileage_distribution["50k-100k"] += 1
        elif reading < 150_000:
            mileage_distribution["100k-150k"] += 1
        elif reading < 200_000:
            mileage_distribution["150k-200k"] += 1
        else:
            mileage_distribution["200k+"] += 1

    # Build sorted alerts-by-month list for the trend chart
    sorted_months = sorted(alerts_by_month.items())
    alerts_trend = [{"month": m, "count": c} for m, c in sorted_months[-12:]]

    return {
        "total_vehicles": total_vehicles,
        "total_records": total_records,
        "suspicious_vehicles": suspicious_count,
        "fraud_alerts": total_alert_count,
        "average_mileage": round(avg_mileage, 0),
        "risk_distribution": risk_buckets,
        "alerts_trend": alerts_trend,
        "mileage_distribution": mileage_distribution,
    }
