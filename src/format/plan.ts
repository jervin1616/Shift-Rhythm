import { addCalendarDays, toLocalDate } from '../engine';
import type { LocalDate, PlanEvent } from '../engine';

export function formatTime(d: Date): string {
  const h24 = d.getHours();
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(d.getMinutes()).padStart(2, '0')} ${h24 >= 12 ? 'PM' : 'AM'}`;
}

/** '11 PM' on the hour, '9:45 AM' otherwise. For tight spaces. */
export function formatTimeCompact(d: Date): string {
  return d.getMinutes() === 0 ? formatTime(d).replace(':00', '') : formatTime(d);
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 'Mon, Jan 5' from a local date string. */
export function formatDateShort(date: LocalDate): string {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[wd]}, ${MONTHS[m - 1]} ${d}`;
}

export function dayHeading(date: LocalDate, today: LocalDate): string {
  if (date === today) return `Today, ${formatDateShort(date)}`;
  if (date === addCalendarDays(today, 1)) return `Tomorrow, ${formatDateShort(date)}`;
  return formatDateShort(date);
}

/** One readable line for a plan event, for example '7:45 AM to 3:45 PM  Sleep'. */
export function eventLine(e: PlanEvent): { time: string; label: string } {
  if (e.end) {
    const nextDay = toLocalDate(e.end) !== toLocalDate(e.start);
    return {
      time: `${formatTime(e.start)} to ${formatTime(e.end)}${nextDay ? ' (next day)' : ''}`,
      label: e.label,
    };
  }
  return { time: formatTime(e.start), label: e.label };
}
