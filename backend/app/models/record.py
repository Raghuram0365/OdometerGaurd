from pydantic import BaseModel, Field, field_validator
from typing import Optional
import re


class OdometerRecord(BaseModel):
    id: str
    vehicle_id: str
    date: str  # ISO format: YYYY-MM-DD
    reading: float
    unit: str  # "km" or "miles" / "Miles" — mixed case in imported data
    source: str  # service | inspection | insurance | resale | fleet
    notes: Optional[str] = None

    @field_validator("reading")
    @classmethod
    def reading_must_be_positive(cls, v: float) -> float:
        if v < 0:
            raise ValueError("Odometer reading must be non-negative")
        return v

    @field_validator("date")
    @classmethod
    def validate_date_format(cls, v: str) -> str:
        pattern = r"^\d{4}-\d{2}-\d{2}$"
        if not re.match(pattern, v):
            raise ValueError("Date must be in YYYY-MM-DD format")
        return v

    @field_validator("source")
    @classmethod
    def validate_source(cls, v: str) -> str:
        allowed = {"service", "inspection", "insurance", "resale", "fleet"}
        if v.lower() not in allowed:
            raise ValueError(f"Source must be one of: {', '.join(allowed)}")
        return v.lower()

    class Config:
        json_schema_extra = {
            "example": {
                "id": "REC001",
                "vehicle_id": "V001",
                "date": "2024-06-15",
                "reading": 75000,
                "unit": "km",
                "source": "service",
                "notes": "Routine oil change",
            }
        }


class OdometerRecordCreate(BaseModel):
    vehicle_id: str
    date: str
    reading: float
    unit: str = "km"
    source: str
    notes: Optional[str] = None

    @field_validator("reading")
    @classmethod
    def reading_must_be_positive(cls, v: float) -> float:
        if v < 0:
            raise ValueError("Odometer reading must be non-negative")
        return v

    @field_validator("date")
    @classmethod
    def validate_date_format(cls, v: str) -> str:
        pattern = r"^\d{4}-\d{2}-\d{2}$"
        if not re.match(pattern, v):
            raise ValueError("Date must be in YYYY-MM-DD format")
        return v
