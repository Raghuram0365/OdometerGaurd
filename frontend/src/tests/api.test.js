import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import {
  fetchVehicles,
  fetchAlerts,
  fetchStatistics,
  fetchHealth,
  createVehicle,
} from "../services/api.js";

vi.mock("axios", () => {
  const mockAxios = {
    create: vi.fn(() => mockAxios),
    get: vi.fn(),
    post: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn((ok, err) => null) },
    },
  };
  return { default: mockAxios };
});

const mockApi = axios;

describe("API service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetchVehicles calls /vehicles", async () => {
    mockApi.get.mockResolvedValue({ data: [] });
    await fetchVehicles();
    expect(mockApi.get).toHaveBeenCalledWith("/vehicles", expect.any(Object));
  });

  it("fetchAlerts calls /alerts with params", async () => {
    mockApi.get.mockResolvedValue({ data: [] });
    await fetchAlerts({ severity: "critical" });
    expect(mockApi.get).toHaveBeenCalledWith(
      "/alerts",
      expect.objectContaining({
        params: { severity: "critical" },
      })
    );
  });

  it("fetchStatistics calls /statistics", async () => {
    mockApi.get.mockResolvedValue({ data: { total_vehicles: 50 } });
    const result = await fetchStatistics();
    expect(mockApi.get).toHaveBeenCalledWith("/statistics");
    expect(result).toEqual({ total_vehicles: 50 });
  });

  it("createVehicle posts to /vehicles", async () => {
    const payload = {
      vin: "1HGCM82633A004352",
      make: "Toyota",
      model: "Camry",
      year: 2019,
      country_of_origin: "Japan",
      primary_unit: "km",
      owner_type: "private",
    };
    mockApi.post.mockResolvedValue({ data: { id: "V999", ...payload } });

    const result = await createVehicle(payload);
    expect(mockApi.post).toHaveBeenCalledWith("/vehicles", payload);
    expect(result.id).toBe("V999");
  });
});
