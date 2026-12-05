import { buildTimeline, shiftOn } from '..';
import type { ShiftPattern } from '..';
import { FLIP_PREFS, FOUR_ON_THREE_OFF, NIGHTS_MON_FRI, TEST_PREFS, fmt, of, sleepStarts } from '../test-helpers';

const hours = (a: Date, b: Date) => (b.getTime() - a.getTime()) / 3600000;
const sat: ShiftPattern = { kind: 'fixed', days: [6], times: { start: '23:00', end: '07:00' } };

describe('daylight saving (America/New_York)', () => {
  it('spring forward: Sat 2026-03-07 night shift is 7 real hours', () => {
    const s = shiftOn(sat, '2026-03-07')!;
    expect(fmt(s.start)).toBe('2026-03-07 23:00');
    expect(fmt(s.end)).toBe('2026-03-08 07:00');
    expect(hours(s.start, s.end)).toBe(7);
  });

  it('fall back: Sat 2026-10-31 night shift is 9 real hours', () => {
    const s = shiftOn(sat, '2026-10-31')!;
    expect(fmt(s.end)).toBe('2026-11-01 07:00');
    expect(hours(s.start, s.end)).toBe(9);
  });

  it('keeps sleep length in real hours across the spring change', () => {
    const events = buildTimeline({ pattern: sat, prefs: TEST_PREFS }, '2026-03-08', 1);
    const sleep = of(events, 'sleep')[0];
    expect(fmt(sleep.start)).toBe('2026-03-08 07:45');
    expect(hours(sleep.start, sleep.end!)).toBe(8);
    expect(fmt(sleep.end!)).toBe('2026-03-08 15:45');
  });

  it('keeps sleep length in real hours across the fall change', () => {
    const sleep = of(buildTimeline({ pattern: sat, prefs: TEST_PREFS }, '2026-11-01', 1), 'sleep')[0];
    expect(fmt(sleep.start)).toBe('2026-11-01 07:45');
    expect(hours(sleep.start, sleep.end!)).toBe(8);
  });

  it('keeps flip steps on the wall clock through the spring change', () => {
    // Clocks jump forward at 02:00 on Sun 2026-03-08, inside the night run below.
    const pattern = { ...FOUR_ON_THREE_OFF, startDate: '2026-03-05' };
    // Nights start 03-05,06,07,08 (Thu-Sun). Last ends Mon 03-09 07:00; flip follows.
    const starts = sleepStarts(buildTimeline({ pattern, prefs: FLIP_PREFS }, '2026-03-09', 4));
    expect(starts).toEqual([
      '2026-03-09 07:45', '2026-03-10 05:45', '2026-03-11 03:45', '2026-03-12 01:45',
    ]);
  });

  it('keeps flip steps on the wall clock through the fall change', () => {
    // Nights start 10-29,30,31, 11-01; last ends Mon 11-02 07:00.
    const pattern = { ...FOUR_ON_THREE_OFF, startDate: '2026-10-29' };
    const starts = sleepStarts(buildTimeline({ pattern, prefs: FLIP_PREFS }, '2026-11-02', 4));
    expect(starts).toEqual([
      '2026-11-02 07:45', '2026-11-03 05:45', '2026-11-04 03:45', '2026-11-05 01:45',
    ]);
  });

  it('plans a night shift on the ordinary weeks around the change unchanged', () => {
    const events = buildTimeline({ pattern: NIGHTS_MON_FRI, prefs: TEST_PREFS }, '2026-03-03', 1);
    expect(fmt(of(events, 'sleep')[0].start)).toBe('2026-03-03 07:45');
  });
});
