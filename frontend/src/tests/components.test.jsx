import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FraudIndicator from "../components/FraudIndicator.jsx";
import StatCard from "../components/StatCard.jsx";
import AlertCard from "../components/AlertCard.jsx";
import { Car } from "lucide-react";

describe("FraudIndicator", () => {
  it("renders low risk correctly", () => {
    render(<FraudIndicator score={0} />);
    expect(screen.getByText("Clean")).toBeInTheDocument();
  });

  it("renders critical risk correctly", () => {
    render(<FraudIndicator score={85} />);
    expect(screen.getByText("Critical")).toBeInTheDocument();
  });

  it("renders compact mode without label", () => {
    const { container } = render(<FraudIndicator score={50} compact />);
    expect(container.querySelector(".rounded-full")).toBeTruthy();
  });
});

describe("StatCard", () => {
  it("renders label text", () => {
    render(<StatCard label="Total Vehicles" value={42} icon={Car} />);
    expect(screen.getByText("Total Vehicles")).toBeInTheDocument();
  });

  it("renders with suffix", () => {
    render(<StatCard label="Records" value={0} suffix=" km" />);
    expect(screen.getByText("Records")).toBeInTheDocument();
  });
});

describe("AlertCard", () => {
  const alert = {
    id: "a1",
    vehicle_id: "V026",
    alert_type: "rollback",
    severity: "critical",
    description: "Odometer decreased from 92000 km to 74000 km",
    detected_at: "2024-08-12",
    reading_before: 92000,
    reading_after: 74000,
  };

  it("renders alert description", () => {
    render(<AlertCard alert={alert} />, { wrapper: MemoryRouter });
    expect(screen.getByText(/Odometer decreased/i)).toBeInTheDocument();
  });

  it("renders vehicle ID", () => {
    render(<AlertCard alert={alert} />, { wrapper: MemoryRouter });
    expect(screen.getByText("V026")).toBeInTheDocument();
  });

  it("renders severity badge", () => {
    render(<AlertCard alert={alert} />, { wrapper: MemoryRouter });
    expect(screen.getByText("critical")).toBeInTheDocument();
  });
});
