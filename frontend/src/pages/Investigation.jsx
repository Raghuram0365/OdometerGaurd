import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Search, Filter, ChevronRight, ShieldAlert } from "lucide-react";
import { useVehicles } from "../hooks/useVehicles.js";
import { useAlerts } from "../hooks/useAlerts.js";
import AlertCard from "../components/AlertCard.jsx";
import FraudIndicator from "../components/FraudIndicator.jsx";
import {
  AlertSkeleton,
  TableRowSkeleton,
} from "../components/LoadingSkeleton.jsx";
import clsx from "clsx";

const RISK_LEVELS = ["all", "critical", "high", "medium", "low"];
const ALERT_TYPES = [
  "all",
  "rollback",
  "mileage_jump",
  "unit_inconsistency",
  "sequence_anomaly",
];

export default function Investigation() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("vehicles"); // vehicles | alerts

  const { data: vehicles = [], isLoading: vehiclesLoading } = useVehicles(
    riskFilter !== "all" ? riskFilter : undefined
  );
  const { data: alerts = [], isLoading: alertsLoading } = useAlerts(
    typeFilter !== "all" ? { alert_type: typeFilter } : {}
  );

  const filteredVehicles = vehicles.filter((v) => {
    const q = search.toLowerCase();
    return (
      !q ||
      v.id.toLowerCase().includes(q) ||
      v.vin.toLowerCase().includes(q) ||
      v.make.toLowerCase().includes(q) ||
      v.model.toLowerCase().includes(q)
    );
  });

  const filteredAlerts = alerts.filter((a) => {
    const q = search.toLowerCase();
    return (
      !q ||
      a.vehicle_id.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q)
    );
  });

  const suspiciousVehicles = vehicles.filter((v) =>
    ["high", "critical"].includes(v.risk_level)
  );

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Investigation Center
        </h1>
        <p className="text-slate-500 mt-1 text-sm">
          Drill into fraud alerts and high-risk vehicles for in-depth analysis
        </p>
      </motion.div>

      {/* Summary banners */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6"
      >
        {[
          {
            label: "Critical Vehicles",
            count: vehicles.filter((v) => v.risk_level === "critical").length,
            color: "text-red-400 bg-red-500/10",
          },
          {
            label: "High Risk",
            count: vehicles.filter((v) => v.risk_level === "high").length,
            color: "text-orange-400 bg-orange-500/10",
          },
          {
            label: "Total Alerts",
            count: alerts.length,
            color: "text-amber-400 bg-amber-500/10",
          },
        ].map(({ label, count, color }) => (
          <div key={label} className="glass-card p-4 flex items-center gap-3">
            <ShieldAlert className={clsx("w-5 h-5", color.split(" ")[0])} />
            <div>
              <p className="text-xs text-slate-500">{label}</p>
              <p className="text-xl font-bold text-white">{count}</p>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Controls */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="glass-card p-4 mb-6"
      >
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="text"
              placeholder="Search vehicles or alerts…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter size={14} className="text-slate-500" />
            <span className="text-xs text-slate-500">Risk:</span>
            {RISK_LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => setRiskFilter(l)}
                className={clsx(
                  "px-2.5 py-1 text-xs rounded-lg font-medium transition-all capitalize",
                  riskFilter === l
                    ? "bg-brand-600/30 text-brand-400 border border-brand-500/30"
                    : "text-slate-500 hover:text-slate-300"
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/[0.04] rounded-xl p-1 mb-6 w-fit">
        {[
          { key: "vehicles", label: `Vehicles (${filteredVehicles.length})` },
          { key: "alerts", label: `Alerts (${filteredAlerts.length})` },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              activeTab === key
                ? "bg-brand-600/30 text-brand-400"
                : "text-slate-400 hover:text-white"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Vehicle list tab */}
      {activeTab === "vehicles" && (
        <motion.div
          key="vehicles"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-6"
        >
          {vehiclesLoading ? (
            <TableRowSkeleton rows={8} />
          ) : (
            <div className="space-y-2">
              {filteredVehicles.map((v, i) => (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.025 }}
                  onClick={() => navigate(`/vehicles/${v.id}`)}
                  className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] cursor-pointer transition-all group border border-transparent hover:border-white/[0.08]"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/[0.05] flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-mono text-slate-400">
                      {v.id}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white text-sm">
                      {v.make} {v.model}{" "}
                      <span className="text-slate-500 font-normal">
                        ({v.year})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 font-mono">{v.vin}</p>
                  </div>
                  <div className="w-32">
                    <FraudIndicator score={v.risk_score} compact />
                  </div>
                  {v.alert_count > 0 && (
                    <span className="w-6 h-6 rounded-full bg-red-500/20 text-red-400 text-xs font-bold flex items-center justify-center">
                      {v.alert_count}
                    </span>
                  )}
                  <ChevronRight
                    size={16}
                    className="text-slate-600 group-hover:text-brand-400 transition-colors flex-shrink-0"
                  />
                </motion.div>
              ))}
              {filteredVehicles.length === 0 && (
                <p className="text-center text-slate-500 py-12">
                  No vehicles match your filters
                </p>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* Alerts tab */}
      {activeTab === "alerts" && (
        <motion.div
          key="alerts"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="flex gap-2 mb-4 flex-wrap">
            {ALERT_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={clsx(
                  "px-3 py-1 text-xs rounded-full font-medium transition-all capitalize",
                  typeFilter === t
                    ? "bg-brand-600/30 text-brand-400 border border-brand-500/30"
                    : "text-slate-500 hover:text-slate-300 bg-white/[0.04]"
                )}
              >
                {t.replace("_", " ")}
              </button>
            ))}
          </div>

          {alertsLoading ? (
            <AlertSkeleton count={8} />
          ) : (
            <div className="space-y-3">
              {filteredAlerts.map((a, i) => (
                <div
                  key={a.id}
                  onClick={() => navigate(`/vehicles/${a.vehicle_id}`)}
                  className="cursor-pointer"
                >
                  <AlertCard alert={a} delay={i * 0.03} />
                </div>
              ))}
              {filteredAlerts.length === 0 && (
                <div className="glass-card p-12 text-center">
                  <p className="text-slate-500">No alerts match your filters</p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
