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

/** Every value is an ADJUSTABLE DEFAULT. Minutes unless noted. Defaults live in config.ts. */
export interface Prefs {
  /** One-way commute. */
  commuteMin: number;
  /** Sleep need. */
  sleepLengthMin: number;
  /** Time between getting home and being asleep, after a night shift. */
  settleMin: number;
  /** Last part of that time that is the wind-down reminder window. */
  windDownMin: number;
  /** Extra minutes before the commute to get out the door. */
  leaveBufferMin: number;
  /** Non-night shifts: wake this long before leaving. */
  wakeBufferMin: number;
  caffeineCutoffBeforeSleepMin: number;
  firstMealAfterWakeMin: number;
  /** Big pre-shift meal is this long before leaving. */
  preShiftMealBeforeLeaveMin: number;
  shiftMealAfterStartMin: number;
  /** Post-shift snack is this long after getting home. */
  postShiftSnackAfterHomeMin: number;
  /** Drop the first meal when the pre-shift meal is closer than this. */
  minMealGapMin: number;
  firstMealOn: boolean;
  preShiftMealOn: boolean;
  shiftMealOn: boolean;
  postShiftSnackOn: boolean;
  /** 'flip' style: how far the sleep start moves each day. */
  flipMinutesPerDay: number;
  /** 'flip' style: target sleep start, 'HH:MM'. */
  normalSleepStart: string;
  /** How days off are planned after night shifts: stay nocturnal (late sleep) or gradually flip toward the day. */
  offDayStyle: 'nocturnal' | 'flip';
  /** 'nocturnal' style: sleep start on each off night, 'HH:MM' (the morning after that night). */
  offNightSleepStart: string;
  /** 'nocturnal' style: sleep start on the last off night before going back to work, 'HH:MM'. */
  lastOffNightSleepStart: string;
  /** Short nap before the first night shift after days off. */
  napOn: boolean;
  napMin: number;
  /** The nap ends this long before leaving for work. */
  napEndBeforeLeaveMin: number;
}

export type EventKind =
  | 'shift'
  | 'sleep'
  | 'wake'
  | 'leave'
  | 'caffeine_cutoff'
  | 'wind_down'
  | 'first_meal'
  | 'pre_shift_meal'
  | 'shift_meal'
  | 'post_shift_snack'
  | 'task';

export interface PlanEvent {
  kind: EventKind;
  start: Date;
  /** Present for ranges (shift, sleep). Absent for point-in-time events. */
  end?: Date;
  label: string;
  /** For sleep events: 'anchor' follows the shift rule, 'flip' is a day-off step. */
  sleepType?: 'anchor' | 'flip' | 'nap';
}

export interface PlanInput {
  pattern: ShiftPattern;
  prefs?: Partial<Prefs>;
}
