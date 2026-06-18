import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import clsx from "clsx";

function useCountUp(target, duration = 1200) {
  const [value, setValue] = useState(0);
  const frameRef = useRef(null);

  useEffect(() => {
    if (target === 0) {
      setValue(0);
      return;
    }
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      setValue(Math.floor(progress * target));
      if (progress < 1) frameRef.current = requestAnimationFrame(step);
      else setValue(target);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameRef.current);
  }, [target, duration]);

  return value;
}

export default function StatCard({
  label,
  value = 0,
  icon: Icon,
  color = "brand",
  suffix = "",
  trend,
  delay = 0,
  formatter,
}) {
  const animated = useCountUp(
    typeof value === "number" ? Math.round(value) : 0
  );
  const display = formatter ? formatter(value) : animated.toLocaleString();

  const colorMap = {
    brand: {
      bg: "from-brand-500/20 to-brand-600/10",
      icon: "text-brand-400",
      ring: "bg-brand-500/10",
    },
    cyan: {
      bg: "from-orange-500/20 to-orange-600/10",
      icon: "text-orange-400",
      ring: "bg-orange-500/10",
    },
    red: {
      bg: "from-red-500/20 to-red-600/10",
      icon: "text-red-400",
      ring: "bg-red-500/10",
    },
    amber: {
      bg: "from-amber-500/20 to-amber-600/10",
      icon: "text-amber-400",
      ring: "bg-amber-500/10",
    },
    emerald: {
      bg: "from-emerald-500/20 to-emerald-600/10",
      icon: "text-emerald-400",
      ring: "bg-emerald-500/10",
    },
  };
  const c = colorMap[color] || colorMap.brand;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="glass-card-hover p-6 relative overflow-hidden"
    >
      {/* Gradient glow */}
      <div
        className={clsx(
          "absolute inset-0 bg-gradient-to-br opacity-40 pointer-events-none rounded-2xl",
          c.bg
        )}
      />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="stat-label mb-2">{label}</p>
          <div className="flex items-end gap-1">
            <span className="stat-value">
              {display}
              {suffix}
            </span>
          </div>
          {trend !== undefined && (
            <p
              className={clsx(
                "text-xs mt-1.5 font-medium",
                trend >= 0 ? "text-red-400" : "text-emerald-400"
              )}
            >
              {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}% vs last month
            </p>
          )}
        </div>

        {Icon && (
          <div
            className={clsx(
              "w-11 h-11 rounded-xl flex items-center justify-center",
              c.ring
            )}
          >
            <Icon className={clsx("w-5 h-5", c.icon)} />
          </div>
        )}
      </div>
    </motion.div>
  );
}
