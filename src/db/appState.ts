import type { Prefs, ShiftPattern, ShiftTimes } from '../engine';
import type { KeyValueStore } from './kv.types';

export const APP_STATE_KEY = 'app_state';
export const APP_STATE_VERSION = 1;

/** Everything the app saves. Lives on the device only. */
export interface AppState {
  version: typeof APP_STATE_VERSION;
  pattern: ShiftPattern;
  prefs: Partial<Prefs>;
}

const CLOCK = /^([01]?\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isTimes(v: unknown): v is ShiftTimes {
  return isObject(v) && typeof v.start === 'string' && typeof v.end === 'string'
    && CLOCK.test(v.start) && CLOCK.test(v.end);
}
function isWeekday(v: unknown): boolean {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6;
}

function isPattern(v: unknown): v is ShiftPattern {
  if (!isObject(v)) return false;
  if (v.kind === 'fixed') {
    return Array.isArray(v.days) && v.days.every(isWeekday) && isTimes(v.times);
  }
  if (v.kind === 'cycle') {
    return Number.isInteger(v.onDays) && Number.isInteger(v.offDays)
      && (v.onDays as number) >= 1 && (v.offDays as number) >= 0
      && typeof v.startDate === 'string' && DATE.test(v.startDate) && isTimes(v.times);
  }
  if (v.kind === 'custom') {
    if (!isObject(v.perDay)) return false;
    return Object.entries(v.perDay).every(([k, t]) => isWeekday(Number(k)) && isTimes(t));
  }
  return false;
}

const NUMBER_PREF_KEYS: (keyof Prefs)[] = [
  'commuteMin', 'sleepLengthMin', 'settleMin', 'windDownMin', 'leaveBufferMin', 'wakeBufferMin',
  'caffeineCutoffBeforeSleepMin', 'firstMealAfterWakeMin', 'preShiftMealBeforeLeaveMin',
  'shiftMealAfterStartMin', 'postShiftSnackAfterHomeMin', 'minMealGapMin', 'flipMinutesPerDay',
];
const BOOLEAN_PREF_KEYS: (keyof Prefs)[] = ['firstMealOn', 'preShiftMealOn', 'shiftMealOn', 'postShiftSnackOn'];

function cleanPrefs(v: unknown): Partial<Prefs> | null {
  if (v === undefined) return {};
  if (!isObject(v)) return null;
  const out: Partial<Prefs> = {};
  for (const [k, val] of Object.entries(v)) {
    if (k === 'normalSleepStart') {
      if (typeof val !== 'string' || !CLOCK.test(val)) return null;
      out.normalSleepStart = val;
    } else if ((BOOLEAN_PREF_KEYS as string[]).includes(k)) {
      if (typeof val !== 'boolean') return null;
      (out as Record<string, boolean>)[k] = val;
    } else if ((NUMBER_PREF_KEYS as string[]).includes(k)) {
      if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) return null;
      (out as Record<string, number>)[k] = val;
    }
    // Unknown keys are dropped.
  }
  return out;
}

/** Parse saved text. Returns null for missing, corrupt or unknown-version data. */
export function parseAppState(raw: string | null): AppState | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(data) || data.version !== APP_STATE_VERSION || !isPattern(data.pattern)) {
    return null;
  }
  const prefs = cleanPrefs(data.prefs);
  if (!prefs) return null;
  return { version: APP_STATE_VERSION, pattern: data.pattern, prefs };
}

export function createAppStateRepo(store: KeyValueStore) {
  return {
    async load(): Promise<AppState | null> {
      return parseAppState(await store.get(APP_STATE_KEY));
    },
    async save(state: Omit<AppState, 'version'>): Promise<AppState> {
      const full: AppState = { version: APP_STATE_VERSION, ...state };
      await store.set(APP_STATE_KEY, JSON.stringify(full));
      return full;
    },
    async clear(): Promise<void> {
      await store.remove(APP_STATE_KEY);
    },
  };
}

export type AppStateRepo = ReturnType<typeof createAppStateRepo>;
