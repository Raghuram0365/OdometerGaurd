import { motion } from "framer-motion";
import {
  Car,
  FileWarning,
  ShieldAlert,
  Activity,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useStatistics } from "../hooks/useStatistics.js";
import { useAlerts } from "../hooks/useAlerts.js";
import { useVehicles } from "../hooks/useVehicles.js";
import StatCard from "../components/StatCard.jsx";
import AlertCard from "../components/AlertCard.jsx";
import { AlertTrendChart } from "../components/OdometerChart.jsx";
import {
  CardSkeleton,
  ChartSkeleton,
  AlertSkeleton,
} from "../components/LoadingSkeleton.jsx";
import { useDisplayUnit } from "../context/DisplayUnitContext.jsx";
import {
  convertDistance,
  convertMileageBucketLabel,
  unitLabel,
} from "../utils/units.js";

const TOOLTIP_STYLE = {
  backgroundColor: "rgba(13,13,30,0.95)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "12px",
  padding: "10px 14px",
  color: "#f1f5f9",
  fontSize: "12px",
};

const RISK_COLORS = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#10b981",
};

const CONTAINER = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const ITEM = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function Dashboard() {
  const { displayUnit } = useDisplayUnit();
  const { data: stats, isLoading: statsLoading } = useStatistics();
  const { data: alerts = [], isLoading: alertsLoading } = useAlerts({
    limit: 8,
  });
  const { data: vehicles = [], isLoading: vehiclesLoading } = useVehicles();

  const topRisk = [...vehicles]
    .sort((a, b) => b.risk_score - a.risk_score)
    .slice(0, 5);

  const riskPieData = stats?.risk_distribution
    ? Object.entries(stats.risk_distribution).map(([name, value]) => ({
        name,
        value,
      }))
    : [];

  const mileageData = stats?.mileage_distribution
    ? Object.entries(stats.mileage_distribution).map(([name, value]) => ({
        name: convertMileageBucketLabel(name, displayUnit),
        value,
      }))
    : [];

  const avgMileageInDisplayUnit = convertDistance(
    stats?.average_mileage ?? 0,
    "km",
    displayUnit
  );

  return (
    <div className="min-h-screen">
      {/* Header with gradient background */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10 p-8 rounded-2xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-sm"
      >
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
              Fleet Intelligence Hub
            </h1>
            <p className="text-slate-300 text-base max-w-2xl">
              Real-time odometer anomaly detection and fraud analysis across your vehicle fleet. Monitor suspicious patterns and protect against tampering.
            </p>
          </div>
          <div className="hidden sm:block relative w-24 h-24 flex-shrink-0">
            {/* Center logo */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-red-600 flex items-center justify-center">
                <ShieldAlert size={36} className="text-white" />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* KPI Cards */}
      <motion.div
        variants={CONTAINER}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-10"
      >
        {statsLoading ? (
          Array.from({ length: 5 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            <motion.div variants={ITEM}>
              <StatCard
                label="Total Vehicles"
                value={stats?.total_vehicles ?? 0}
                icon={Car}
                color="brand"
                delay={0}
              />
            </motion.div>
            <motion.div variants={ITEM}>
              <StatCard
                label="Total Records"
                value={stats?.total_records ?? 0}
                icon={Activity}
                color="red"
                delay={0.05}
              />
            </motion.div>
            <motion.div variants={ITEM}>
              <StatCard
                label="Suspicious Vehicles"
                value={stats?.suspicious_vehicles ?? 0}
                icon={ShieldAlert}
                color="amber"
                delay={0.1}
              />
            </motion.div>
            <motion.div variants={ITEM}>
              <StatCard
                label="Fraud Alerts"
                value={stats?.fraud_alerts ?? 0}
                icon={FileWarning}
                color="red"
                delay={0.15}
              />
            </motion.div>
            <motion.div variants={ITEM}>
              <StatCard
                label="Avg Mileage"
                value={avgMileageInDisplayUnit}
                icon={TrendingUp}
                color="emerald"
                delay={0.2}
                suffix={` ${unitLabel(displayUnit)}`}
                formatter={(v) =>
                  v >= 1_000 ? `${(v / 1_000).toFixed(0)}k` : v.toFixed(0)
                }
              />
            </motion.div>
          </>
        )}
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Alerts Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="glass-card p-6 lg:col-span-2 hover:border-brand-500/30"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="section-title mb-1 text-brand-300">Fraud Alert Trend</p>
              <p className="text-xs text-slate-500">
                Monthly fraud alerts detected across all vehicles
              </p>
            </div>
            <div className="p-2 rounded-lg bg-brand-500/10 border border-brand-500/20">
              <FileWarning size={20} className="text-brand-400" />
            </div>
          </div>
          {statsLoading ? (
            <ChartSkeleton height={200} />
          ) : (
            <AlertTrendChart data={stats?.alerts_trend ?? []} />
          )}
        </motion.div>

        {/* Risk Distribution Pie */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-1">Risk Distribution</p>
          <p className="text-xs text-slate-500 mb-4">
            Vehicle risk level breakdown
          </p>
          {statsLoading ? (
            <ChartSkeleton height={200} />
          ) : (
            <div>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={riskPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    dataKey="value"
                    paddingAngle={3}
                  >
                    {riskPieData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={RISK_COLORS[entry.name] ?? "#64748b"}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {riskPieData.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-1.5">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ background: RISK_COLORS[entry.name] }}
                    />
                    <span className="text-xs text-slate-400 capitalize">
                      {entry.name}
                    </span>
                    <span className="text-xs font-semibold text-white ml-auto">
                      {entry.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Mileage Distribution + Top Risk + Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Mileage Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-1">Mileage Distribution</p>
          <p className="text-xs text-slate-500 mb-4">
            Fleet mileage spread ({unitLabel(displayUnit)})
          </p>
          {statsLoading ? (
            <ChartSkeleton height={180} />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={mileageData}
                margin={{ top: 5, right: 5, bottom: 5, left: 0 }}
              >
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={25}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="value"
                  fill="#6366f1"
                  radius={[4, 4, 0, 0]}
                  opacity={0.85}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Top Risk Vehicles */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-4">Highest Risk Vehicles</p>
          {vehiclesLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-10 rounded-lg bg-white/[0.03] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {topRisk.map((v, i) => (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 + 0.4 }}
                  className="flex items-center gap-3"
                >
                  <span className="w-5 text-xs text-slate-600 font-mono">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {v.make} {v.model}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">{v.id}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-red-500"
                        style={{ width: `${v.risk_score}%` }}
                      />
                    </div>
                    <span className="text-xs text-red-400 font-semibold tabular-nums w-8 text-right">
                      {v.risk_score.toFixed(0)}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Recent Alerts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-4">Recent Alerts</p>
          {alertsLoading ? (
            <AlertSkeleton count={4} />
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {alerts.slice(0, 6).map((a, i) => (
                <AlertCard key={a.id} alert={a} delay={i * 0.04} />
              ))}
              {alerts.length === 0 && (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No alerts detected
                </p>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
