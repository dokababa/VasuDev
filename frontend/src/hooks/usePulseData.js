import { useEffect } from "react";
import { useVasudevStore } from "../store/vasudevStore";
import { API_BASE } from "../utils/constants";

export function usePulseData() {
  const setPulseData = useVasudevStore((s) => s.setPulseData);
  const setGlobalPulse = useVasudevStore((s) => s.setGlobalPulse);
  const pulseData = useVasudevStore((s) => s.pulseData);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [pulseRes, globalRes] = await Promise.all([
          fetch(`${API_BASE}/pulse/current`).then((r) => r.json()),
          fetch(`${API_BASE}/pulse/global`).then((r) => r.json()),
        ]);
        if (cancelled) return;
        setPulseData(pulseRes.data || []);
        setGlobalPulse(globalRes.global_pulse ?? null);
      } catch (err) {
        console.error("pulse load failed", err);
      }
    }
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [setPulseData, setGlobalPulse]);

  return pulseData;
}
