import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.message ||
      "An unexpected error occurred";
    return Promise.reject(new Error(message));
  }
);

// ── Vehicles ──────────────────────────────────────────────────────────────

export const fetchVehicles = (riskLevel) =>
  api
    .get("/vehicles", { params: riskLevel ? { risk_level: riskLevel } : {} })
    .then((r) => r.data);

export const fetchVehicle = (id) =>
  api.get(`/vehicles/${id}`).then((r) => r.data);

export const fetchVehicleAlerts = (id) =>
  api.get(`/vehicles/${id}/alerts`).then((r) => r.data);

export const createVehicle = (payload) =>
  api.post("/vehicles", payload).then((r) => r.data);

// ── Records ───────────────────────────────────────────────────────────────

export const createRecord = (payload) =>
  api.post("/records", payload).then((r) => r.data);

export const fetchRecords = (vehicleId) =>
  api
    .get("/records", { params: vehicleId ? { vehicle_id: vehicleId } : {} })
    .then((r) => r.data);

// ── Alerts ────────────────────────────────────────────────────────────────

export const fetchAlerts = (params = {}) =>
  api.get("/alerts", { params }).then((r) => r.data);

// ── Statistics ────────────────────────────────────────────────────────────

export const fetchStatistics = () => api.get("/statistics").then((r) => r.data);

// ── Upload ────────────────────────────────────────────────────────────────

export const uploadCsv = (file) => {
  const form = new FormData();
  form.append("file", file);
  return api
    .post("/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((r) => r.data);
};

// ── Health ────────────────────────────────────────────────────────────────

export const fetchHealth = () => api.get("/health").then((r) => r.data);
