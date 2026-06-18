"""
OdometerGuard — FastAPI Application Entry Point
================================================
Automotive odometer fraud detection and analysis platform.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import (
    alerts_router,
    records_router,
    statistics_router,
    upload_router,
    vehicles_router,
)
from .data.seed_data import ensure_seed_data

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
)
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lifespan — seed sample data on first run
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("OdometerGuard starting up …")
    ensure_seed_data()
    yield
    logger.info("OdometerGuard shut down.")


# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------


def create_app() -> FastAPI:
    app = FastAPI(
        title="OdometerGuard API",
        description=(
            "Automotive odometer fraud detection and anomaly analysis platform. "
            "Analyses vehicle service histories to surface tampering indicators."
        ),
        version="1.0.0",
        lifespan=lifespan,
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        openapi_url="/api/openapi.json",
    )

    # Allow the Vite dev-server to call the API without CORS errors.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:5174",
            "http://localhost:3000",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Mount routers
    app.include_router(vehicles_router, prefix="/api")
    app.include_router(records_router, prefix="/api")
    app.include_router(alerts_router, prefix="/api")
    app.include_router(statistics_router, prefix="/api")
    app.include_router(upload_router, prefix="/api")

    @app.get("/api/health", tags=["system"])
    async def health():
        return {"status": "ok", "service": "OdometerGuard"}

    return app


app = create_app()
