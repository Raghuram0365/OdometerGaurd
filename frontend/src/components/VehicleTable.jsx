import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ChevronUp, ChevronDown, ChevronRight } from "lucide-react";
import clsx from "clsx";
import FraudIndicator from "./FraudIndicator.jsx";
import { useDisplayUnit } from "../context/DisplayUnitContext.jsx";
import { formatDistance, unitLabel } from "../utils/units.js";

function SortIcon({ field, current, direction }) {
  if (current !== field)
    return <ChevronUp className="w-3.5 h-3.5 text-slate-600" />;
  return direction === "asc" ? (
    <ChevronUp className="w-3.5 h-3.5 text-brand-400" />
  ) : (
    <ChevronDown className="w-3.5 h-3.5 text-brand-400" />
  );
}

const HEADERS = [
  { key: "id", label: "ID" },
  { key: "make", label: "Make / Model" },
  { key: "year", label: "Year" },
  { key: "latest_reading", label: "Latest Reading" },
  { key: "total_records", label: "Records" },
  { key: "risk_score", label: "Risk Score" },
  { key: "alert_count", label: "Alerts" },
];

export default function VehicleTable({ vehicles = [], loading = false }) {
  const navigate = useNavigate();
  const { displayUnit } = useDisplayUnit();
  const [sortField, setSortField] = useState("risk_score");
  const [sortDir, setSortDir] = useState("desc");

  const handleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const sorted = [...vehicles].sort((a, b) => {
    const va = a[sortField] ?? 0;
    const vb = b[sortField] ?? 0;
    const cmp = typeof va === "string" ? va.localeCompare(vb) : va - vb;
    return sortDir === "asc" ? cmp : -cmp;
  });

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-14 rounded-xl bg-white/[0.03] animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/[0.06]">
            {HEADERS.map(({ key, label }) => (
              <th
                key={key}
                onClick={() => handleSort(key)}
                className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer select-none hover:text-slate-300 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  {label}
                  <SortIcon
                    field={key}
                    current={sortField}
                    direction={sortDir}
                  />
                </span>
              </th>
            ))}
            <th className="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody>
          <AnimatePresence>
            {sorted.map((v, i) => (
              <motion.tr
                key={v.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
                onClick={() => navigate(`/vehicles/${v.id}`)}
                className="border-b border-white/[0.04] hover:bg-white/[0.03] cursor-pointer transition-colors group"
              >
                <td className="px-4 py-3 font-mono text-xs text-slate-400">
                  {v.id}
                </td>
                <td className="px-4 py-3">
                  <div>
                    <p className="font-semibold text-white">
                      {v.make} {v.model}
                    </p>
                    <p className="text-xs text-slate-500">{v.vin}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-300">{v.year}</td>
                <td className="px-4 py-3 font-mono text-slate-300">
                  {v.latest_reading != null
                    ? `${formatDistance(v.latest_reading, {
                        fromUnit: v.primary_unit,
                        toUnit: displayUnit,
                      })} ${unitLabel(displayUnit)}`
                    : "—"}
                </td>
                <td className="px-4 py-3 text-slate-400">{v.total_records}</td>
                <td className="px-4 py-3">
                  <FraudIndicator score={v.risk_score} compact />
                </td>
                <td className="px-4 py-3">
                  {v.alert_count > 0 ? (
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500/20 text-red-400 text-xs font-bold">
                      {v.alert_count}
                    </span>
                  ) : (
                    <span className="text-slate-600">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-brand-400 transition-colors" />
                </td>
              </motion.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>

      {sorted.length === 0 && (
        <div className="py-16 text-center text-slate-500">
          No vehicles found
        </div>
      )}
    </div>
  );
}
