from pydantic import BaseModel
from typing import Optional
from enum import Enum


class AlertSeverity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class AlertType(str, Enum):
    ROLLBACK = "rollback"
    MILEAGE_JUMP = "mileage_jump"
    UNIT_INCONSISTENCY = "unit_inconsistency"
    SEQUENCE_ANOMALY = "sequence_anomaly"


class Alert(BaseModel):
    id: str
    vehicle_id: str
    alert_type: AlertType
    severity: AlertSeverity
    description: str
    record_id: Optional[str] = None
    detected_at: str  # ISO date
    reading_before: Optional[float] = None
    reading_after: Optional[float] = None
    daily_rate_km: Optional[float] = None

    class Config:
        json_schema_extra = {
            "example": {
                "id": "ALT001",
                "vehicle_id": "V026",
                "alert_type": "rollback",
                "severity": "critical",
                "description": "Odometer decreased from 92000 km to 74000 km",
                "record_id": "REC220",
                "detected_at": "2024-08-12",
                "reading_before": 92000,
                "reading_after": 74000,
            }
        }
