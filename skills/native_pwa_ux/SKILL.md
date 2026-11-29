---
name: native_pwa_ux
description: Blueprint and rules for building a true native-app-like Standalone PWA on iOS Safari and Android Chrome for the EMSI Treasure Hunt.
---

# Native iOS & Android Standalone PWA Skill (`native_pwa_ux`)

Use this skill whenever creating or modifying frontend layouts, animations, QR code displays, or camera scanners so that non-technical and technical engineering students alike experience a **real mobile app** rather than a webpage.

## 1. Mandatory App Shell Rules
- **Viewport Lock:** Use `h-[100dvh] w-screen overflow-hidden flex flex-col bg-slate-950 text-white select-none` on the mobile app shell.
- **Internal Scroll Only:** Only the central content container scrolls (`flex-1 overflow-y-auto overscroll-y-contain`), keeping the top status header and bottom navigation bar permanently pinned like a native iOS/Android app.
- **Safe Area Padding:** Always apply `pb-[env(safe-area-inset-bottom)]` to bottom bars and `pt-[env(safe-area-inset-top)]` to top headers so iPhone notches, Dynamic Islands, and Home Indicators never overlap buttons.
- **Disable Accidental Zoom & Tap Flash:**
  - Viewport meta: `width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover`
  - CSS: `-webkit-tap-highlight-color: transparent; touch-action: manipulation;`

## 2. Screen Wake Lock on Every QR View
Whenever a student or Team Leader is displaying a QR code (`LOBBY`, `TASK`, `DUEL`, or `FINAL_TREASURE`), request the Screen Wake Lock API so their screen never dims while waiting for the Game Master or Station Staff:
```ts
useEffect(() => {
  let wakeLock: any = null;
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        wakeLock = await (navigator as any).wakeLock.request('screen');
      }
    } catch {}
  }
  requestWakeLock();
  return () => { wakeLock?.release?.(); };
}, []);
```

## 3. Haptic Feedback on Actions & Scans
Trigger tactile vibration on button taps, vote submission, and successful QR scans:
```ts
export function triggerHaptic(pattern: number | number[] = 15) {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try { navigator.vibrate(pattern); } catch {}
  }
}
```
- Light tap / vote select: `triggerHaptic(15)`
- QR Scan / Task Validated celebration: `triggerHaptic([40, 60, 80])`
