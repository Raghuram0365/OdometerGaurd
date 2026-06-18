import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Car,
  LayoutList,
  GitBranch,
  BarChart3,
  PlusCircle,
} from "lucide-react";
import { useVehicles, useVehicle } from "../hooks/useVehicles.js";
import AlertCard from "../components/AlertCard.jsx";
import FraudIndicator from "../components/FraudIndicator.jsx";
import { OdometerAreaChart } from "../components/OdometerChart.jsx";
import {
  TableRowSkeleton,
  AlertSkeleton,
  ChartSkeleton,
} from "../components/LoadingSkeleton.jsx";
import VehicleTable from "../components/VehicleTable.jsx";
import clsx from "clsx";
import { useDisplayUnit } from "../context/DisplayUnitContext.jsx";
import { formatDistance, unitLabel } from "../utils/units.js";

const SOURCE_COLORS = {
  service: "text-brand-400",
  inspection: "text-orange-400",
  insurance: "text-amber-400",
  resale: "text-orange-400",
  fleet: "text-emerald-400",
};

function RecordTable({ records, displayUnit }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/[0.06]">
            {["Date", "Reading", "Unit", "Source", "Notes"].map((h) => (
              <th
                key={h}
                className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((r, i) => (
            <motion.tr
              key={r.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.02 }}
              className="border-b border-white/[0.04] hover:bg-white/[0.02]"
            >
              <td className="px-4 py-2.5 font-mono text-sm text-slate-300">
                {r.date}
              </td>
              <td className="px-4 py-2.5 font-mono font-semibold text-white">
                {formatDistance(r.reading, {
                  fromUnit: r.unit,
                  toUnit: displayUnit,
                })}
              </td>
              <td className="px-4 py-2.5 text-slate-400 text-xs uppercase">
                {unitLabel(displayUnit)}
              </td>
              <td
                className={clsx(
                  "px-4 py-2.5 text-xs font-medium capitalize",
                  SOURCE_COLORS[r.source] ?? "text-slate-400"
                )}
              >
                {r.source}
              </td>
              <td className="px-4 py-2.5 text-xs text-slate-500">
                {r.notes ?? "—"}
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Timeline({ records, displayUnit }) {
  return (
    <div className="relative pl-6">
      <div className="absolute left-2.5 top-0 bottom-0 w-px bg-white/[0.08]" />
      <div className="space-y-4">
        {records.map((r, i) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="relative"
          >
            <div className="absolute -left-4 top-1.5 w-2 h-2 rounded-full bg-brand-500 ring-2 ring-brand-500/20" />
            <div className="glass-card p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 font-mono mb-0.5">
                    {r.date}
                  </p>
                  <p className="text-lg font-bold text-white tabular-nums">
                    {formatDistance(r.reading, {
                      fromUnit: r.unit,
                      toUnit: displayUnit,
                    })}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      {unitLabel(displayUnit)}
                    </span>
                  </p>
                </div>
                <span
                  className={clsx(
                    "text-xs font-medium capitalize px-2 py-0.5 rounded-full bg-white/[0.05]",
                    SOURCE_COLORS[r.source]
                  )}
                >
                  {r.source}
                </span>
              </div>
              {r.notes && (
                <p className="text-xs text-slate-500 mt-1.5">{r.notes}</p>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default function VehicleDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [view, setView] = useState("table"); // table | timeline | chart

  const { data: vehicles = [], isLoading: listLoading } = useVehicles();
  const { data: vehicle, isLoading: detailLoading } = useVehicle(id);
  const { displayUnit } = useDisplayUnit();

  if (!id) {
    return (
      <div>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Vehicle Fleet
              </h1>
              <p className="text-slate-500 mt-1 text-sm">
                Select a vehicle to investigate its odometer history
              </p>
            </div>
            <button
              className="btn-primary"
              onClick={() => navigate("/vehicles/new")}
            >
              <PlusCircle size={16} />
              Add Vehicle
            </button>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <VehicleTable vehicles={vehicles} loading={listLoading} />
        </motion.div>
      </div>
    );
  }

  if (detailLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-white/[0.05] rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card p-6 lg:col-span-2 space-y-4">
            <ChartSkeleton height={220} />
            <TableRowSkeleton rows={6} />
          </div>
          <div className="space-y-4">
            <div className="glass-card p-6">
              <ChartSkeleton height={100} />
            </div>
            <AlertSkeleton count={3} />
          </div>
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="glass-card p-12 text-center">
        <Car className="w-12 h-12 text-slate-600 mx-auto mb-3" />
        <p className="text-slate-400 font-medium">Vehicle not found</p>
        <button
          onClick={() => navigate("/vehicles")}
          className="btn-secondary mt-4"
        >
          Back to fleet
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Back + Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <button
          onClick={() => navigate("/vehicles")}
          className="flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-4 transition-colors"
        >
          <ArrowLeft size={16} /> Back to fleet
        </button>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {vehicle.year} {vehicle.make} {vehicle.model}
            </h1>
            <p className="text-slate-500 font-mono text-sm mt-0.5">
              {vehicle.vin} · {vehicle.id}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 bg-white/[0.05] px-3 py-1.5 rounded-full border border-white/[0.08]">
              {vehicle.country_of_origin}
            </span>
            <span className="text-xs text-slate-400 bg-white/[0.05] px-3 py-1.5 rounded-full border border-white/[0.08] capitalize">
              {vehicle.owner_type}
            </span>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Chart */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-6"
          >
            <p className="section-title mb-4">Odometer Progression</p>
            <OdometerAreaChart records={vehicle.records} />
          </motion.div>

          {/* Record history */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <p className="section-title">
                History ({vehicle.records.length} records)
              </p>
              <div className="flex gap-1 bg-white/[0.04] rounded-lg p-1">
                {[
                  { key: "table", icon: LayoutList },
                  { key: "timeline", icon: GitBranch },
                  { key: "chart", icon: BarChart3 },
                ].map(({ key, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setView(key)}
                    className={clsx(
                      "p-1.5 rounded-md transition-all",
                      view === key
                        ? "bg-brand-600/30 text-brand-400"
                        : "text-slate-500 hover:text-slate-300"
                    )}
                  >
                    <Icon size={15} />
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {view === "table" && (
                  <RecordTable records={vehicle.records} displayUnit={displayUnit} />
                )}
                {view === "timeline" && (
                  <Timeline records={vehicle.records} displayUnit={displayUnit} />
                )}
                {view === "chart" && (
                  <OdometerAreaChart records={vehicle.records} />
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Risk score */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="glass-card p-6"
          >
            <p className="section-title mb-4">Fraud Risk Assessment</p>
            <FraudIndicator score={vehicle.risk_score} animated />
            {vehicle.analysis_notes.length > 0 && (
              <ul className="mt-4 space-y-1.5">
                {vehicle.analysis_notes.map((note, i) => (
                  <li key={i} className="text-xs text-slate-400 flex gap-2">
                    <span className="text-red-400 flex-shrink-0">!</span>
                    {note}
                  </li>
                ))}
              </ul>
            )}
          </motion.div>

          {/* Vehicle info */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="glass-card p-6"
          >
            <p className="section-title mb-4">Vehicle Information</p>
            <dl className="space-y-3">
              {[
                ["VIN", vehicle.vin],
                ["Make", vehicle.make],
                ["Model", vehicle.model],
                ["Year", vehicle.year],
                ["Color", vehicle.color ?? "—"],
                ["Country", vehicle.country_of_origin],
                  ["Display Unit", unitLabel(displayUnit)],
                ["Owner", vehicle.owner_type],
                  [
                    "Total Distance",
                    `${formatDistance(vehicle.total_distance_km, {
                      fromUnit: "km",
                      toUnit: displayUnit,
                    })} ${unitLabel(displayUnit)}`,
                  ],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between items-center">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="text-xs font-medium text-slate-300 font-mono text-right max-w-[60%] truncate">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.div>

          {/* Alerts */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
          >
            <p className="section-title mb-3 px-1">
              Detected Alerts
              {vehicle.alerts.length > 0 && (
                <span className="ml-2 text-xs font-normal text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full">
                  {vehicle.alerts.length}
                </span>
              )}
            </p>
            {vehicle.alerts.length === 0 ? (
              <div className="glass-card p-6 text-center">
                <p className="text-sm text-slate-500">No anomalies detected</p>
              </div>
            ) : (
              <div className="space-y-2">
                {vehicle.alerts.map((a, i) => (
                  <AlertCard key={a.id} alert={a} delay={i * 0.05} />
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
