import { buildTimeline } from '../../engine';
import { dayHeading, eventLine, formatDateShort, formatTime } from '../plan';

test('formats times in 12-hour text', () => {
  expect(formatTime(new Date(2026, 0, 5, 0, 5))).toBe('12:05 AM');
  expect(formatTime(new Date(2026, 0, 5, 23, 0))).toBe('11:00 PM');
});
test('formats short dates and headings', () => {
  expect(formatDateShort('2026-01-05')).toBe('Mon, Jan 5');
  expect(dayHeading('2026-01-05', '2026-01-05')).toBe('Today, Mon, Jan 5');
  expect(dayHeading('2026-01-06', '2026-01-05')).toBe('Tomorrow, Tue, Jan 6');
  expect(dayHeading('2026-01-07', '2026-01-05')).toBe('Wed, Jan 7');
});
test('marks ranges that end the next day', () => {
  const events = buildTimeline(
    { pattern: { kind: 'fixed', days: [1], times: { start: '23:00', end: '07:00' } } },
    '2026-01-05', 1,
  );
  const shift = events.find((e) => e.kind === 'shift')!;
  expect(eventLine(shift)).toEqual({ time: '11:00 PM to 7:00 AM (next day)', label: 'Shift' });
});
