import { addDays, atMinutes } from '../engine';
import type { EventKind, LocalDate, PlanEvent } from '../engine';
import { formatTime, formatTimeCompact } from './plan';

export interface DayItem {
  key: string;
  kind: EventKind;
  label: string;
  /** Spoken and visible time text, for example '7:45 AM to 3:45 PM'. */
  timeText: string;
  /** Shorter text for the drawn block, for example '11 PM to 7 AM'. */
  shortText: string;
  top: number;
  height: number;
  /** Range blocks are sized by duration. Point events are small markers. */
  point: boolean;
  continuesFromPrev: boolean;
  continuesNext: boolean;
}

const POINT_HEIGHT = 48;
const MIN_RANGE_HEIGHT = 36;

const wall = (d: Date) => d.getHours() * 60 + d.getMinutes();

/**
 * Place events on a 24-hour grid for one local date. Positions use wall-clock
 * minutes, so a daylight saving day still draws as 24 even rows.
 * Point markers that would overlap are nudged down so each stays readable.
 */
export function layoutDay(events: PlanEvent[], date: LocalDate, hourHeight: number): DayItem[] {
  const dayStart = atMinutes(date, 0);
  const dayEnd = atMinutes(addDays(date, 1), 0);
  const px = (minutes: number) => (minutes / 60) * hourHeight;
  const items: DayItem[] = [];

  events.forEach((e, i) => {
    if (e.end) {
      const startsToday = e.start >= dayStart;
      // A range ends today if it ends on this date, or exactly at the next midnight.
      const endsToday = e.end <= dayEnd;
      const startMin = startsToday ? wall(e.start) : 0;
      const endMin = endsToday ? (e.end.getTime() === dayEnd.getTime() ? 1440 : wall(e.end)) : 1440;
      items.push({
        key: `${e.kind}-${i}`,
        kind: e.kind,
        label: e.label,
        timeText: `${formatTime(e.start)} to ${formatTime(e.end)}`,
        shortText: `${formatTimeCompact(e.start)} to ${formatTimeCompact(e.end)}`,
        top: px(startMin),
        height: Math.max(MIN_RANGE_HEIGHT, px(endMin - startMin)),
        point: false,
        continuesFromPrev: !startsToday,
        continuesNext: !endsToday,
      });
    } else {
      items.push({
        key: `${e.kind}-${i}`,
        kind: e.kind,
        label: e.label,
        timeText: formatTime(e.start),
        shortText: formatTimeCompact(e.start),
        top: px(wall(e.start)),
        height: POINT_HEIGHT,
        point: true,
        continuesFromPrev: false,
        continuesNext: false,
      });
    }
  });

  // Nudge overlapping point markers apart (stable, top to bottom).
  const points = items.filter((it) => it.point).sort((a, b) => a.top - b.top);
  for (let i = 1; i < points.length; i++) {
    const minTop = points[i - 1].top + POINT_HEIGHT + 2;
    if (points[i].top < minTop) points[i].top = minTop;
  }
  return items;
}

/** '2 h 15 min', '45 min', or 'less than 1 min'. */
export function formatCountdown(ms: number): string {
  const totalMin = Math.floor(ms / 60000);
  if (totalMin < 1) return 'less than 1 min';
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** '12 AM', '1 AM', ... for hour rows. */
export function hourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour >= 12 ? 'PM' : 'AM'}`;
}
