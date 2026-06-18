import { useQuery } from "@tanstack/react-query";
import {
  fetchVehicles,
  fetchVehicle,
  fetchVehicleAlerts,
} from "../services/api.js";

export function useVehicles(riskLevel) {
  return useQuery({
    queryKey: ["vehicles", riskLevel],
    queryFn: () => fetchVehicles(riskLevel),
    staleTime: 30_000,
  });
}

export function useVehicle(id) {
  return useQuery({
    queryKey: ["vehicle", id],
    queryFn: () => fetchVehicle(id),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

export function useVehicleAlerts(id) {
  return useQuery({
    queryKey: ["vehicle-alerts", id],
    queryFn: () => fetchVehicleAlerts(id),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}
