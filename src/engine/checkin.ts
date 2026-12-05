import { addDays, toLocalDate } from './dates';
import { computePlan } from './plan';
import type { CheckIn } from './coachTypes';
import type { LocalDate, PlanInput } from './types';

export interface PendingCheckIn {
  date: LocalDate;
  plannedSleepStart: Date;
  plannedWake: Date;
}

/** Hours after waking that a check-in is still offered. */
const OFFER_WINDOW_MS = 14 * 3600000;

/** The most recent main sleep that ended within the offer window and has no check-in yet. */
export function pendingCheckIn(input: PlanInput, now: Date, checkins: CheckIn[]): PendingCheckIn | null {
  const { blocks } = computePlan(input, addDays(toLocalDate(now), -1), 3);
  const t = now.getTime();
  const done = new Set(checkins.map((c) => c.date));
  const candidates = blocks
    .filter((b) => b.type !== 'nap' && b.end.getTime() <= t && t - b.end.getTime() <= OFFER_WINDOW_MS)
    .sort((a, b) => b.end.getTime() - a.end.getTime());
  const hit = candidates.find((b) => !done.has(toLocalDate(b.end)));
  return hit ? { date: toLocalDate(hit.end), plannedSleepStart: hit.start, plannedWake: hit.end } : null;
}

export function makeCheckIn(
  pending: PendingCheckIn,
  now: Date,
  actualWake: Date,
  quality: number,
  energy: number,
  followed: CheckIn['followed'],
  actualSleepStart?: Date,
): CheckIn {
  return {
    date: pending.date,
    at: now.toISOString(),
    plannedSleepStart: pending.plannedSleepStart.toISOString(),
    plannedWake: pending.plannedWake.toISOString(),
    actualWake: actualWake.toISOString(),
    ...(actualSleepStart ? { actualSleepStart: actualSleepStart.toISOString() } : {}),
    quality,
    energy,
    followed,
  };
}

/** Minutes the actual wake was later (+) or earlier (-) than planned. */
export function wakeDeltaMin(c: CheckIn): number {
  return (new Date(c.actualWake).getTime() - new Date(c.plannedWake).getTime()) / 60000;
}

/** Hours slept: fall-asleep time to wake time. Uses the planned sleep start when no fall-asleep time was saved. */
export function estimatedSleepHours(c: CheckIn): number {
  const start = c.actualSleepStart ?? c.plannedSleepStart;
  return (new Date(c.actualWake).getTime() - new Date(start).getTime()) / 3600000;
}
