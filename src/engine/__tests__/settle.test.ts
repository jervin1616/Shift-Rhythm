import { DEFAULT_PREFS, buildTimeline, eventsOverlappingDay } from '..';
import { NIGHTS_MON_FRI, fmt, of } from '../test-helpers';

describe('getting home to asleep (settle time)', () => {
  it('defaults to 90 minutes', () => {
    expect(DEFAULT_PREFS.settleMin).toBe(90);
    const sleep = of(buildTimeline({ pattern: NIGHTS_MON_FRI }, '2026-01-06', 1), 'sleep')[0];
    expect(fmt(sleep.start)).toBe('2026-01-06 08:45'); // 07:00 + 15 commute + 90
  });

  it('honors a 2.5 hour settle: asleep 09:45, wind-down 09:00 (after arriving home)', () => {
    const events = buildTimeline(
      { pattern: NIGHTS_MON_FRI, prefs: { commuteMin: 15, settleMin: 150 } }, '2026-01-06', 1,
    );
    expect(fmt(of(events, 'sleep')[0].start)).toBe('2026-01-06 09:45');
    expect(fmt(of(events, 'wind_down')[0].start)).toBe('2026-01-06 09:00');
  });

  it('never fires wind-down before getting home', () => {
    // settle 15 min < wind-down 45 min: unclamped it would fire at 06:45, before the 07:15 arrival.
    const events = buildTimeline(
      { pattern: NIGHTS_MON_FRI, prefs: { commuteMin: 15, settleMin: 15 } }, '2026-01-06', 1,
    );
    expect(fmt(of(events, 'sleep')[0].start)).toBe('2026-01-06 07:30');
    expect(fmt(of(events, 'wind_down')[0].start)).toBe('2026-01-06 07:15');
  });
});

describe('events overlapping one calendar day', () => {
  const input = { pattern: NIGHTS_MON_FRI, prefs: { settleMin: 30 } };
  it('includes the shift that started the night before and runs past midnight', () => {
    const tue = eventsOverlappingDay(input, '2026-01-06');
    const shifts = of(tue, 'shift');
    // Mon 23:00 -> Tue 07:00 spills into Tuesday, and Tue 23:00 starts on Tuesday.
    expect(shifts.map((s) => fmt(s.start))).toEqual(['2026-01-05 23:00', '2026-01-06 23:00']);
  });
  it('excludes events that end before the day starts', () => {
    const wed = eventsOverlappingDay(input, '2026-01-07');
    expect(of(wed, 'shift').map((s) => fmt(s.start))).toEqual(['2026-01-06 23:00', '2026-01-07 23:00']);
    expect(wed.some((e) => e.kind === 'sleep' && fmt(e.start) === '2026-01-06 07:45')).toBe(false);
  });
  it('includes point events only on the day they happen', () => {
    const tue = eventsOverlappingDay(input, '2026-01-06');
    expect(of(tue, 'caffeine_cutoff').every((e) => fmt(e.start).startsWith('2026-01-06'))).toBe(true);
  });
});
