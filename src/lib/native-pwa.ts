"use client";

import { useEffect } from "react";

/**
 * Triggers native mobile haptic vibration on Android & supported mobile browsers.
 */
export function triggerHaptic(pattern: number | number[] = 15) {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported devices
    }
  }
}

/**
 * Keeps the smartphone screen awake and bright while displaying a QR code
 * so students waiting in line for the Game Master or Station Staff never have their phone dim.
 */
export function useScreenWakeLock(active: boolean = true) {
  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    let wakeLock: any = null;

    async function acquireLock() {
      try {
        if ("wakeLock" in navigator) {
          wakeLock = await (navigator as any).wakeLock.request("screen");
        }
      } catch {
        // Ignore if battery saver blocks wakeLock
      }
    }

    acquireLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && active) {
        acquireLock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      try {
        wakeLock?.release?.();
      } catch {}
    };
  }, [active]);
}
