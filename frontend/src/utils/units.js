const KM_PER_MILE = 1.60934;

export function normalizeUnit(unit) {
  const value = String(unit ?? "").trim().toLowerCase();
  if (value === "mi" || value === "mile" || value === "miles") return "mi";
  return "km";
}

export function unitLabel(unit) {
  return normalizeUnit(unit) === "mi" ? "mi" : "km";
}

export function convertDistance(value, fromUnit = "km", toUnit = "km") {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;

  const source = normalizeUnit(fromUnit);
  const target = normalizeUnit(toUnit);

  if (source === target) return numeric;
  if (source === "mi" && target === "km") return numeric * KM_PER_MILE;
  return numeric / KM_PER_MILE;
}

export function formatDistance(value, {
  fromUnit = "km",
  toUnit = "km",
  decimals = 0,
  compact = false,
} = {}) {
  const converted = convertDistance(value, fromUnit, toUnit);

  if (compact && Math.abs(converted) >= 1000) {
    return `${(converted / 1000).toFixed(0)}k`;
  }

  return converted.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function convertMileageBucketLabel(label, toUnit = "km") {
  const target = normalizeUnit(toUnit);
  if (target === "km") return label;

  const trimmed = String(label ?? "").trim().toLowerCase();

  if (trimmed.includes("+")) {
    const raw = Number.parseFloat(trimmed.replace(/[^\d.]/g, ""));
    if (!Number.isFinite(raw)) return label;
    const miles = convertDistance(raw * 1000, "km", "mi");
    return `${Math.round(miles / 1000)}k+`;
  }

  const rangeMatch = trimmed.match(/(\d+(?:\.\d+)?)k\s*-\s*(\d+(?:\.\d+)?)k/);
  if (!rangeMatch) return label;

  const startKm = Number.parseFloat(rangeMatch[1]) * 1000;
  const endKm = Number.parseFloat(rangeMatch[2]) * 1000;
  const startMi = convertDistance(startKm, "km", "mi");
  const endMi = convertDistance(endKm, "km", "mi");

  return `${Math.round(startMi / 1000)}k-${Math.round(endMi / 1000)}k`;
}
