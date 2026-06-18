"""
Sample data generator for OdometerGuard.
Produces realistic vehicle and odometer record data, including:
  - Normal domestic KM vehicles
  - Fleet vehicles with high mileage
  - Vehicles with obvious fraud (large rollbacks, large jumps)
  - Vehicles with subtle anomalies (triggers training defects)
  - Imported vehicles storing readings in "Miles" (triggers defect 3)
"""

from __future__ import annotations

import json
import logging
import random
import uuid
from datetime import date, timedelta
from pathlib import Path
from typing import List, Tuple

logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).parent
VEHICLES_FILE = DATA_DIR / "vehicles.json"
RECORDS_FILE = DATA_DIR / "records.json"

# ---------------------------------------------------------------------------
# Reference tables
# ---------------------------------------------------------------------------

MAKES_MODELS = {
    "Toyota":     ["Camry", "Corolla", "RAV4", "Highlander", "Prius"],
    "Honda":      ["Civic", "Accord", "CR-V", "Pilot", "HR-V"],
    "Ford":       ["F-150", "Mustang", "Explorer", "Focus", "Edge"],
    "BMW":        ["3 Series", "5 Series", "X3", "X5", "M4"],
    "Mercedes":   ["C-Class", "E-Class", "GLC", "S-Class", "A-Class"],
    "Audi":       ["A4", "A6", "Q5", "Q7", "TT"],
    "Volkswagen": ["Passat", "Golf", "Tiguan", "Jetta", "Atlas"],
    "Chevrolet":  ["Silverado", "Malibu", "Equinox", "Tahoe", "Traverse"],
    "Hyundai":    ["Sonata", "Elantra", "Tucson", "Santa Fe", "Kona"],
    "Nissan":     ["Altima", "Sentra", "Rogue", "Pathfinder", "Frontier"],
}

COLORS = [
    "Midnight Black", "Pearl White", "Glacier Silver", "Deep Blue",
    "Racing Red", "Champagne Gold", "Forest Green", "Phantom Grey",
    "Cobalt Blue", "Arctic White",
]

SOURCES = ["service", "inspection", "insurance", "resale", "fleet"]

DOMESTIC_COUNTRIES = ["Germany", "Japan", "South Korea", "France", "Italy", "Sweden"]
IMPORT_COUNTRIES   = ["United States", "United Kingdom", "Canada", "Australia"]


# ---------------------------------------------------------------------------
# VIN generator (realistic but synthetic)
# ---------------------------------------------------------------------------

def _make_vin(make: str, year: int, seq: int) -> str:
    prefix_map = {
        "Toyota": "1T", "Honda": "1H", "Ford": "1F",
        "BMW": "WBA", "Mercedes": "WDB", "Audi": "WAU",
        "Volkswagen": "WVW", "Chevrolet": "1G", "Hyundai": "KMH",
        "Nissan": "JN1",
    }
    prefix = prefix_map.get(make, "1XX")
    year_code = chr(ord("A") + (year - 2010) % 26)
    return f"{prefix}{year_code}{seq:07d}"


# ---------------------------------------------------------------------------
# Record builder helpers
# ---------------------------------------------------------------------------

def _date_range(start: date, count: int, avg_days: int, jitter: int) -> List[date]:
    """Generate `count` ascending dates starting from `start`."""
    dates = []
    current = start
    for _ in range(count):
        dates.append(current)
        gap = max(1, avg_days + random.randint(-jitter, jitter))
        current = current + timedelta(days=gap)
    return dates


def _make_record(
    vehicle_id: str,
    record_date: date,
    reading: float,
    unit: str,
    source: str,
    notes: str | None = None,
) -> dict:
    return {
        "id": str(uuid.uuid4()),
        "vehicle_id": vehicle_id,
        "date": record_date.isoformat(),
        "reading": round(reading, 1),
        "unit": unit,
        "source": source,
        "notes": notes,
    }


def _normal_records(
    vehicle_id: str,
    start_reading: float,
    start_date: date,
    count: int,
    daily_km: float,
    unit: str = "km",
) -> List[dict]:
    """Produce a clean, monotonically increasing odometer history."""
    records = []
    reading = start_reading
    dates = _date_range(start_date, count, avg_days=45, jitter=20)
    for i, d in enumerate(dates):
        if i > 0:
            gap_days = (d - dates[i - 1]).days
            reading += daily_km * gap_days * random.uniform(0.85, 1.15)
        records.append(_make_record(vehicle_id, d, reading, unit, random.choice(SOURCES)))
    return records


# ---------------------------------------------------------------------------
# Vehicle + record factories
# ---------------------------------------------------------------------------

def _vehicle(vid: str, make: str, model: str, year: int,
             country: str, unit: str = "km", owner: str = "private") -> dict:
    seq = int(vid[1:])
    return {
        "id": vid,
        "vin": _make_vin(make, year, seq),
        "make": make,
        "model": model,
        "year": year,
        "country_of_origin": country,
        "primary_unit": unit,
        "color": random.choice(COLORS),
        "owner_type": owner,
    }


