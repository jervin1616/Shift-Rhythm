import { parseClock } from './dates';
import { formatClock, wrapMinutes } from './time';

/** Add minutes to an 'HH:MM' value, wrapping past midnight. */
export function addClockMinutes(hhmm: string, delta: number): string {
  return formatClock(wrapMinutes(parseClock(hhmm) + delta));
}

/** 'HH:MM' to 12-hour text, for example '23:05' to '11:05 PM'. */
export function formatClock12(hhmm: string): string {
  const total = parseClock(hhmm);
  const h24 = Math.floor(total / 60);
  const mm = String(total % 60).padStart(2, '0');
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${suffix}`;
}

/** Minutes to text: 480 -> '8 h', 450 -> '7 h 30 min', 45 -> '45 min'. */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Milliseconds to text: '2 h 15 min', '45 min', or 'less than 1 min'. */
export function formatCountdown(ms: number): string {
  const totalMin = Math.floor(ms / 60000);
  if (totalMin < 1) return 'less than 1 min';
  return formatDuration(totalMin);
}
