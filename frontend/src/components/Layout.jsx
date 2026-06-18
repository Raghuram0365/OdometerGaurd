import { motion } from "framer-motion";
import Sidebar from "./Sidebar.jsx";
import clsx from "clsx";
import { useDisplayUnit } from "../context/DisplayUnitContext.jsx";

const PAGE_VARIANTS = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export default function Layout({ children }) {
  const { displayUnit, setDisplayUnit } = useDisplayUnit();

  return (
    <div className="flex min-h-screen bg-surface-900">
      <Sidebar />
      <main className="flex-1 ml-64 min-h-screen overflow-y-auto">
        <div className="sticky top-0 z-20 border-b border-white/[0.06] bg-surface-900/85 backdrop-blur-xl px-8 py-3">
          <div className="flex items-center justify-end">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.03] p-1">
              <span className="px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Unit
              </span>
              {[
                ["km", "KM"],
                ["mi", "MI"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setDisplayUnit(value)}
                  className={clsx(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-all",
                    displayUnit === value
                      ? "bg-brand-600/40 text-brand-200"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                  aria-pressed={displayUnit === value}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <motion.div
          key={window.location.pathname}
          variants={PAGE_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          className="p-8"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