def _pick(d: dict) -> Tuple[str, str]:
    make = random.choice(list(d.keys()))
    return make, random.choice(d[make])


# ---------------------------------------------------------------------------
# Main generator
# ---------------------------------------------------------------------------

def generate_seed_data() -> Tuple[List[dict], List[dict]]:
    random.seed(42)
    vehicles: List[dict] = []
    records:  List[dict] = []

    # ── Group 1: Normal domestic KM vehicles (V001–V020) ─────────────────
    for i in range(1, 21):
        vid = f"V{i:03d}"
        make, model = _pick(MAKES_MODELS)
        year = random.randint(2016, 2022)
        country = random.choice(DOMESTIC_COUNTRIES)
        v = _vehicle(vid, make, model, year, country)
        vehicles.append(v)

        start = random.uniform(5_000, 30_000)
        recs = _normal_records(
            vid,
            start_reading=start,
            start_date=date(2020, random.randint(1, 6), random.randint(1, 28)),
            count=random.randint(8, 12),
            daily_km=random.uniform(30, 80),
        )
        records.extend(recs)

    # ── Group 2: Fleet vehicles — high mileage (V021–V025) ───────────────
    for i in range(21, 26):
        vid = f"V{i:03d}"
        make, model = _pick({"Ford": ["F-150", "Transit"], "Chevrolet": ["Silverado", "Express"]})
        year = random.randint(2018, 2021)
        v = _vehicle(vid, make, model, year, "United States", owner="fleet")
        vehicles.append(v)

        recs = _normal_records(
            vid,
            start_reading=random.uniform(80_000, 120_000),
            start_date=date(2020, 1, 15),
            count=18,
            daily_km=random.uniform(200, 320),
        )
        records.extend(recs)

    # ── Group 3: Obvious fraud — large rollbacks & jumps (V026–V030) ─────
    for i in range(26, 31):
        vid = f"V{i:03d}"
        make, model = _pick(MAKES_MODELS)
        year = random.randint(2015, 2020)
        v = _vehicle(vid, make, model, year, random.choice(DOMESTIC_COUNTRIES))
        vehicles.append(v)

        # Build clean history then inject a large rollback
        recs = _normal_records(
            vid, 50_000, date(2021, 3, 1), count=5, daily_km=55
        )
        peak = recs[-1]["reading"]

        # Large rollback: drop by 15,000–25,000 km → correctly flagged
        rollback_reading = peak - random.uniform(15_000, 25_000)
        recs.append(_make_record(
            vid,
            date.fromisoformat(recs[-1]["date"]) + timedelta(days=60),
            rollback_reading, "km", "resale",
            notes="Vehicle purchased at auction",
        ))
        # Continue with normal records after rollback
        recs += _normal_records(
            vid, rollback_reading,
            date.fromisoformat(recs[-1]["date"]) + timedelta(days=30),
            count=4, daily_km=55,
        )
        records.extend(recs)

    # ── Group 4: Subtle fraud — small rollbacks < 50 km (triggers Defect 1)
    # V031–V033 have rollbacks of 10–45 km that fall within calibration
    # tolerance and are therefore silently ignored.
    subtle_rollback_data = [
        ("V031", 30),   # 30 km decrease — missed
        ("V032", 18),   # 18 km decrease — missed
        ("V033", 45),   # 45 km decrease — just within tolerance, missed
    ]
    for vid, drop in subtle_rollback_data:
        make, model = _pick(MAKES_MODELS)
        year = random.randint(2017, 2022)
        v = _vehicle(vid, make, model, year, random.choice(DOMESTIC_COUNTRIES))
        vehicles.append(v)

        recs = _normal_records(vid, 62_000, date(2021, 5, 1), count=6, daily_km=40)
        peak = recs[-1]["reading"]
        # Subtle rollback within tolerance
        recs.append(_make_record(
            vid,
            date.fromisoformat(recs[-1]["date"]) + timedelta(days=14),
            peak - drop, "km", "inspection",
        ))
        recs += _normal_records(
            vid, peak - drop,
            date.fromisoformat(recs[-1]["date"]) + timedelta(days=10),
            count=4, daily_km=40,
        )
        records.extend(recs)

    # ── Group 5: Same-day large jumps (triggers Defect 2) ─────────────────
    # V034–V036: two records on the same calendar date with a large reading
    # increase.  daily_rate = 0 because days_elapsed == 0, so never flagged.
    same_day_jump_data = [
        ("V034", 50_000, 75_000),   # 25 000 km same-day jump
        ("V035", 90_000, 118_000),  # 28 000 km same-day jump
        ("V036", 34_000, 59_000),   # 25 000 km same-day jump
    ]
    for vid, reading_before, reading_after in same_day_jump_data:
        make, model = _pick(MAKES_MODELS)
        year = random.randint(2016, 2021)
        v = _vehicle(vid, make, model, year, random.choice(DOMESTIC_COUNTRIES))
        vehicles.append(v)

        recs = _normal_records(vid, reading_before - 10_000, date(2021, 1, 1), count=5, daily_km=50)
        jump_date = date.fromisoformat(recs[-1]["date"]) + timedelta(days=30)

        # Two records on the SAME date with a massive jump
        recs.append(_make_record(vid, jump_date, reading_before, "km", "service"))
        recs.append(_make_record(vid, jump_date, reading_after,  "km", "resale",
                                 notes="Vehicle re-registered"))
        recs += _normal_records(
            vid, reading_after,
            jump_date + timedelta(days=1),
            count=4, daily_km=50,
        )
        records.extend(recs)

    # ── Group 6: Imported "Miles" vehicles — normal (triggers Defect 3) ──
    # Unit stored as "Miles" (capital-M).  Fraud detection won't convert,
    # so these vehicles appear to have much lower km equivalents.
    import_makes = {
        "Ford":      ["F-150", "Mustang", "Bronco"],
        "Chevrolet": ["Silverado", "Corvette", "Tahoe"],
        "Nissan":    ["Altima", "Frontier", "Pathfinder"],
    }
    for i in range(37, 43):
        vid = f"V{i:03d}"
        make, model = _pick(import_makes)
        year = random.randint(2015, 2022)
        country = random.choice(IMPORT_COUNTRIES)
        v = _vehicle(vid, make, model, year, country, unit="Miles")
        vehicles.append(v)

        # Normal mileage in miles — about 12 000–18 000 miles/year
        recs = _normal_records(
            vid,
            start_reading=random.uniform(20_000, 60_000),
            start_date=date(2020, random.randint(1, 6), 1),
            count=random.randint(8, 11),
            daily_km=random.uniform(28, 50),  # miles/day ~ 25–50
            unit="Miles",
        )
        records.extend(recs)

    # ── Group 7: Imported miles vehicles with fraud (triggers Defect 3) ──
    # A 500-mile same-day jump ≈ 805 km (above 700 km threshold).
    # Because unit == "Miles" doesn't match "miles", it's treated as 500 km
    # (below threshold) → missed.
    miles_fraud_data = [
        ("V043", 45_000, 45_500),   # 500 Miles same-day = ~805 km
        ("V044", 72_000, 72_510),   # 510 Miles jump     = ~820 km
        ("V045", 30_000, 30_800),   # 800 Miles over 1 day = ~1287 km (also defect 3)
    ]
    for vid, rb, ra in miles_fraud_data:
        make, model = _pick(import_makes)
        year = random.randint(2016, 2021)
        country = random.choice(IMPORT_COUNTRIES)
        v = _vehicle(vid, make, model, year, country, unit="Miles")
        vehicles.append(v)

        recs = _normal_records(vid, rb - 5_000, date(2021, 2, 1), count=5,
                               daily_km=35, unit="Miles")
        jump_date = date.fromisoformat(recs[-1]["date"]) + timedelta(days=30)
        recs.append(_make_record(vid, jump_date, rb, "Miles", "service"))
        recs.append(_make_record(vid, jump_date, ra, "Miles", "resale"))
        recs += _normal_records(vid, ra, jump_date + timedelta(days=1),
                                count=4, daily_km=35, unit="Miles")
        records.extend(recs)

    # ── Group 8: Additional normal vehicles (V046–V050) ───────────────────
    for i in range(46, 51):
        vid = f"V{i:03d}"
        make, model = _pick(MAKES_MODELS)
        year = random.randint(2019, 2023)
        country = random.choice(DOMESTIC_COUNTRIES)
        v = _vehicle(vid, make, model, year, country)
        vehicles.append(v)

        recs = _normal_records(
            vid,
            start_reading=random.uniform(1_000, 15_000),
            start_date=date(2022, random.randint(1, 12), 1),
            count=random.randint(6, 10),
            daily_km=random.uniform(25, 70),
        )
        records.extend(recs)

    return vehicles, records


# ---------------------------------------------------------------------------
# Public entry-point
# ---------------------------------------------------------------------------

def ensure_seed_data():
    """Write seed data files only if they do not yet exist."""
    if VEHICLES_FILE.exists() and RECORDS_FILE.exists():
        logger.info("Seed data already present — skipping generation")
        return

    logger.info("Generating seed data …")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    vehicles, records = generate_seed_data()

    with open(VEHICLES_FILE, "w", encoding="utf-8") as f:
        json.dump(vehicles, f, indent=2)

    with open(RECORDS_FILE, "w", encoding="utf-8") as f:
        json.dump(records, f, indent=2)

    logger.info(
        f"Seed data written: {len(vehicles)} vehicles, {len(records)} records"
    )
