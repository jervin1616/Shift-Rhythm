import type { Prefs } from './types';

/** Adjustable defaults. The UI must label these as adjustable defaults. */
export const DEFAULT_PREFS: Prefs = {
  commuteMin: 15,
  sleepLengthMin: 480,
  settleMin: 90,
  wakeBufferMin: 60,
  caffeineCutoffBeforeSleepMin: 360,
  windDownBeforeSleepMin: 30,
  mainMealAfterWakeMin: 60,
  snackAfterMainMealMin: 240,
  mealCutoffBeforeSleepMin: 180,
  flipMinutesPerDay: 120,
  normalSleepStart: '23:00',
};

export function resolvePrefs(overrides?: Partial<Prefs>): Prefs {
  return { ...DEFAULT_PREFS, ...overrides };
}
