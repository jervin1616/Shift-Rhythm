import type { Prefs, ShiftTimes, Weekday } from './types';

/**
 * ALL tunable constants live in this file. Do not write times or durations
 * anywhere else. Every value in `prefs` is an adjustable default that users
 * can override (saved on their device).
 *
 * Rules these drive (see README.md in this folder):
 *   arrival      = shift end + commute
 *   sleep start  = arrival + settleMin                (night shifts)
 *   wake         = sleep start + sleepLengthMin
 *   leave        = shift start - commute - leaveBufferMin
 *   first meal   = wake + firstMealAfterWakeMin
 *   pre-shift    = leave - preShiftMealBeforeLeaveMin
 *   caffeine cut = sleep start - caffeineCutoffBeforeSleepMin
 *   shift meal   = shift start + shiftMealAfterStartMin   (off by default)
 *   snack        = arrival + postShiftSnackAfterHomeMin
 */
export const DEFAULT_PREFS: Prefs = {
  commuteMin: 15,
  sleepLengthMin: 480,
  settleMin: 90,
  windDownMin: 45,
  leaveBufferMin: 5,
  wakeBufferMin: 60,
  caffeineCutoffBeforeSleepMin: 360,
  firstMealAfterWakeMin: 30,
  preShiftMealBeforeLeaveMin: 210,
  shiftMealAfterStartMin: 240,
  postShiftSnackAfterHomeMin: 0,
  minMealGapMin: 90,
  firstMealOn: true,
  preShiftMealOn: true,
  shiftMealOn: false,
  postShiftSnackOn: true,
  flipMinutesPerDay: 120,
  normalSleepStart: '23:00',
  offDayStyle: 'nocturnal',
  offNightSleepStart: '04:00',
  lastOffNightSleepStart: '05:00',
  napOn: false,
  napMin: 90,
  napEndBeforeLeaveMin: 90,
};

/** Starting values for a new user in onboarding. */
export const ONBOARDING_DEFAULTS = {
  shiftTimes: { start: '23:00', end: '07:00' } as ShiftTimes,
  fixedDays: [1, 2, 3, 4, 5] as Weekday[],
  cycleOnDays: 4,
  cycleOffDays: 3,
};

/** A shift is a night shift when its wall-clock midpoint is in [from, to) minutes after midnight, wrapping. */
export const NIGHT_SHIFT_MIDPOINT = { fromMin: 20 * 60, toMin: 8 * 60 };

/** Phases: how long before leaving counts as "pre-shift" (getting ready, eating). */
export const PHASES = { preShiftWindowMin: 360 };

export function resolvePrefs(overrides?: Partial<Prefs>): Prefs {
  return { ...DEFAULT_PREFS, ...overrides };
}

/** Adaptation: when and how the coach suggests ONE change. */
export const ADAPT = {
  minCheckIns: 3,
  windowCheckIns: 7,
  /** Average wake time this far from the plan triggers a sleep-length suggestion. */
  wakeDriftMin: 30,
  /** Average sleep quality (1-5) at or below this triggers an earlier caffeine cutoff. */
  lowQuality: 2.5,
  cutoffStepMin: 60,
  maxCutoffMin: 600,
  minSleepMin: 300,
  maxSleepMin: 660,
  maxSleepStepMin: 120,
  roundMin: 15,
};

/** Reminders: local notifications. */
export const REMINDERS = {
  maxPerDay: 6,
  horizonDays: 7,
  hydrationAfterShiftStartMin: 120,
  sunglassesBeforeShiftEndMin: 5,
  /** Manual daylight window (no location permission). User-adjustable. */
  defaultSunrise: '07:00',
  defaultSunset: '17:30',
  /** Sunglasses are suggested when the drive home starts within this window of daylight. */
  sunglassesSunriseLeadMin: 30,
  /** Highest priority first, used when more than maxPerDay would fire on one day. */
  priority: ['sleep_start', 'leave', 'caffeine_cutoff', 'wind_down', 'pre_shift_meal', 'shift_meal', 'sunglasses', 'hydration'] as const,
};

/** Weekend task list. */
export const TASKS = {
  defaultDurationMin: 60,
  durationChoicesMin: [30, 60, 90, 120],
  /** Do not propose a time sooner than this after waking. */
  afterWakeMin: 30,
  /** Gap kept around other tasks and before wind-down. */
  padMin: 15,
  horizonDays: 14,
  maxCandidates: 10,
  /** Tasks are only suggested between these clock times (errands and calls happen in these hours). */
  windowStart: '08:00',
  windowEnd: '22:00',
  /** Suggestions put at most this many tasks on one day. */
  maxPerDay: 2,
  roundMin: 15,
  starter: [
    { title: 'Sleep-schedule prep', durationMin: 30 },
    { title: 'Groceries', durationMin: 60 },
    { title: 'Laundry', durationMin: 60 },
    { title: 'Appointments', durationMin: 60 },
    { title: 'Something social', durationMin: 120 },
  ],
};
