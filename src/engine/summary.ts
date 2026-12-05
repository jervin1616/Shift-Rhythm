import { addDays } from './dates';
import { estimatedSleepHours, wakeDeltaMin } from './checkin';
import type { CheckIn } from './coachTypes';
import type { LocalDate } from './types';

export interface WeeklySummary {
  count: number;
  avgSleepHours: number;
  /** True when any check-in lacks a fall-asleep time, so the average is partly estimated. */
  sleepEstimated: boolean;
  /** Spread between the earliest and latest wake clock time, in minutes. */
  wakeSpreadMin: number;
  /** Average of yes = 1, partly = 0.5, no = 0, as a percent. */
  followedPct: number;
  avgQuality: number;
  avgEnergy: number;
  suggestion: string;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Wake clock minutes, unwrapped around the first value so 23:50 and 00:10 are 20 min apart. */
function wakeSpread(checkins: CheckIn[]): number {
  const mins = checkins.map((c) => {
    const d = new Date(c.actualWake);
    return d.getHours() * 60 + d.getMinutes();
  });
  const ref = mins[0];
  const rel = mins.map((m) => {
    let x = m - ref;
    if (x > 720) x -= 1440;
    if (x < -720) x += 1440;
    return x;
  });
  return Math.max(...rel) - Math.min(...rel);
}

/** Check-ins from the 7 days ending on `end` (inclusive). Null when there are none. */
export function weeklySummary(checkins: CheckIn[], end: LocalDate): WeeklySummary | null {
  const start = addDays(end, -6);
  const week = checkins.filter((c) => c.date >= start && c.date <= end).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (week.length === 0) return null;

  const followedPct = Math.round(
    mean(week.map((c) => (c.followed === 'yes' ? 1 : c.followed === 'partly' ? 0.5 : 0))) * 100,
  );
  const spread = wakeSpread(week);
  const avgSleep = mean(week.map(estimatedSleepHours));
  const drift = mean(week.map(wakeDeltaMin));

  let suggestion: string;
  if (week.length < 3) suggestion = 'A few more check-ins will make this summary more useful.';
  else if (followedPct < 60) suggestion = 'Pick one habit for next week, such as the caffeine cutoff, and keep the rest flexible.';
  else if (spread > 120) suggestion = 'Try keeping your wake time within about 2 hours on most days.';
  else if (Math.abs(drift) >= 30) suggestion = 'Your wake times differ from the plan. Check the adaptation suggestion on the Now tab.';
  else suggestion = 'Steady week. Keep the same plan.';

  return {
    count: week.length,
    avgSleepHours: Math.round(avgSleep * 10) / 10,
    sleepEstimated: week.some((c) => !c.actualSleepStart),
    wakeSpreadMin: spread,
    followedPct,
    avgQuality: Math.round(mean(week.map((c) => c.quality)) * 10) / 10,
    avgEnergy: Math.round(mean(week.map((c) => c.energy)) * 10) / 10,
    suggestion,
  };
}
