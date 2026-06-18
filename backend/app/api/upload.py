import csv
import io
import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from ..models.record import OdometerRecord
from ..repositories.record_repository import RecordRepository
from ..repositories.vehicle_repository import VehicleRepository
from ..dependencies import get_vehicle_repo, get_record_repo

router = APIRouter(prefix="/upload", tags=["upload"])

REQUIRED_COLUMNS = {"vehicle_id", "date", "reading", "unit", "source"}


@router.post("", response_model=Dict[str, Any])
async def upload_csv(
    file: UploadFile = File(...),
    vehicle_repo: VehicleRepository = Depends(get_vehicle_repo),
    record_repo: RecordRepository = Depends(get_record_repo),
):
    """Upload a CSV file of odometer records.

    Expected CSV columns: vehicle_id, date, reading, unit, source
    Optional column: notes

    Records are inserted in the order they appear in the file.
    """
    if not file.filename or not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are accepted")

    raw = await file.read()
    try:
        content = raw.decode("utf-8-sig")  # handle optional BOM
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF-8 encoded")

    reader = csv.DictReader(io.StringIO(content))

    if reader.fieldnames is None:
        raise HTTPException(status_code=400, detail="CSV file appears to be empty")

    headers = {h.strip().lower() for h in reader.fieldnames}
    missing = REQUIRED_COLUMNS - headers
    if missing:
        raise HTTPException(
            status_code=422,
            detail=f"Missing required columns: {', '.join(sorted(missing))}",
        )

    created: List[OdometerRecord] = []
    errors: List[Dict[str, Any]] = []

    for row_num, row in enumerate(reader, start=2):  # row 1 = header
        row = {k.strip().lower(): v.strip() for k, v in row.items() if k}
        try:
            reading = float(row["reading"])
            if reading < 0:
                raise ValueError("Reading must be non-negative")

            vehicle_id = row["vehicle_id"]
            if not vehicle_repo.exists(vehicle_id):
                raise ValueError(f"Vehicle '{vehicle_id}' does not exist")

            record = OdometerRecord(
                id=str(uuid.uuid4()),
                vehicle_id=vehicle_id,
                date=row["date"],
                reading=reading,
                unit=row["unit"],
                source=row["source"],
                notes=row.get("notes") or None,
            )
            created.append(record)
        except Exception as exc:
            errors.append({"row": row_num, "error": str(exc), "data": dict(row)})

    if created:
        record_repo.create_many(created)

    return {
        "imported": len(created),
        "errors": len(errors),
        "error_details": errors[:20],  # cap error list for response size
        "message": (
            f"Successfully imported {len(created)} record(s). "
            f"{len(errors)} row(s) skipped due to errors."
            if errors
            else f"Successfully imported {len(created)} record(s)."
        ),
    }
