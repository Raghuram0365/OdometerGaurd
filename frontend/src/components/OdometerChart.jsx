import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useDisplayUnit } from "../context/DisplayUnitContext.jsx";
import { convertDistance, unitLabel } from "../utils/units.js";

const TOOLTIP_STYLE = {
  backgroundColor: "rgba(13,13,30,0.95)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "12px",
  padding: "10px 14px",
  color: "#f1f5f9",
  fontSize: "12px",
};

function formatReading(v) {
  return v >= 1_000 ? `${(v / 1_000).toFixed(0)}k` : v;
}

export function OdometerAreaChart({ records = [] }) {
  const { displayUnit } = useDisplayUnit();

  const data = records.map((r) => ({
    date: r.date,
    reading: convertDistance(r.reading, r.unit, displayUnit),
    source: r.source,
    unit: unitLabel(displayUnit),
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
        <defs>
          <linearGradient id="odomGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="date"
          tick={{ fill: "#64748b", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tickFormatter={formatReading}
          tick={{ fill: "#64748b", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={45}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(v, _, props) => [
            `${v.toLocaleString()} ${props.payload.unit}`,
            "Reading",
          ]}
          labelFormatter={(l) => `Date: ${l}`}
        />
        <Area
          type="monotone"
          dataKey="reading"
          stroke="#6366f1"
          strokeWidth={2}
          fill="url(#odomGrad)"
          dot={{ fill: "#6366f1", strokeWidth: 0, r: 3 }}
          activeDot={{ r: 5, fill: "#818cf8" }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function AlertTrendChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
        <defs>
          <linearGradient id="alertGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="month"
          tick={{ fill: "#64748b", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fill: "#64748b", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={30}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(v) => [v, "Alerts"]}
        />
        <Area
          type="monotone"
          dataKey="count"
          stroke="#ef4444"
          strokeWidth={2}
          fill="url(#alertGrad)"
          dot={{ fill: "#ef4444", strokeWidth: 0, r: 3 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
