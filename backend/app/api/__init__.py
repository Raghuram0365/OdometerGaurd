from .vehicles import router as vehicles_router
from .records import router as records_router
from .alerts import router as alerts_router
from .statistics import router as statistics_router
from .upload import router as upload_router

__all__ = [
    "vehicles_router",
    "records_router",
    "alerts_router",
    "statistics_router",
    "upload_router",
]
