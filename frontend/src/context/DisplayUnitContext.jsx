import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { normalizeUnit } from "../utils/units.js";

const STORAGE_KEY = "odometerguard.displayUnit";

const DisplayUnitContext = createContext({
  displayUnit: "km",
  setDisplayUnit: () => {},
  toggleDisplayUnit: () => {},
});

export function DisplayUnitProvider({ children }) {
  const [displayUnit, setDisplayUnitState] = useState("km");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setDisplayUnitState(normalizeUnit(stored));
    }
  }, []);

  const setDisplayUnit = (nextUnit) => {
    const normalized = normalizeUnit(nextUnit);
    setDisplayUnitState(normalized);
    window.localStorage.setItem(STORAGE_KEY, normalized);
  };

  const toggleDisplayUnit = () => {
    setDisplayUnit(displayUnit === "km" ? "mi" : "km");
  };

  const value = useMemo(
    () => ({ displayUnit, setDisplayUnit, toggleDisplayUnit }),
    [displayUnit]
  );

  return (
    <DisplayUnitContext.Provider value={value}>
      {children}
    </DisplayUnitContext.Provider>
  );
}

export function useDisplayUnit() {
  return useContext(DisplayUnitContext);
}
