"""
Dependency injection factories for FastAPI route handlers.
Repositories are instantiated once per application lifetime (singleton-like).
"""

from functools import lru_cache
from .repositories.vehicle_repository import VehicleRepository
from .repositories.record_repository import RecordRepository


@lru_cache(maxsize=1)
def _vehicle_repo() -> VehicleRepository:
    return VehicleRepository()


@lru_cache(maxsize=1)
def _record_repo() -> RecordRepository:
    return RecordRepository()


def get_vehicle_repo() -> VehicleRepository:
    return _vehicle_repo()


def get_record_repo() -> RecordRepository:
    return _record_repo()
