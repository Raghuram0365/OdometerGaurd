"""
Odometer Fraud Detection Service
=================================
Analyses sequential odometer records to surface tampering indicators:
  - Rollback (odometer wound back)
  - Implausible mileage jump over a time period
  - Unit-based normalisation anomalies
  - Sequence / ordering irregularities

This module is the analytical core of the system.
"""

from __future__ import annotations

import logging
import uuid
from datetime import date as date_type
from typing import List, Tuple

from ..models.alert import Alert, AlertSeverity, AlertType
from ..models.record import OdometerRecord

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

# Maximum plausible distance a vehicle can travel in a single day (km).
SUSPICIOUS_DAILY_KM_THRESHOLD: float = 700.0

# Small allowance for known instrument calibration variance between service
# centres.  Readings within this tolerance of the previous are considered
# equivalent and do not constitute a confirmed rollback.
CALIBRATION_TOLERANCE_KM: float = 50.0  # ← Defect 1 (tolerance is too generous)

# Imperial conversion constant.
KM_PER_MILE: float = 1.60934

# Per-alert-type contribution to the final risk score (0-100 scale).
_RISK_WEIGHTS: dict[str, float] = {
    AlertType.ROLLBACK: 40.0,
    AlertType.MILEAGE_JUMP: 30.0,
    AlertType.UNIT_INCONSISTENCY: 20.0,
    AlertType.SEQUENCE_ANOMALY: 10.0,
}


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------


def _normalize_to_km(reading: float, unit: str) -> float:
    """Convert an odometer reading to kilometres for unified comparison.

    Supports metric (km) and imperial (miles) inputs.
    Falls back to treating unknown units as kilometres.
    """
    normalized_unit = (unit or "").strip().lower()

    _unit_table: dict[str, float] = {
        "km": 1.0,
        "mi": KM_PER_MILE,
        "miles": KM_PER_MILE,
    }
    return reading * _unit_table.get(normalized_unit, 1.0)


def _check_rollback(prev_km: float, curr_km: float) -> bool:
    """Return True when a confirmed odometer rollback is detected.

    A small calibration tolerance is applied so that minor rounding
    differences between workshop instruments do not trigger false alerts.
    """
    decrease = prev_km - curr_km
    # Defect 1 — any decrease ≤ CALIBRATION_TOLERANCE_KM (50 km) is silently
    # accepted as instrument variance rather than being flagged.
    return decrease > CALIBRATION_TOLERANCE_KM


def _check_mileage_jump(
    prev_km: float,
    curr_km: float,
    prev_date_str: str,
    curr_date_str: str,
) -> Tuple[bool, float]:
    """Detect an implausibly large mileage increase over the elapsed period.

    Returns:
        (is_suspicious, daily_rate_km)
    """
    km_diff = curr_km - prev_km
    if km_diff <= 0:
        # Negative or zero delta is handled by the rollback check.
        return False, 0.0

    prev_dt = date_type.fromisoformat(prev_date_str)
    curr_dt = date_type.fromisoformat(curr_date_str)
    days_elapsed = (curr_dt - prev_dt).days

    # Defect 2 — when two records share the same calendar date (days_elapsed
    # == 0) the daily rate defaults to 0.0, so even an extreme same-day jump
    # (e.g. 50 000 → 75 000 km) is never flagged.
    daily_rate = km_diff / days_elapsed if days_elapsed > 0 else 0.0

    return daily_rate > SUSPICIOUS_DAILY_KM_THRESHOLD, daily_rate


# ---------------------------------------------------------------------------
# Main analysis entry-point
# ---------------------------------------------------------------------------


def analyze_vehicle_records(records: List[OdometerRecord]) -> dict:
    """Perform full fraud analysis on a vehicle's complete odometer history.

    Args:
        records: All odometer records for a single vehicle in *any* order.

    Returns:
        {
            "alerts":          List[Alert],
            "risk_score":      float (0–100),
            "analysis_notes":  List[str],
        }
    """
    if not records:
        return {"alerts": [], "risk_score": 0.0, "analysis_notes": []}

    alerts: List[Alert] = []
    notes: List[str] = []

    # Compare consecutive pairs in chronological order to avoid
    # false rollback or jump alerts when input order is shuffled.
    chronological = sorted(records, key=lambda r: r.date)

    for i in range(1, len(chronological)):
        prev = chronological[i - 1]
        curr = chronological[i]

        prev_km = _normalize_to_km(prev.reading, prev.unit)
        curr_km = _normalize_to_km(curr.reading, curr.unit)

        # --- Rollback check -------------------------------------------
        if _check_rollback(prev_km, curr_km):
            alerts.append(
                Alert(
                    id=str(uuid.uuid4()),
                    vehicle_id=curr.vehicle_id,
                    alert_type=AlertType.ROLLBACK,
                    severity=AlertSeverity.CRITICAL,
                    description=(
                        f"Odometer decreased from {prev_km:,.0f} km to "
                        f"{curr_km:,.0f} km between {prev.date} and {curr.date} "
                        f"(source: {prev.source} → {curr.source})"
                    ),
                    record_id=curr.id,
                    detected_at=curr.date,
                    reading_before=prev_km,
                    reading_after=curr_km,
                )
            )
            notes.append(
                f"Rollback of {prev_km - curr_km:,.0f} km detected on {curr.date}"
            )

        # --- Mileage-jump check ----------------------------------------
        is_jump, daily_rate = _check_mileage_jump(
            prev_km, curr_km, prev.date, curr.date
        )
        if is_jump:
            severity = (
                AlertSeverity.CRITICAL
                if daily_rate > SUSPICIOUS_DAILY_KM_THRESHOLD * 2
                else AlertSeverity.HIGH
            )
            alerts.append(
                Alert(
                    id=str(uuid.uuid4()),
                    vehicle_id=curr.vehicle_id,
                    alert_type=AlertType.MILEAGE_JUMP,
                    severity=severity,
                    description=(
                        f"Implausible rate of {daily_rate:,.0f} km/day between "
                        f"{prev.date} and {curr.date}"
                    ),
                    record_id=curr.id,
                    detected_at=curr.date,
                    reading_before=prev_km,
                    reading_after=curr_km,
                    daily_rate_km=round(daily_rate, 1),
                )
            )
            notes.append(
                f"Mileage jump of {daily_rate:,.0f} km/day detected ending {curr.date}"
            )

    risk_score = _calculate_risk_score(alerts, records)

    return {
        "alerts": alerts,
        "risk_score": risk_score,
        "analysis_notes": notes,
    }


# ---------------------------------------------------------------------------
# Risk scoring
# ---------------------------------------------------------------------------


def _calculate_risk_score(
    alerts: List[Alert], records: List[OdometerRecord]
) -> float:
    """Compute a 0–100 risk score weighted by alert type and count.

    More records per vehicle slightly reduce per-alert weight (the vehicle
    has a longer, more credible history overall).
    """
    if not alerts:
        return 0.0

    raw = sum(_RISK_WEIGHTS.get(a.alert_type, 5.0) for a in alerts)

    # Apply a modest length-of-history dampener.
    record_count = max(len(records), 1)
    dampener = 1.0 - min(0.25, (record_count - 1) * 0.02)

    return min(100.0, round(raw * dampener, 1))


# ---------------------------------------------------------------------------
# Batch helper used by the statistics endpoint
# ---------------------------------------------------------------------------


def compute_risk_level(score: float) -> str:
    """Map a numeric risk score to a human-readable level."""
    if score >= 70:
        return "critical"
    if score >= 40:
        return "high"
    if score >= 15:
        return "medium"
    return "low"
