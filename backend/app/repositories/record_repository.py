import json
import logging
from pathlib import Path
from typing import Dict, List, Optional
from ..models.record import OdometerRecord

logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).parent.parent / "data"
RECORDS_FILE = DATA_DIR / "records.json"


class RecordRepository:
    """Manages persistence and retrieval of odometer records from JSON storage."""

    def __init__(self):
        self._cache: Dict[str, OdometerRecord] = {}
        self._vehicle_index: Dict[str, List[str]] = {}  # vehicle_id → [record_ids]
        self._loaded = False

    def _ensure_loaded(self):
        if not self._loaded:
            self._load()

    def _load(self):
        """Load records from JSON file into memory cache."""
        if not RECORDS_FILE.exists():
            logger.warning("records.json not found — starting with empty store")
            self._cache = {}
            self._vehicle_index = {}
            self._loaded = True
            return

        try:
            with open(RECORDS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)

            self._cache = {}
            self._vehicle_index = {}

            for r in data:
                record = OdometerRecord(**r)
                self._cache[record.id] = record
                self._vehicle_index.setdefault(record.vehicle_id, []).append(record.id)

            logger.info(f"Loaded {len(self._cache)} odometer records from storage")
        except Exception as exc:
            logger.error(f"Failed to load records: {exc}")
            self._cache = {}
            self._vehicle_index = {}
        finally:
            self._loaded = True

    def _save(self):
        """Persist current cache to JSON file."""
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        try:
            payload = [r.model_dump() for r in self._cache.values()]
            with open(RECORDS_FILE, "w", encoding="utf-8") as f:
                json.dump(payload, f, indent=2, ensure_ascii=False)
        except Exception as exc:
            logger.error(f"Failed to save records: {exc}")

    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #

    def get_all(self) -> List[OdometerRecord]:
        self._ensure_loaded()
        return list(self._cache.values())

    def get_by_id(self, record_id: str) -> Optional[OdometerRecord]:
        self._ensure_loaded()
        return self._cache.get(record_id)

    def get_by_vehicle_id(self, vehicle_id: str) -> List[OdometerRecord]:
        """Return all records for a vehicle, ordered by date ascending."""
        self._ensure_loaded()
        ids = self._vehicle_index.get(vehicle_id, [])
        records = [self._cache[rid] for rid in ids if rid in self._cache]
        # Sort ascending by date for consistent display
        records.sort(key=lambda r: r.date)
        return records

    def create(self, record: OdometerRecord) -> OdometerRecord:
        self._ensure_loaded()
        self._cache[record.id] = record
        self._vehicle_index.setdefault(record.vehicle_id, []).append(record.id)
        self._save()
        return record

    def create_many(self, records: List[OdometerRecord]) -> List[OdometerRecord]:
        self._ensure_loaded()
        for record in records:
            self._cache[record.id] = record
            self._vehicle_index.setdefault(record.vehicle_id, []).append(record.id)
        self._save()
        return records

    def delete_by_vehicle_id(self, vehicle_id: str) -> int:
        self._ensure_loaded()
        ids = self._vehicle_index.pop(vehicle_id, [])
        for rid in ids:
            self._cache.pop(rid, None)
        if ids:
            self._save()
        return len(ids)

    def count(self) -> int:
        self._ensure_loaded()
        return len(self._cache)

    def reload(self):
        self._loaded = False
        self._load()
