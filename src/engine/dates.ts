import type { LocalDate, Weekday } from './types';

/** Parse 'HH:MM' to minutes since midnight. Throws on bad input. */
export function parseClock(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) throw new Error(`Bad clock value: ${hhmm}`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) throw new Error(`Bad clock value: ${hhmm}`);
  return h * 60 + min;
}

function parts(date: LocalDate): [number, number, number] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new Error(`Bad date: ${date}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function utcDays(date: LocalDate): number {
  const [y, mo, d] = parts(date);
  return Math.round(Date.UTC(y, mo - 1, d) / 86400000);
}

export function addDays(date: LocalDate, n: number): LocalDate {
  const [y, mo, d] = parts(date);
  const t = new Date(Date.UTC(y, mo - 1, d + n));
  return `${String(t.getUTCFullYear()).padStart(4, '0')}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** Whole calendar days from a to b (b - a). DST-safe: pure calendar math. */
export function daysBetween(a: LocalDate, b: LocalDate): number {
  return utcDays(b) - utcDays(a);
}

export function weekdayOf(date: LocalDate): Weekday {
  const [y, mo, d] = parts(date);
  return new Date(Date.UTC(y, mo - 1, d)).getUTCDay() as Weekday;
}

/** Local calendar date of an instant, in the device time zone. */
export function toLocalDate(d: Date): LocalDate {
  return `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Local wall-clock instant: `minutes` after local midnight of `date`.
 * Minutes may be negative or exceed 1440; the platform resolves the wall clock,
 * so DST days keep their wall-clock times. A time inside a spring-forward gap
 * resolves forward by the platform.
 */
export function atMinutes(date: LocalDate, minutes: number): Date {
  const [y, mo, d] = parts(date);
  return new Date(y, mo - 1, d, 0, minutes);
}

/** Wall-clock minutes since local midnight. */
export function wallMinutes(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}
