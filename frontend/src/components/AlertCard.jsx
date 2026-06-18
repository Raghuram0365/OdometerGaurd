import { motion } from "framer-motion";
import { AlertTriangle, TrendingDown, Zap, GitBranch } from "lucide-react";
import clsx from "clsx";
import { useDisplayUnit } from "../context/DisplayUnitContext.jsx";
import { convertDistance, formatDistance, unitLabel } from "../utils/units.js";

const TYPE_CONFIG = {
  rollback: {
    icon: TrendingDown,
    label: "Odometer Rollback",
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
  },
  mileage_jump: {
    icon: Zap,
    label: "Mileage Jump",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/20",
  },
  unit_inconsistency: {
    icon: GitBranch,
    label: "Unit Inconsistency",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
  },
  sequence_anomaly: {
    icon: AlertTriangle,
    label: "Sequence Anomaly",
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
  },
};

const SEVERITY_BADGE = {
  critical: "badge-critical",
  high: "badge-high",
  medium: "badge-medium",
  low: "badge-low",
};

export default function AlertCard({ alert, delay = 0 }) {
  const cfg = TYPE_CONFIG[alert.alert_type] || TYPE_CONFIG.sequence_anomaly;
  const Icon = cfg.icon;
  const { displayUnit } = useDisplayUnit();

  const before =
    alert.reading_before != null
      ? formatDistance(alert.reading_before, {
          fromUnit: "km",
          toUnit: displayUnit,
        })
      : null;
  const after =
    alert.reading_after != null
      ? formatDistance(alert.reading_after, {
          fromUnit: "km",
          toUnit: displayUnit,
        })
      : null;

  const description =
    alert.alert_type === "rollback" && before && after
      ? `Odometer decreased from ${before} ${unitLabel(displayUnit)} to ${after} ${unitLabel(displayUnit)}`
      : alert.description;

  const convertedDailyRate =
    alert.daily_rate_km != null
      ? convertDistance(alert.daily_rate_km, "km", displayUnit)
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay }}
      className={clsx(
        "glass-card p-4 border transition-all duration-200",
        cfg.border,
        "hover:bg-white/[0.07] cursor-default"
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={clsx(
            "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
            cfg.bg
          )}
        >
          <Icon className={clsx("w-4.5 h-4.5", cfg.color)} size={18} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-sm font-semibold text-white">
              {cfg.label}
            </span>
            <span className={SEVERITY_BADGE[alert.severity] || "badge-medium"}>
              {alert.severity}
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">{description}</p>

          <div className="flex items-center gap-3 mt-2">
            <span className="text-xs font-mono text-slate-500">
              {alert.vehicle_id}
            </span>
            <span className="text-xs text-slate-600">·</span>
            <span className="text-xs text-slate-500">{alert.detected_at}</span>
            {convertedDailyRate != null && (
              <>
                <span className="text-xs text-slate-600">·</span>
                <span className="text-xs text-orange-400 font-mono">
                  {convertedDailyRate.toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })} {unitLabel(displayUnit)}/day
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
