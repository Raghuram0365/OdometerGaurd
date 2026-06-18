import { useQuery } from "@tanstack/react-query";
import { fetchAlerts } from "../services/api.js";

export function useAlerts(params = {}) {
  return useQuery({
    queryKey: ["alerts", params],
    queryFn: () => fetchAlerts(params),
    staleTime: 30_000,
  });
}
