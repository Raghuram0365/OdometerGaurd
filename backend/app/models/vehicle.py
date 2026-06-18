from pydantic import BaseModel, Field
from typing import Optional, List
from .record import OdometerRecord
from .alert import Alert


class Vehicle(BaseModel):
    id: str
    vin: str
    make: str
    model: str
    year: int
    country_of_origin: str
    primary_unit: str = "km"
    color: Optional[str] = None
    owner_type: Optional[str] = "private"  # private | fleet | dealership

    class Config:
        json_schema_extra = {
            "example": {
                "id": "V001",
                "vin": "1HGCM82633A004352",
                "make": "Toyota",
                "model": "Camry",
                "year": 2019,
                "country_of_origin": "Japan",
                "primary_unit": "km",
                "color": "Midnight Blue",
                "owner_type": "private",
            }
        }


class VehicleCreate(BaseModel):
    vin: str
    make: str
    model: str
    year: int
    country_of_origin: str
    primary_unit: str = "km"
    color: Optional[str] = None
    owner_type: Optional[str] = "private"


class VehicleSummary(Vehicle):
    risk_score: float = 0.0
    alert_count: int = 0
    latest_reading: Optional[float] = None
    latest_reading_date: Optional[str] = None
    total_records: int = 0
    risk_level: str = "low"  # low | medium | high | critical


class VehicleDetail(Vehicle):
    records: List[OdometerRecord] = []
    alerts: List[Alert] = []
    risk_score: float = 0.0
    risk_level: str = "low"
    total_distance_km: float = 0.0
    analysis_notes: List[str] = []
