import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  ScatterChart,
  Scatter,
  ZAxis,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { useStatistics } from "../hooks/useStatistics.js";
import { useVehicles } from "../hooks/useVehicles.js";
import { useAlerts } from "../hooks/useAlerts.js";
import { AlertTrendChart } from "../components/OdometerChart.jsx";
import { ChartSkeleton } from "../components/LoadingSkeleton.jsx";
import { useDisplayUnit } from "../context/DisplayUnitContext.jsx";
import {
  convertDistance,
  convertMileageBucketLabel,
  unitLabel,
} from "../utils/units.js";

const TS = {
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

const SOURCE_COLORS = ["#6366f1", "#22d3ee", "#f59e0b", "#f97316", "#10b981"];

export default function Analytics() {
  const { displayUnit } = useDisplayUnit();
  const { data: stats, isLoading: statsLoading } = useStatistics();
  const { data: vehicles = [], isLoading: vLoading } = useVehicles();
  const { data: alerts = [], isLoading: aLoading } = useAlerts({ limit: 500 });

  // Vehicles by risk score buckets
  const riskBuckets = [
    {
      name: "0–15 Clean",
      count: vehicles.filter((v) => v.risk_score <= 15).length,
    },
    {
      name: "15–40 Medium",
      count: vehicles.filter((v) => v.risk_score > 15 && v.risk_score <= 40)
        .length,
    },
    {
      name: "40–70 High",
      count: vehicles.filter((v) => v.risk_score > 40 && v.risk_score <= 70)
        .length,
    },
    {
      name: "70+ Critical",
      count: vehicles.filter((v) => v.risk_score > 70).length,
    },
  ];

  // Alerts by type
  const alertTypeMap = {};
  alerts.forEach((a) => {
    alertTypeMap[a.alert_type] = (alertTypeMap[a.alert_type] ?? 0) + 1;
  });
  const alertTypeData = Object.entries(alertTypeMap).map(([name, value]) => ({
    name: name.replace("_", " "),
    value,
  }));

  // Average mileage by make
  const makeMap = {};
  vehicles.forEach((v) => {
    if (v.latest_reading != null) {
      if (!makeMap[v.make]) makeMap[v.make] = { total: 0, count: 0 };
      makeMap[v.make].total += convertDistance(
        v.latest_reading,
        v.primary_unit,
        displayUnit
      );
      makeMap[v.make].count += 1;
    }
  });
  const mileageByMake = Object.entries(makeMap)
    .map(([make, d]) => ({ make, avg: Math.round(d.total / d.count) }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 10);

  // Scatter: risk score vs record count
  const scatterData = vehicles
    .filter((v) => v.total_records > 0)
    .map((v) => ({
      x: v.total_records,
      y: v.risk_score,
      z: v.alert_count + 1,
    }));

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Analytics
        </h1>
        <p className="text-slate-500 mt-1 text-sm">
          Fleet-wide fraud detection metrics and risk intelligence
        </p>
      </motion.div>

      {/* Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Alert trend */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-1">Monthly Fraud Alerts</p>
          <p className="text-xs text-slate-500 mb-4">
            Detection events per month across the fleet
          </p>
          {statsLoading ? (
            <ChartSkeleton height={200} />
          ) : (
            <AlertTrendChart data={stats?.alerts_trend ?? []} />
          )}
        </motion.div>

        {/* Risk score distribution */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-1">Vehicles by Risk Score</p>
          <p className="text-xs text-slate-500 mb-4">
            Distribution of computed fraud risk scores
          </p>
          {vLoading ? (
            <ChartSkeleton height={200} />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={riskBuckets}
                margin={{ top: 5, right: 5, bottom: 5, left: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={25}
                />
                <Tooltip contentStyle={TS} formatter={(v) => [v, "Vehicles"]} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {riskBuckets.map((_, i) => (
                    <Cell
                      key={i}
                      fill={["#10b981", "#f59e0b", "#f97316", "#ef4444"][i]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Alert type breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-1">Alert Types</p>
          <p className="text-xs text-slate-500 mb-4">
            Breakdown by fraud detection category
          </p>
          {aLoading ? (
            <ChartSkeleton height={200} />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={alertTypeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={65}
                    dataKey="value"
                    paddingAngle={3}
                  >
                    {alertTypeData.map((_, i) => (
                      <Cell
                        key={i}
                        fill={SOURCE_COLORS[i % SOURCE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TS} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {alertTypeData.map((d, i) => (
                  <div
                    key={d.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{
                          background: SOURCE_COLORS[i % SOURCE_COLORS.length],
                        }}
                      />
                      <span className="text-xs text-slate-400 capitalize">
                        {d.name}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-white">
                      {d.value}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>

        {/* Avg mileage by make */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6 lg:col-span-2"
        >
          <p className="section-title mb-1">Average Mileage by Make</p>
          <p className="text-xs text-slate-500 mb-4">
            Mean odometer reading per manufacturer ({unitLabel(displayUnit)})
          </p>
          {vLoading ? (
            <ChartSkeleton height={200} />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={mileageByMake}
                layout="vertical"
                margin={{ top: 5, right: 20, bottom: 5, left: 20 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="make"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={80}
                />
                <Tooltip
                  contentStyle={TS}
                  formatter={(v) => [
                    `${v.toLocaleString()} ${unitLabel(displayUnit)}`,
                    "Avg Mileage",
                  ]}
                />
                <Bar
                  dataKey="avg"
                  fill="#6366f1"
                  radius={[0, 4, 4, 0]}
                  opacity={0.85}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mileage distribution */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-1">Fleet Mileage Distribution</p>
          <p className="text-xs text-slate-500 mb-4">
            Number of vehicles in each mileage bracket
          </p>
          {statsLoading ? (
            <ChartSkeleton height={180} />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={Object.entries(stats?.mileage_distribution ?? {}).map(
                  ([name, value]) => ({
                    name: convertMileageBucketLabel(name, displayUnit),
                    value,
                  })
                )}
                margin={{ top: 5, right: 5, bottom: 5, left: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                />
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
                <Tooltip contentStyle={TS} formatter={(v) => [v, "Vehicles"]} />
                <Bar
                  dataKey="value"
                  fill="#22d3ee"
                  radius={[4, 4, 0, 0]}
                  opacity={0.85}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Risk score vs record count scatter */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <p className="section-title mb-1">Risk Score vs Record Count</p>
          <p className="text-xs text-slate-500 mb-4">
            Each bubble is one vehicle · size = alert count
          </p>
          {vLoading ? (
            <ChartSkeleton height={180} />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <ScatterChart margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                />
                <XAxis
                  dataKey="x"
                  name="Records"
                  type="number"
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  label={{
                    value: "Records",
                    position: "insideBottom",
                    offset: -2,
                    fill: "#64748b",
                    fontSize: 10,
                  }}
                />
                <YAxis
                  dataKey="y"
                  name="Risk Score"
                  type="number"
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={30}
                />
                <ZAxis dataKey="z" range={[30, 200]} />
                <Tooltip
                  contentStyle={TS}
                  formatter={(v, name) => [v, name]}
                  cursor={{ strokeDasharray: "3 3", stroke: "#64748b" }}
                />
                <Scatter data={scatterData} fill="#6366f1" opacity={0.7} />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </motion.div>
      </div>
    </div>
  );
}
