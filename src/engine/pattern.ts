import { NIGHT_SHIFT_MIDPOINT } from './config';
import { addDays, atMinutes, daysBetween, parseClock, weekdayOf } from './dates';
import type { LocalDate, Shift, ShiftPattern, ShiftTimes } from './types';

/** Shift times for the day a shift STARTS on, or null on a day off. */
export function shiftTimesOn(pattern: ShiftPattern, date: LocalDate): ShiftTimes | null {
  switch (pattern.kind) {
    case 'fixed':
      return pattern.days.includes(weekdayOf(date)) ? pattern.times : null;
    case 'custom':
      return pattern.perDay[weekdayOf(date)] ?? null;
    case 'cycle': {
      const length = pattern.onDays + pattern.offDays;
      if (pattern.onDays <= 0 || length <= 0) return null;
      // Positive modulo so dates before startDate follow the same cycle.
      const index = (((daysBetween(pattern.startDate, date) % length) + length) % length);
      return index < pattern.onDays ? pattern.times : null;
    }
  }
}

export function shiftOn(pattern: ShiftPattern, date: LocalDate): Shift | null {
  const times = shiftTimesOn(pattern, date);
  if (!times) return null;
  const startMin = parseClock(times.start);
  const endMin = parseClock(times.end);
  const endDate = endMin <= startMin ? addDays(date, 1) : date;
  return { date, start: atMinutes(date, startMin), end: atMinutes(endDate, endMin) };
}

/** All shifts that START on dates from..to inclusive, in time order. */
export function shiftsBetween(pattern: ShiftPattern, from: LocalDate, to: LocalDate): Shift[] {
  const out: Shift[] = [];
  for (let d = from; daysBetween(d, to) >= 0; d = addDays(d, 1)) {
    const s = shiftOn(pattern, d);
    if (s) out.push(s);
  }
  return out;
}

/**
 * A shift counts as a night shift when its wall-clock midpoint is inside the
 * NIGHT_SHIFT_MIDPOINT window in config.ts. Night shifts anchor sleep AFTER the shift; other shifts
 * anchor sleep BEFORE it.
 */
export function isNightShift(shift: Shift): boolean {
  const startMin = shift.start.getHours() * 60 + shift.start.getMinutes();
  const endMin = shift.end.getHours() * 60 + shift.end.getMinutes();
  const wallDuration = (((endMin - startMin) % 1440) + 1440) % 1440 || 1440;
  const mid = (startMin + wallDuration / 2) % 1440;
  return mid >= NIGHT_SHIFT_MIDPOINT.fromMin || mid < NIGHT_SHIFT_MIDPOINT.toMin;
}
