import type { PlanEvent, ShiftPattern } from './types';

export function fmt(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const sleepStarts = (events: PlanEvent[]) =>
  events.filter((e) => e.kind === 'sleep').map((e) => fmt(e.start));

export const of = (events: PlanEvent[], kind: PlanEvent['kind']) =>
  events.filter((e) => e.kind === kind);

/** The owner's own schedule: 23:00 to 07:00, Monday to Friday starts. */
export const NIGHTS_MON_FRI: ShiftPattern = {
  kind: 'fixed',
  days: [1, 2, 3, 4, 5],
  times: { start: '23:00', end: '07:00' },
};

export const FOUR_ON_THREE_OFF: ShiftPattern = {
  kind: 'cycle',
  onDays: 4,
  offDays: 3,
  startDate: '2026-01-05',
  times: { start: '23:00', end: '07:00' },
};

/** Pins the old 30 min settle so numbers in older tests stay readable. */
export const TEST_PREFS = { settleMin: 30 };

export const FLIP_PREFS = { settleMin: 30, offDayStyle: 'flip' as const };
