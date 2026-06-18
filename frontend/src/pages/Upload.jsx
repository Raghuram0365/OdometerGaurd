import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  CloudUpload,
  Plus,
  Trash2,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadCsv, createRecord, fetchVehicles } from "../services/api.js";
import { useVehicles } from "../hooks/useVehicles.js";
import clsx from "clsx";

const SAMPLE_CSV = `vehicle_id,date,reading,unit,source,notes
V001,2025-03-01,88000,km,service,Spring inspection
V001,2025-06-15,91500,km,service,Summer check
V002,2025-01-20,62000,km,inspection,Annual MOT
V002,2025-04-10,65200,km,resale,Pre-sale check
V010,2025-02-14,44000,km,fleet,Routine maintenance`;

function DragDropZone({ onFile, isDragging, setDragging }) {
  const inputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f?.name.endsWith(".csv")) onFile(f);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={clsx(
        "border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300",
        isDragging
          ? "border-brand-500 bg-brand-500/10"
          : "border-white/[0.12] hover:border-brand-500/50 hover:bg-white/[0.03]"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={(e) => onFile(e.target.files[0])}
      />
      <motion.div animate={isDragging ? { scale: 1.05 } : { scale: 1 }}>
        <CloudUpload className="w-10 h-10 text-brand-400 mx-auto mb-3" />
        <p className="text-white font-semibold mb-1">
          {isDragging ? "Drop to upload" : "Drag & drop CSV file here"}
        </p>
        <p className="text-sm text-slate-500">or click to browse</p>
        <p className="text-xs text-slate-600 mt-2">
          Required columns: vehicle_id, date, reading, unit, source
        </p>
      </motion.div>
    </div>
  );
}

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [isDragging, setDragging] = useState(false);
  const [activeTab, setActiveTab] = useState("csv"); // csv | form
  const [pendingRecords, setPendingRecords] = useState([]);
  const [form, setForm] = useState({
    vehicle_id: "",
    date: new Date().toISOString().split("T")[0],
    reading: "",
    unit: "km",
    source: "service",
    notes: "",
  });
  
  const queryClient = useQueryClient();
  const { data: vehicles = [] } = useVehicles();

  const csvMutation = useMutation({
    mutationFn: uploadCsv,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      queryClient.invalidateQueries({ queryKey: ["statistics"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
  });

  const recordMutation = useMutation({
    mutationFn: createRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      queryClient.invalidateQueries({ queryKey: ["statistics"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      setPendingRecords([]);
      setForm({
        vehicle_id: "",
        date: new Date().toISOString().split("T")[0],
        reading: "",
        unit: "km",
        source: "service",
        notes: "",
      });
    },
  });

  const handleAddRecord = (e) => {
    e.preventDefault();
    if (!form.vehicle_id || !form.reading) return;
    
    setPendingRecords([
      ...pendingRecords,
      {
        id: Date.now(),
        ...form,
        reading: parseFloat(form.reading),
      },
    ]);
    
    setForm({
      vehicle_id: "",
      date: new Date().toISOString().split("T")[0],
      reading: "",
      unit: "km",
      source: "service",
      notes: "",
    });
  };

  const handleSubmitRecords = () => {
    if (pendingRecords.length === 0) return;
    
    // Submit all pending records
    pendingRecords.forEach((record) => {
      const { id, ...data } = record;
      recordMutation.mutate(data);
    });
  };

  const handleRemoveRecord = (id) => {
    setPendingRecords(pendingRecords.filter((r) => r.id !== id));
  };

  const handleFile = (f) => {
    setFile(f);
    csvMutation.reset();
  };

  const handleUpload = () => {
    if (file) csvMutation.mutate(file);
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_records.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Data Upload
        </h1>
        <p className="text-slate-500 mt-1 text-sm">
          Import odometer records via CSV file or add them manually. Existing vehicles must be registered first.
        </p>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/[0.04] rounded-xl p-1 mb-8 w-fit">
        {[
          { key: "csv", label: "CSV Upload" },
          { key: "form", label: "Manual Entry" },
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

      {/* CSV Upload Tab */}
      {activeTab === "csv" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          key="csv"
          className="space-y-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <DragDropZone
              onFile={handleFile}
              isDragging={isDragging}
              setDragging={setDragging}
            />
          </motion.div>

          {/* Selected file */}
          <AnimatePresence>
            {file && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                <div className="glass-card p-4 flex items-center gap-3">
                  <FileText className="w-8 h-8 text-brand-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {file.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setFile(null);
                      csvMutation.reset();
                    }}
                    className="text-slate-500 hover:text-white transition-colors"
                  >
                    <XCircle size={18} />
                  </button>
                </div>

                <div className="flex gap-3 mt-3">
                  <button
                    onClick={handleUpload}
                    disabled={csvMutation.isPending}
                    className="btn-primary flex-1 justify-center"
                  >
                    {csvMutation.isPending ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Processing…
                      </>
                    ) : (
                      <>
                        <Upload size={16} />
                        Upload Records
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setFile(null);
                      csvMutation.reset();
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results */}
          <AnimatePresence>
            {csvMutation.isSuccess && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="glass-card p-5 border border-emerald-500/20"
              >
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <p className="text-sm font-semibold text-white">
                    {csvMutation.data.message}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center bg-emerald-500/10 rounded-xl p-3">
                    <p className="text-xl font-bold text-emerald-400">
                      {csvMutation.data.imported}
                    </p>
                    <p className="text-xs text-slate-500">Records imported</p>
                  </div>
                  <div className="text-center bg-red-500/10 rounded-xl p-3">
                    <p className="text-xl font-bold text-red-400">
                      {csvMutation.data.errors}
                    </p>
                    <p className="text-xs text-slate-500">Rows skipped</p>
                  </div>
                </div>
              </motion.div>
            )}

            {csvMutation.isError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="glass-card p-5 border border-red-500/20"
              >
                <div className="flex items-center gap-3">
                  <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                  <p className="text-sm text-red-300">{csvMutation.error?.message}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Format Reference */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="section-title">Expected CSV Format</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  All column names are case-insensitive
                </p>
              </div>
              <button onClick={downloadSample} className="btn-secondary text-xs">
                Download Sample
              </button>
            </div>

            <pre className="text-xs text-slate-300 bg-black/30 rounded-xl p-4 overflow-x-auto font-mono leading-relaxed">
              {SAMPLE_CSV}
            </pre>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                ["vehicle_id", "Must match an existing vehicle ID (e.g. V001)"],
                ["date", "ISO format YYYY-MM-DD"],
                ["reading", "Positive numeric odometer value"],
                ["unit", "km or miles"],
                ["source", "service | inspection | insurance | resale | fleet"],
                ["notes", "Optional free-text note"],
              ].map(([col, desc]) => (
                <div key={col} className="flex gap-2">
                  <code className="text-xs text-brand-400 bg-brand-500/10 px-1.5 py-0.5 rounded h-fit">
                    {col}
                  </code>
                  <p className="text-xs text-slate-500">{desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Manual Form Tab */}
      {activeTab === "form" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          key="form"
          className="space-y-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <h2 className="text-lg font-semibold text-white mb-4">Add Record Manually</h2>
            
            <form onSubmit={handleAddRecord} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-2 font-medium">Vehicle *</label>
                  <select
                    className="input"
                    value={form.vehicle_id}
                    onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}
                    required
                  >
                    <option value="">Select a vehicle</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id} - {v.make} {v.model}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-2 font-medium">Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-2 font-medium">Reading *</label>
                  <input
                    type="number"
                    className="input"
                    placeholder="e.g. 88000"
                    value={form.reading}
                    onChange={(e) => setForm({ ...form, reading: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-2 font-medium">Unit</label>
                  <select
                    className="input"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  >
                    <option value="km">Kilometers (km)</option>
                    <option value="mi">Miles (mi)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-2 font-medium">Source</label>
                  <select
                    className="input"
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                  >
                    <option value="service">Service</option>
                    <option value="inspection">Inspection</option>
                    <option value="insurance">Insurance</option>
                    <option value="resale">Resale</option>
                    <option value="fleet">Fleet</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-2 font-medium">Notes</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Optional notes"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!form.vehicle_id || !form.reading}
                className="btn-primary w-full justify-center"
              >
                <Plus size={16} />
                Add Record
              </button>
            </form>
          </motion.div>

          {/* Pending Records */}
          <AnimatePresence>
            {pendingRecords.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="glass-card p-6"
              >
                <h2 className="text-lg font-semibold text-white mb-4">
                  Pending Records ({pendingRecords.length})
                </h2>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.06]">
                        {["Vehicle", "Date", "Reading", "Unit", "Source", "Notes", "Action"].map((h) => (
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
                      {pendingRecords.map((record, idx) => (
                        <motion.tr
                          key={record.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="border-b border-white/[0.04] hover:bg-white/[0.02]"
                        >
                          <td className="px-4 py-3 font-mono text-xs text-brand-400">
                            {record.vehicle_id}
                          </td>
                          <td className="px-4 py-3 text-slate-300">{record.date}</td>
                          <td className="px-4 py-3 font-semibold text-white">
                            {record.reading.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-slate-400 text-xs uppercase">
                            {record.unit}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500 capitalize">
                            {record.source}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {record.notes || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleRemoveRecord(record.id)}
                              className="text-red-400 hover:text-red-300 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={handleSubmitRecords}
                    disabled={recordMutation.isPending}
                    className="btn-primary flex-1 justify-center"
                  >
                    {recordMutation.isPending ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving…
                      </>
                    ) : (
                      <>
                        <Upload size={16} />
                        Save All Records
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setPendingRecords([])}
                    className="btn-secondary"
                  >
                    Clear
                  </button>
                </div>

                {recordMutation.isSuccess && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 glass-card p-4 border border-emerald-500/20 flex items-center gap-3"
                  >
                    <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                    <p className="text-sm text-emerald-300">
                      {pendingRecords.length} record(s) added successfully!
                    </p>
                  </motion.div>
                )}

                {recordMutation.isError && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 glass-card p-4 border border-red-500/20 flex items-center gap-3"
                  >
                    <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                    <p className="text-sm text-red-300">
                      {recordMutation.error?.message}
                    </p>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
