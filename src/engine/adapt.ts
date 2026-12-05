import { ADAPT } from './config';
import { wakeDeltaMin } from './checkin';
import { formatDuration } from './clock';
import type { CheckIn, Suggestion } from './coachTypes';
import type { Prefs } from './types';

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/**
 * Suggest ONE change from recent check-ins, or null. Never applies anything:
 * the caller shows it and the user accepts or dismisses. Only check-ins made
 * after the last accepted or dismissed suggestion count.
 */
export function suggestChange(
  checkins: CheckIn[],
  suggestions: Suggestion[],
  prefs: Prefs,
  now: Date,
): Suggestion | null {
  const open = suggestions.find((s) => s.status === 'open');
  if (open) return open;

  const lastResolved = suggestions
    .filter((s) => s.resolvedAt)
    .map((s) => s.resolvedAt as string)
    .sort()
    .pop();
  const fresh = checkins
    .filter((c) => !lastResolved || c.at > lastResolved)
    .sort((a, b) => (a.at < b.at ? -1 : 1))
    .slice(-ADAPT.windowCheckIns);
  if (fresh.length < ADAPT.minCheckIns) return null;

  const quality = mean(fresh.map((c) => c.quality));
  const drift = mean(fresh.map(wakeDeltaMin));
  const base = { createdAt: now.toISOString(), status: 'open' as const };
  const id = (t: string) => `${t}-${now.getTime()}`;

  if (quality <= ADAPT.lowQuality && prefs.caffeineCutoffBeforeSleepMin < ADAPT.maxCutoffMin) {
    const next = Math.min(ADAPT.maxCutoffMin, prefs.caffeineCutoffBeforeSleepMin + ADAPT.cutoffStepMin);
    return {
      ...base,
      id: id('earlier_cutoff'),
      type: 'earlier_cutoff',
      text: `Your sleep quality has averaged ${quality.toFixed(1)} out of 5. Try the caffeine cutoff ${formatDuration(next - prefs.caffeineCutoffBeforeSleepMin)} earlier (${formatDuration(next)} before sleep).`,
      change: { caffeineCutoffBeforeSleepMin: next },
    };
  }

  if (Math.abs(drift) >= ADAPT.wakeDriftMin) {
    const step = Math.min(ADAPT.maxSleepStepMin, Math.max(ADAPT.roundMin, roundTo(Math.abs(drift), ADAPT.roundMin)));
    const later = drift > 0;
    const target = later ? prefs.sleepLengthMin + step : prefs.sleepLengthMin - step;
    const next = Math.min(ADAPT.maxSleepMin, Math.max(ADAPT.minSleepMin, target));
    if (next !== prefs.sleepLengthMin) {
      return {
        ...base,
        id: id(later ? 'sleep_longer' : 'sleep_shorter'),
        type: later ? 'sleep_longer' : 'sleep_shorter',
        text: `You have been waking about ${formatDuration(Math.round(Math.abs(drift)))} ${later ? 'later' : 'earlier'} than planned. Plan sleep of ${formatDuration(next)} instead of ${formatDuration(prefs.sleepLengthMin)}?`,
        change: { sleepLengthMin: next },
      };
    }
  }
  return null;
}

/** Apply a suggestion the user accepted. Returns the new prefs and the resolved suggestion list. */
export function resolveSuggestion(
  suggestions: Suggestion[],
  id: string,
  status: 'accepted' | 'dismissed',
  now: Date,
): Suggestion[] {
  return suggestions.map((s) => (s.id === id ? { ...s, status, resolvedAt: now.toISOString() } : s));
}
