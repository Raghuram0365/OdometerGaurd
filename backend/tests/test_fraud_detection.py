"""
Unit tests for the fraud detection service.
Tests focus on happy-path and clearly correct behaviour.
"""

import pytest
from app.services.fraud_detection import (
    analyze_vehicle_records,
    compute_risk_level,
    _normalize_to_km,
    _check_rollback,
    _check_mileage_jump,
)
from app.models.record import OdometerRecord
import uuid


def _rec(vehicle_id, date_str, reading, unit="km", source="service"):
    return OdometerRecord(
        id=str(uuid.uuid4()),
        vehicle_id=vehicle_id,
        date=date_str,
        reading=reading,
        unit=unit,
        source=source,
    )


# ---------------------------------------------------------------------------
# Normalisation
# ---------------------------------------------------------------------------

def test_normalize_km_unchanged():
    assert _normalize_to_km(100.0, "km") == pytest.approx(100.0)


def test_normalize_miles_to_km():
    result = _normalize_to_km(100.0, "miles")
    assert result == pytest.approx(160.934, rel=1e-3)


def test_normalize_mi_alias_to_km():
    result = _normalize_to_km(100.0, "mi")
    assert result == pytest.approx(160.934, rel=1e-3)


def test_normalize_miles_case_insensitive():
    result = _normalize_to_km(100.0, "Miles")
    assert result == pytest.approx(160.934, rel=1e-3)


def test_normalize_unknown_unit_falls_back():
    # Unknown unit treated as km (factor 1.0)
    assert _normalize_to_km(200.0, "furlongs") == pytest.approx(200.0)


# ---------------------------------------------------------------------------
# Rollback detection
# ---------------------------------------------------------------------------

def test_rollback_detected_for_large_decrease():
    assert _check_rollback(100_000, 75_000) is True


def test_no_rollback_for_normal_increase():
    assert _check_rollback(50_000, 52_000) is False


def test_no_rollback_for_equal_readings():
    assert _check_rollback(60_000, 60_000) is False


# ---------------------------------------------------------------------------
# Mileage-jump detection
# ---------------------------------------------------------------------------

def test_jump_detected_for_large_daily_rate():
    is_jump, rate = _check_mileage_jump(50_000, 60_000, "2024-01-01", "2024-01-10")
    # 10 000 km / 9 days ≈ 1111 km/day → suspicious
    assert is_jump is True
    assert rate > 700


def test_no_jump_for_normal_rate():
    is_jump, rate = _check_mileage_jump(50_000, 53_000, "2024-01-01", "2024-04-01")
    # ~33 km/day — normal
    assert is_jump is False


def test_jump_returns_correct_daily_rate():
    _, rate = _check_mileage_jump(0, 7_000, "2024-01-01", "2024-01-08")
    assert rate == pytest.approx(1_000.0)


# ---------------------------------------------------------------------------
# Full analysis — happy path
# ---------------------------------------------------------------------------

def test_clean_vehicle_has_no_alerts():
    records = [
        _rec("V001", "2023-01-01", 50_000),
        _rec("V001", "2023-04-01", 54_500),
        _rec("V001", "2023-07-01", 59_000),
        _rec("V001", "2023-10-01", 63_500),
    ]
    result = analyze_vehicle_records(records)
    assert result["alerts"] == []
    assert result["risk_score"] == 0.0


def test_obvious_rollback_is_flagged():
    records = [
        _rec("V002", "2023-01-01", 80_000),
        _rec("V002", "2023-03-01", 85_000),
        _rec("V002", "2023-06-01", 60_000),  # large rollback
        _rec("V002", "2023-09-01", 65_000),
    ]
    result = analyze_vehicle_records(records)
    alert_types = [a.alert_type for a in result["alerts"]]
    assert "rollback" in alert_types


def test_out_of_order_records_are_sorted_before_analysis():
    records = [
        _rec("V004", "2023-06-01", 60_000),
        _rec("V004", "2023-01-01", 50_000),
        _rec("V004", "2023-03-01", 55_000),
    ]
    result = analyze_vehicle_records(records)
    assert result["alerts"] == []
    assert result["risk_score"] == 0.0


def test_miles_progression_with_shuffled_input_has_no_alerts():
    records = [
        _rec("V005", "2023-06-01", 37_282, unit="mi"),
        _rec("V005", "2023-01-01", 31_069, unit="mi"),
        _rec("V005", "2023-03-01", 34_175, unit="mi"),
    ]
    result = analyze_vehicle_records(records)
    assert result["alerts"] == []
    assert result["risk_score"] == 0.0


def test_empty_records_returns_zero_risk():
    result = analyze_vehicle_records([])
    assert result["risk_score"] == 0.0
    assert result["alerts"] == []


def test_single_record_no_alerts():
    result = analyze_vehicle_records([_rec("V003", "2024-01-01", 45_000)])
    assert result["alerts"] == []


# ---------------------------------------------------------------------------
# Risk level thresholds
# ---------------------------------------------------------------------------

def test_risk_level_low():
    assert compute_risk_level(0.0) == "low"
    assert compute_risk_level(14.9) == "low"


def test_risk_level_medium():
    assert compute_risk_level(15.0) == "medium"
    assert compute_risk_level(39.9) == "medium"


def test_risk_level_high():
    assert compute_risk_level(40.0) == "high"
    assert compute_risk_level(69.9) == "high"


def test_risk_level_critical():
    assert compute_risk_level(70.0) == "critical"
    assert compute_risk_level(100.0) == "critical"
