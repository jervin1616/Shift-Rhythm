// Pure TypeScript. No React, no React Native, no Expo imports in src/engine.
// The Phase 3 schedule engine lives in this folder.

export const MINUTES_PER_DAY = 24 * 60;

/** Wrap any minute count into 0..1439 (minutes since midnight). */
export function wrapMinutes(minutes: number): number {
  return ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/** Format minutes since midnight as HH:MM (24h). */
export function formatClock(minutes: number): string {
  const m = wrapMinutes(minutes);
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
