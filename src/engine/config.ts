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
  napOn: true,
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
