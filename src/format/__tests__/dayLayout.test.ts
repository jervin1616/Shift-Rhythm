import { eventsOverlappingDay } from '../../engine';
import { formatCountdown, hourLabel, layoutDay } from '../dayLayout';

const input = {
  pattern: { kind: 'fixed' as const, days: [1, 2, 3, 4, 5] as (0|1|2|3|4|5|6)[], times: { start: '23:00', end: '07:00' } },
  prefs: { commuteMin: 15, settleMin: 150 },
};
const H = 60;
const day = (date: string) => layoutDay(eventsOverlappingDay(input, date), date, H);

describe('day layout (60 px per hour)', () => {
  it('draws the shift that started last night from the top of the day to 7 AM', () => {
    const shift = day('2026-01-06').find((i) => i.kind === 'shift' && i.continuesFromPrev)!;
    expect(shift.top).toBe(0);
    expect(shift.height).toBe(7 * H);
    expect(shift.continuesFromPrev).toBe(true);
    expect(shift.continuesNext).toBe(false);
  });
  it('draws tonight shift from 11 PM to the bottom of the day, continuing', () => {
    const shift = day('2026-01-06').find((i) => i.kind === 'shift' && !i.continuesFromPrev)!;
    expect(shift.top).toBe(23 * H);
    expect(shift.height).toBe(1 * H);
    expect(shift.continuesNext).toBe(true);
  });
  it('sizes sleep by duration: 9:45 AM for 8 h', () => {
    const sleep = day('2026-01-06').find((i) => i.kind === 'sleep')!;
    expect(sleep.top).toBe(9.75 * H);
    expect(sleep.height).toBe(8 * H);
    expect(sleep.timeText).toBe('9:45 AM to 5:45 PM');
  });
  it('nudges point markers that would overlap', () => {
    const pts = day('2026-01-06').filter((i) => i.point).sort((a, b) => a.top - b.top);
    for (let i = 1; i < pts.length; i++) expect(pts[i].top - pts[i - 1].top).toBeGreaterThanOrEqual(48);
  });
  it('keeps 24 even rows on a daylight saving day', () => {
    const sat = { ...input, pattern: { kind: 'fixed' as const, days: [6] as (0|1|2|3|4|5|6)[], times: { start: '23:00', end: '07:00' } } };
    const items = layoutDay(eventsOverlappingDay(sat, '2026-03-08'), '2026-03-08', H);
    const shift = items.find((i) => i.kind === 'shift')!;
    expect(shift.top).toBe(0);
    expect(shift.height).toBe(7 * H); // wall-clock 00:00 to 07:00
  });
});

describe('compact block text', () => {
  it('drops :00 for the drawn block but keeps full text for speech', () => {
    const shift = day('2026-01-06').find((i) => i.kind === 'shift' && !i.continuesFromPrev)!;
    expect(shift.shortText).toBe('11 PM to 7 AM');
    expect(shift.timeText).toBe('11:00 PM to 7:00 AM');
    const sleep = day('2026-01-06').find((i) => i.kind === 'sleep')!;
    expect(sleep.shortText).toBe('9:45 AM to 5:45 PM');
  });
});

describe('small formatters', () => {
  it('formats countdowns', () => {
    expect(formatCountdown(8100000)).toBe('2 h 15 min');
    expect(formatCountdown(2700000)).toBe('45 min');
    expect(formatCountdown(7200000)).toBe('2 h');
    expect(formatCountdown(30000)).toBe('less than 1 min');
  });
  it('labels hours', () => {
    expect(hourLabel(0)).toBe('12 AM');
    expect(hourLabel(12)).toBe('12 PM');
    expect(hourLabel(23)).toBe('11 PM');
  });
});
