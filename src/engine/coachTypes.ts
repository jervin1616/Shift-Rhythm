import type { LocalDate, Prefs } from './types';

/** One daily check-in. Dates and times are ISO strings so they save as JSON. */
export interface CheckIn {
  /** Local date of the wake-up this check-in is about. */
  date: LocalDate;
  /** When the check-in was made (ISO). */
  at: string;
  plannedSleepStart: string;
  plannedWake: string;
  /** When the person actually fell asleep. Missing on check-ins saved before this was asked. */
  actualSleepStart?: string;
  actualWake: string;
  /** 1-5 */
  quality: number;
  /** 1-5 */
  energy: number;
  /** Caffeine cutoff and meals followed. */
  followed: 'yes' | 'partly' | 'no';
}

export type SuggestionType = 'sleep_longer' | 'sleep_shorter' | 'earlier_cutoff';

export interface Suggestion {
  id: string;
  type: SuggestionType;
  text: string;
  /** Applied to prefs only when the user accepts. */
  change: Partial<Prefs>;
  createdAt: string;
  status: 'open' | 'accepted' | 'dismissed';
  resolvedAt?: string;
}

export interface Task {
  id: string;
  title: string;
  /** Minutes, or null when it has no set length. */
  durationMin: number | null;
  done: boolean;
  /** ISO start the user accepted, or null when not scheduled. */
  scheduledAt: string | null;
  /** How many suggestions the user has moved past for this task. */
  skipCount: number;
}

export type ReminderType =
  | 'sleep_start'
  | 'leave'
  | 'caffeine_cutoff'
  | 'wind_down'
  | 'pre_shift_meal'
  | 'shift_meal'
  | 'sunglasses'
  | 'hydration';

export interface ReminderSettings {
  enabled: boolean;
  types: Record<ReminderType, boolean>;
  sunrise: string;
  sunset: string;
  /** The user chose 'Not now' on the Now tab prompt. */
  promptDismissed: boolean;
}

export interface ReminderItem {
  id: string;
  type: ReminderType;
  at: Date;
  title: string;
  body: string;
}
