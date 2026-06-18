import uuid
from fastapi import APIRouter, Depends, HTTPException
from typing import List

from ..models.record import OdometerRecord, OdometerRecordCreate
from ..repositories.vehicle_repository import VehicleRepository
from ..repositories.record_repository import RecordRepository
from ..dependencies import get_vehicle_repo, get_record_repo

router = APIRouter(prefix="/records", tags=["records"])


@router.get("", response_model=List[OdometerRecord])
async def list_records(
    vehicle_id: str | None = None,
    record_repo: RecordRepository = Depends(get_record_repo),
):
    """List odometer records, optionally filtered by vehicle."""
    if vehicle_id:
        return record_repo.get_by_vehicle_id(vehicle_id)
    return record_repo.get_all()


@router.post("", response_model=OdometerRecord, status_code=201)
async def create_record(
    payload: OdometerRecordCreate,
    vehicle_repo: VehicleRepository = Depends(get_vehicle_repo),
    record_repo: RecordRepository = Depends(get_record_repo),
):
    """Add a new odometer record for an existing vehicle."""
    if not vehicle_repo.exists(payload.vehicle_id):
        raise HTTPException(
            status_code=404,
            detail=f"Vehicle '{payload.vehicle_id}' not found. "
                   "Create the vehicle before adding records.",
        )

    record = OdometerRecord(id=str(uuid.uuid4()), **payload.model_dump())
    return record_repo.create(record)
