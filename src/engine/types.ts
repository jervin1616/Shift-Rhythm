// Pure types for the schedule engine. No UI imports allowed in src/engine.

/** Local calendar date, 'YYYY-MM-DD'. */
export type LocalDate = string;

/** 0 = Sunday ... 6 = Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Wall-clock 'HH:MM' (24h). If end <= start the shift ends the next day. */
export interface ShiftTimes {
  start: string;
  end: string;
}

export type ShiftPattern =
  | { kind: 'fixed'; days: Weekday[]; times: ShiftTimes }
  | { kind: 'cycle'; onDays: number; offDays: number; startDate: LocalDate; times: ShiftTimes }
  | { kind: 'custom'; perDay: Partial<Record<Weekday, ShiftTimes>> };

export interface Shift {
  /** The local date the shift starts on. */
  date: LocalDate;
  start: Date;
  end: Date;
}

/** Every value is an ADJUSTABLE DEFAULT. Minutes unless noted. */
export interface Prefs {
  /** One-way commute. */
  commuteMin: number;
  sleepLengthMin: number;
  /** Time between getting home and being asleep, after a night shift. */
  settleMin: number;
  /** Wake this long before leaving for a non-night shift. */
  wakeBufferMin: number;
  caffeineCutoffBeforeSleepMin: number;
  windDownBeforeSleepMin: number;
  mainMealAfterWakeMin: number;
  snackAfterMainMealMin: number;
  /** No meal or snack planned inside this window before the next sleep. */
  mealCutoffBeforeSleepMin: number;
  /** Day-off flip: how far the sleep start moves each day. */
  flipMinutesPerDay: number;
  /** Day-off flip target sleep start, 'HH:MM'. */
  normalSleepStart: string;
}

export type EventKind =
  | 'shift'
  | 'sleep'
  | 'caffeine_cutoff'
  | 'wind_down'
  | 'main_meal'
  | 'snack';

export interface PlanEvent {
  kind: EventKind;
  start: Date;
  /** Present for ranges (shift, sleep). Absent for point-in-time events. */
  end?: Date;
  label: string;
  /** For sleep events: 'anchor' follows the shift rule, 'flip' is a day-off step. */
  sleepType?: 'anchor' | 'flip';
}

export interface PlanInput {
  pattern: ShiftPattern;
  prefs?: Partial<Prefs>;
}
