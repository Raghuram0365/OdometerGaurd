import { useState, useEffect } from "react";

export function useSystemStatus() {
  const [status, setStatus] = useState("checking");
  const [lastChecked, setLastChecked] = useState(null);

  const checkBackendStatus = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch("/api/health", {
        method: "GET",
        signal: controller.signal,
        headers: {
          "Accept": "application/json",
        },
      });

      clearTimeout(timeoutId);

      console.log("Health check response:", response.status, response.statusText);

      if (response.ok) {
        const data = await response.json();
        console.log("Health check data:", data);
        setStatus("online");
        setLastChecked(new Date());
      } else {
        console.warn("Health check returned non-ok status:", response.status);
        setStatus("offline");
        setLastChecked(new Date());
      }
    } catch (error) {
      console.error("Backend status check failed:", error.message);
      setStatus("offline");
      setLastChecked(new Date());
    }
  };

  useEffect(() => {
    // Check status immediately on mount
    checkBackendStatus();

    // Check every 5 seconds
    const interval = setInterval(checkBackendStatus, 5000);

    return () => clearInterval(interval);
  }, []);

  return {
    status, // 'online', 'offline', 'checking'
    lastChecked,
    isOnline: status === "online",
    isOffline: status === "offline",
    isChecking: status === "checking",
  };
}
