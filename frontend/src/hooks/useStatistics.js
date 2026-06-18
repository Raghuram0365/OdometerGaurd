import { useQuery } from "@tanstack/react-query";
import { fetchStatistics } from "../services/api.js";

export function useStatistics() {
  return useQuery({
    queryKey: ["statistics"],
    queryFn: fetchStatistics,
    staleTime: 60_000,
  });
}
