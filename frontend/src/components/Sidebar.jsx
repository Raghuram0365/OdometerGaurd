import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Car,
  PlusCircle,
  Search,
  BarChart3,
  Upload,
  Shield,
  Activity,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import clsx from "clsx";
import { useSystemStatus } from "../hooks/useSystemStatus.js";

const NAV_ITEMS = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/vehicles", label: "Vehicles", icon: Car },
  { path: "/investigation", label: "Investigation", icon: Search },
  { path: "/analytics", label: "Analytics", icon: BarChart3 },
  { path: "/upload", label: "Data Upload", icon: Upload },
];

export default function Sidebar() {
  const location = useLocation();
  const { status, isOnline, isOffline, isChecking } = useSystemStatus();

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-surface-800 border-r border-white/[0.06] flex flex-col z-40">
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-white/[0.06]">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-red-600 flex items-center justify-center flex-shrink-0">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold text-white tracking-tight">
            OdometerGuard
          </p>
          <p className="text-xs text-slate-500 font-medium">
            Fraud Detection v1.0
          </p>
        </div>
      </div>

      {/* Action Button */}
      <div className="px-3 py-3 border-b border-white/[0.06]">
        <NavLink to="/vehicles/new" className="block">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-red-600 hover:from-blue-500 hover:to-red-500 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-brand-900/30"
          >
            <PlusCircle size={18} />
            Add Vehicle
          </motion.button>
        </NavLink>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 mb-3 text-xs font-semibold text-slate-600 uppercase tracking-wider">
          Navigation
        </p>
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
          const isActive =
            path === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(path);

          return (
            <NavLink key={path} to={path}>
              <motion.div
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                className={clsx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-brand-600/20 text-brand-400 border border-brand-500/20"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
                )}
              >
                <Icon
                  className={clsx(
                    "w-4.5 h-4.5",
                    isActive ? "text-brand-400" : "text-slate-500"
                  )}
                  size={18}
                />
                {label}
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-400"
                  />
                )}
              </motion.div>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-white/[0.06]">
        <div className={clsx(
          "flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-all",
          isOnline && "bg-emerald-500/10 border border-emerald-500/20",
          isOffline && "bg-red-500/10 border border-red-500/20",
          isChecking && "bg-amber-500/10 border border-amber-500/20"
        )}>
          <div className={clsx(
            "w-2.5 h-2.5 rounded-full transition-all",
            isOnline && "bg-emerald-400 animate-pulse",
            isOffline && "bg-red-400",
            isChecking && "bg-amber-400 animate-pulse"
          )} />
          <div className="flex-1">
            <p className={clsx(
              "text-xs font-medium transition-colors",
              isOnline && "text-emerald-300",
              isOffline && "text-red-300",
              isChecking && "text-amber-300"
            )}>
              {isOnline ? "System Online" : isOffline ? "System Offline" : "Checking Status..."}
            </p>
            <p className={clsx(
              "text-xs transition-colors",
              isOnline && "text-emerald-600",
              isOffline && "text-red-600",
              isChecking && "text-amber-600"
            )}>
              {isOnline ? "API connected" : isOffline ? "API unreachable" : "Connecting..."}
            </p>
          </div>
          {isOnline && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="ml-auto"
            >
              <CheckCircle2 size={16} className="text-emerald-400" />
            </motion.div>
          )}
          {isOffline && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="ml-auto"
            >
              <AlertCircle size={16} className="text-red-400" />
            </motion.div>
          )}
          {isChecking && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="ml-auto"
            >
              <Activity size={16} className="text-amber-400" />
            </motion.div>
          )}
        </div>
      </div>
    </aside>
  );
}
