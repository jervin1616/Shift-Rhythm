import { DEFAULT_REMINDER_SETTINGS } from '../engine';
import type { CheckIn, Prefs, ReminderSettings, ReminderType, ShiftPattern, ShiftTimes, Suggestion, Task } from '../engine';
import type { KeyValueStore } from './kv.types';

export const APP_STATE_KEY = 'app_state';
export const APP_STATE_VERSION = 1;

/** Everything the app saves. Lives on the device only. */
export interface AppState {
  version: typeof APP_STATE_VERSION;
  pattern: ShiftPattern;
  prefs: Partial<Prefs>;
  checkins: CheckIn[];
  suggestions: Suggestion[];
  tasks: Task[];
  reminders: ReminderSettings;
  appearance: 'system' | 'light' | 'dark';
}

export const EMPTY_EXTRAS: Pick<AppState, 'checkins' | 'suggestions' | 'tasks' | 'reminders' | 'appearance'> = {
  checkins: [],
  suggestions: [],
  tasks: [],
  reminders: DEFAULT_REMINDER_SETTINGS,
  appearance: 'system',
};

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
  'napMin', 'napEndBeforeLeaveMin',
];
const BOOLEAN_PREF_KEYS: (keyof Prefs)[] = ['firstMealOn', 'preShiftMealOn', 'shiftMealOn', 'postShiftSnackOn', 'napOn'];
const CLOCK_PREF_KEYS = ['normalSleepStart', 'offNightSleepStart', 'lastOffNightSleepStart'] as const;

function cleanPrefs(v: unknown): Partial<Prefs> | null {
  if (v === undefined) return {};
  if (!isObject(v)) return null;
  const out: Partial<Prefs> = {};
  for (const [k, val] of Object.entries(v)) {
    if ((CLOCK_PREF_KEYS as readonly string[]).includes(k)) {
      if (typeof val !== 'string' || !CLOCK.test(val)) return null;
      (out as Record<string, string>)[k] = val;
    } else if (k === 'offDayStyle') {
      if (val !== 'nocturnal' && val !== 'flip') return null;
      out.offDayStyle = val;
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

const ISO = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const rating = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5;

function listOf<T>(v: unknown, ok: (x: unknown) => x is T): T[] {
  return Array.isArray(v) ? v.filter(ok) : [];
}
const isCheckIn = (x: unknown): x is CheckIn =>
  isObject(x) && typeof x.date === 'string' && DATE.test(x.date) && ISO(x.at) && ISO(x.plannedSleepStart)
  && ISO(x.plannedWake) && ISO(x.actualWake) && (x.actualSleepStart === undefined || ISO(x.actualSleepStart)) && rating(x.quality) && rating(x.energy)
  && (x.followed === 'yes' || x.followed === 'partly' || x.followed === 'no');
const isSuggestion = (x: unknown): x is Suggestion =>
  isObject(x) && typeof x.id === 'string' && typeof x.text === 'string' && ISO(x.createdAt)
  && (x.type === 'sleep_longer' || x.type === 'sleep_shorter' || x.type === 'earlier_cutoff')
  && (x.status === 'open' || x.status === 'accepted' || x.status === 'dismissed') && isObject(x.change);
const isTask = (x: unknown): x is Task =>
  isObject(x) && typeof x.id === 'string' && typeof x.title === 'string' && typeof x.done === 'boolean'
  && (x.durationMin === null || (typeof x.durationMin === 'number' && x.durationMin > 0))
  && (x.scheduledAt === null || ISO(x.scheduledAt)) && typeof x.skipCount === 'number';

function cleanReminders(v: unknown): ReminderSettings {
  const d = DEFAULT_REMINDER_SETTINGS;
  if (!isObject(v)) return d;
  const types = { ...d.types };
  if (isObject(v.types)) {
    for (const k of Object.keys(types) as ReminderType[]) {
      if (typeof v.types[k] === 'boolean') types[k] = v.types[k] as boolean;
    }
  }
  return {
    enabled: v.enabled === true,
    promptDismissed: v.promptDismissed === true,
    types,
    sunrise: typeof v.sunrise === 'string' && CLOCK.test(v.sunrise) ? v.sunrise : d.sunrise,
    sunset: typeof v.sunset === 'string' && CLOCK.test(v.sunset) ? v.sunset : d.sunset,
  };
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
  return {
    version: APP_STATE_VERSION,
    pattern: data.pattern,
    prefs,
    checkins: listOf(data.checkins, isCheckIn),
    suggestions: listOf(data.suggestions, isSuggestion),
    tasks: listOf(data.tasks, isTask),
    reminders: cleanReminders(data.reminders),
    appearance: data.appearance === 'light' || data.appearance === 'dark' ? data.appearance : 'system',
  };
}

export function createAppStateRepo(store: KeyValueStore) {
  return {
    async load(): Promise<AppState | null> {
      return parseAppState(await store.get(APP_STATE_KEY));
    },
    async save(state: Pick<AppState, 'pattern' | 'prefs'> & Partial<Omit<AppState, 'version'>>): Promise<AppState> {
      const full: AppState = { ...EMPTY_EXTRAS, ...state, version: APP_STATE_VERSION };
      await store.set(APP_STATE_KEY, JSON.stringify(full));
      return full;
    },
    async clear(): Promise<void> {
      await store.remove(APP_STATE_KEY);
    },
  };
}

export type AppStateRepo = ReturnType<typeof createAppStateRepo>;
