import { motion } from "framer-motion";
import clsx from "clsx";

function getRiskMeta(score) {
  if (score >= 70)
    return {
      level: "critical",
      label: "Critical",
      color: "text-red-400",
      bar: "bg-red-500",
      bg: "bg-red-500/10",
    };
  if (score >= 40)
    return {
      level: "high",
      label: "High",
      color: "text-orange-400",
      bar: "bg-orange-500",
      bg: "bg-orange-500/10",
    };
  if (score >= 15)
    return {
      level: "medium",
      label: "Medium",
      color: "text-amber-400",
      bar: "bg-amber-500",
      bg: "bg-amber-500/10",
    };
  return {
    level: "low",
    label: "Clean",
    color: "text-emerald-400",
    bar: "bg-emerald-500",
    bg: "bg-emerald-500/10",
  };
}

export default function FraudIndicator({
  score = 0,
  compact = false,
  animated = true,
}) {
  const meta = getRiskMeta(score);
  const pct = Math.min(100, score);

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 max-w-[80px] h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
          <motion.div
            className={clsx("h-full rounded-full", meta.bar)}
            initial={animated ? { width: 0 } : { width: `${pct}%` }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
        <span
          className={clsx("text-xs font-semibold tabular-nums", meta.color)}
        >
          {score.toFixed(0)}
        </span>
      </div>
    );
  }

  return (
    <div className={clsx("p-4 rounded-xl", meta.bg)}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-slate-300">
          Fraud Risk Score
        </span>
        <span className={clsx("text-2xl font-bold tabular-nums", meta.color)}>
          {score.toFixed(1)}
        </span>
      </div>

      <div className="h-2 bg-white/[0.08] rounded-full overflow-hidden mb-2">
        <motion.div
          className={clsx("h-full rounded-full", meta.bar)}
          initial={animated ? { width: 0 } : { width: `${pct}%` }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1.0, ease: "easeOut", delay: 0.2 }}
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500">0 — Clean</span>
        <span
          className={clsx(
            "text-xs font-semibold uppercase tracking-wide",
            meta.color
          )}
        >
          {meta.label}
        </span>
        <span className="text-xs text-slate-500">100 — Critical</span>
      </div>
    </div>
  );
}
