import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Car, PlusCircle, CheckCircle, XCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createVehicle } from "../services/api.js";

const INITIAL_FORM = {
  vin: "",
  make: "",
  model: "",
  year: new Date().getFullYear(),
  country_of_origin: "",
  primary_unit: "km",
  color: "",
  owner_type: "private",
};

export default function AddVehicle() {
  const [form, setForm] = useState(INITIAL_FORM);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: createVehicle,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      queryClient.invalidateQueries({ queryKey: ["statistics"] });
      setTimeout(() => navigate(`/vehicles/${created.id}`), 700);
    },
  });

  const onChange = (key) => (e) => {
    const value = key === "year" ? Number(e.target.value) : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    mutation.reset();
    mutation.mutate({
      ...form,
      vin: form.vin.trim(),
      make: form.make.trim(),
      model: form.model.trim(),
      country_of_origin: form.country_of_origin.trim(),
      color: form.color.trim() || null,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface-900 via-surface-800 to-surface-900 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-3">
            <div className="p-3 rounded-xl bg-gradient-to-br from-brand-500/20 to-red-600/20 border border-brand-500/30">
              <Car className="w-6 h-6 text-brand-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">
                Register New Vehicle
              </h1>
              <p className="text-slate-400 mt-0.5">
                Add a vehicle to start tracking its odometer records and fraud analysis
              </p>
            </div>
          </div>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-6"
          onSubmit={onSubmit}
        >
        {/* Vehicle Identification */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-brand-400 uppercase tracking-wide">Vehicle Identification</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-2 font-medium">VIN *</label>
              <input
                className="input"
                value={form.vin}
                onChange={onChange("vin")}
                placeholder="e.g. 1HGCM82633A004352"
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-2 font-medium">Make *</label>
              <input
                className="input"
                value={form.make}
                onChange={onChange("make")}
                placeholder="e.g. Toyota"
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-2 font-medium">Model *</label>
              <input
                className="input"
                value={form.model}
                onChange={onChange("model")}
                placeholder="e.g. Camry"
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-2 font-medium">Year *</label>
              <input
                className="input"
                type="number"
                min={1950}
                max={2100}
                value={form.year}
                onChange={onChange("year")}
                required
              />
            </div>
          </div>
        </div>

        {/* Vehicle Details */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-red-400 uppercase tracking-wide">Vehicle Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-2 font-medium">
                Country of Origin *
              </label>
              <input
                className="input"
                value={form.country_of_origin}
                onChange={onChange("country_of_origin")}
                placeholder="e.g. Japan"
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-2 font-medium">Color</label>
              <input
                className="input"
                value={form.color}
                onChange={onChange("color")}
                placeholder="e.g. Midnight Blue"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-2 font-medium">Primary Unit</label>
              <select
                className="input"
                value={form.primary_unit}
                onChange={onChange("primary_unit")}
              >
                <option value="km">Kilometers (km)</option>
                <option value="mi">Miles (mi)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-2 font-medium">Owner Type</label>
              <select
                className="input"
                value={form.owner_type}
                onChange={onChange("owner_type")}
              >
                <option value="private">Private</option>
                <option value="fleet">Fleet</option>
                <option value="dealership">Dealership</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-4">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            className="px-6 py-3 bg-gradient-to-r from-brand-600 to-red-600 hover:from-brand-500 hover:to-red-500 text-white font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 shadow-lg shadow-brand-900/30 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating Vehicle…
              </>
            ) : (
              <>
                <PlusCircle size={18} />
                Register Vehicle
              </>
            )}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            className="px-6 py-3 bg-white/[0.06] hover:bg-white/[0.10] border border-white/[0.10] text-white font-semibold rounded-xl transition-all duration-200"
            onClick={() => navigate("/vehicles")}
          >
            Cancel
          </motion.button>
        </div>
        </motion.form>

        <AnimatePresence>
          {mutation.isSuccess && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 glass-card p-4 border border-emerald-500/20 bg-emerald-500/10"
            >
              <div className="flex items-center gap-3 text-emerald-300">
                <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 0.6 }}>
                  <CheckCircle size={20} className="text-emerald-400" />
                </motion.div>
                <p className="text-sm font-medium">Vehicle registered successfully! Redirecting…</p>
              </div>
            </motion.div>
          )}

          {mutation.isError && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 glass-card p-4 border border-red-500/20 bg-red-500/10"
            >
              <div className="flex items-center gap-3 text-red-300">
                <XCircle size={20} className="text-red-400" />
                <p className="text-sm font-medium">{mutation.error?.message || "Failed to register vehicle"}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20"
        >
          <p className="text-xs text-blue-300 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
            Newly registered vehicles appear in your fleet and can receive odometer records immediately.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
