import { DEFAULT_PREFS, ONBOARDING_DEFAULTS, addDays } from '../engine';
import type { LocalDate, Prefs, ShiftPattern, ShiftTimes, Weekday } from '../engine';

/** What the user is editing during onboarding, before it becomes a pattern. */
export interface Draft {
  kind: 'fixed' | 'cycle' | 'custom';
  fixedDays: Weekday[];
  times: ShiftTimes;
  onDays: number;
  offDays: number;
  cycleStart: LocalDate;
  perDay: Partial<Record<Weekday, ShiftTimes>>;
  commuteMin: number;
  settleMin: number;
  sleepLengthMin: number;
}

export const WEEKDAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

export function defaultDraft(today: LocalDate): Draft {
  return {
    kind: 'fixed',
    fixedDays: [...ONBOARDING_DEFAULTS.fixedDays],
    times: { ...ONBOARDING_DEFAULTS.shiftTimes },
    onDays: ONBOARDING_DEFAULTS.cycleOnDays,
    offDays: ONBOARDING_DEFAULTS.cycleOffDays,
    cycleStart: today,
    perDay: {},
    commuteMin: DEFAULT_PREFS.commuteMin,
    settleMin: DEFAULT_PREFS.settleMin,
    sleepLengthMin: DEFAULT_PREFS.sleepLengthMin,
  };
}

export function draftToPattern(d: Draft): ShiftPattern {
  switch (d.kind) {
    case 'fixed':
      return { kind: 'fixed', days: [...d.fixedDays].sort(), times: d.times };
    case 'cycle':
      return {
        kind: 'cycle',
        onDays: d.onDays,
        offDays: d.offDays,
        startDate: d.cycleStart,
        times: d.times,
      };
    case 'custom':
      return { kind: 'custom', perDay: d.perDay };
  }
}

export function draftToPrefs(d: Draft): Partial<Prefs> {
  return { commuteMin: d.commuteMin, settleMin: d.settleMin, sleepLengthMin: d.sleepLengthMin };
}

/** Human-readable problems that block moving on. Empty means valid. */
export function validateDraft(d: Draft): string[] {
  const errors: string[] = [];
  const sameTimes = (t: ShiftTimes) => t.start === t.end;
  if (d.kind === 'fixed') {
    if (d.fixedDays.length === 0) errors.push('Pick at least one day a shift starts.');
    if (sameTimes(d.times)) errors.push('Shift start and end cannot be the same time.');
  }
  if (d.kind === 'cycle') {
    if (d.onDays < 1) errors.push('Days on must be at least 1.');
    if (d.offDays < 1) errors.push('Days off must be at least 1.');
    if (sameTimes(d.times)) errors.push('Shift start and end cannot be the same time.');
  }
  if (d.kind === 'custom') {
    const days = Object.values(d.perDay);
    if (days.length === 0) errors.push('Turn on at least one day.');
    if (days.some((t) => t && sameTimes(t))) {
      errors.push('A day has the same start and end time.');
    }
  }
  return errors;
}

export function stepDate(date: LocalDate, days: number): LocalDate {
  return addDays(date, days);
}

/** Fill the setup screens from saved data, for editing the schedule. */
export function draftFromState(pattern: ShiftPattern, prefs: Partial<Prefs>, today: LocalDate): Draft {
  const d = defaultDraft(today);
  const p = { ...DEFAULT_PREFS, ...prefs };
  const base: Draft = { ...d, commuteMin: p.commuteMin, settleMin: p.settleMin, sleepLengthMin: p.sleepLengthMin };
  if (pattern.kind === 'fixed') return { ...base, kind: 'fixed', fixedDays: [...pattern.days], times: { ...pattern.times } };
  if (pattern.kind === 'cycle') {
    return { ...base, kind: 'cycle', onDays: pattern.onDays, offDays: pattern.offDays, cycleStart: pattern.startDate, times: { ...pattern.times } };
  }
  return { ...base, kind: 'custom', perDay: { ...pattern.perDay } };
}
