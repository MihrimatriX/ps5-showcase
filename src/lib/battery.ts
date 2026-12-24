"use client";
/** This device's battery, standing in for the controller's. Null where the browser doesn't tell. */
import { useEffect, useState } from "react";

type Battery = { level: number; charging: boolean };
type Manager = Battery & Pick<EventTarget, "addEventListener" | "removeEventListener">;

export function useBattery() {
  const [battery, setBattery] = useState<Battery | null>(null);
  useEffect(() => {
    let manager: Manager | null = null;
    let alive = true;
    const update = () => manager && setBattery({ level: manager.level, charging: manager.charging });
    (navigator as Navigator & { getBattery?: () => Promise<Manager> })
      .getBattery?.()
      .then((b) => {
        if (!alive) return;
        manager = b;
        update();
        b.addEventListener("levelchange", update);
        b.addEventListener("chargingchange", update);
      })
      .catch(() => {});
    return () => {
      alive = false;
      manager?.removeEventListener("levelchange", update);
      manager?.removeEventListener("chargingchange", update);
    };
  }, []);
  return battery;
}
