import json
import logging
from pathlib import Path
from typing import Dict, List, Optional
from ..models.vehicle import Vehicle

logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).parent.parent / "data"
VEHICLES_FILE = DATA_DIR / "vehicles.json"


class VehicleRepository:
    """Manages persistence and retrieval of vehicle records from JSON storage."""

    def __init__(self):
        self._cache: Dict[str, Vehicle] = {}
        self._loaded = False

    def _ensure_loaded(self):
        if not self._loaded:
            self._load()

    def _load(self):
        """Load vehicles from JSON file into memory cache."""
        if not VEHICLES_FILE.exists():
            logger.warning("vehicles.json not found — starting with empty store")
            self._cache = {}
            self._loaded = True
            return

        try:
            with open(VEHICLES_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
            self._cache = {v["id"]: Vehicle(**v) for v in data}
            logger.info(f"Loaded {len(self._cache)} vehicles from storage")
        except Exception as exc:
            logger.error(f"Failed to load vehicles: {exc}")
            self._cache = {}
        finally:
            self._loaded = True

    def _save(self):
        """Persist current cache to JSON file."""
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        try:
            payload = [v.model_dump() for v in self._cache.values()]
            with open(VEHICLES_FILE, "w", encoding="utf-8") as f:
                json.dump(payload, f, indent=2, ensure_ascii=False)
        except Exception as exc:
            logger.error(f"Failed to save vehicles: {exc}")

    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #

    def get_all(self) -> List[Vehicle]:
        self._ensure_loaded()
        return list(self._cache.values())

    def get_by_id(self, vehicle_id: str) -> Optional[Vehicle]:
        self._ensure_loaded()
        return self._cache.get(vehicle_id)

    def create(self, vehicle: Vehicle) -> Vehicle:
        self._ensure_loaded()
        self._cache[vehicle.id] = vehicle
        self._save()
        return vehicle

    def update(self, vehicle: Vehicle) -> Vehicle:
        self._ensure_loaded()
        self._cache[vehicle.id] = vehicle
        self._save()
        return vehicle

    def delete(self, vehicle_id: str) -> bool:
        self._ensure_loaded()
        if vehicle_id in self._cache:
            del self._cache[vehicle_id]
            self._save()
            return True
        return False

    def exists(self, vehicle_id: str) -> bool:
        self._ensure_loaded()
        return vehicle_id in self._cache

    def count(self) -> int:
        self._ensure_loaded()
        return len(self._cache)

    def reload(self):
        """Force reload from disk (used after external writes)."""
        self._loaded = False
        self._load()
