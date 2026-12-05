import { getNowNext } from '..';
import type { ShiftPattern } from '..';

const nights: ShiftPattern = { kind: 'fixed', days: [1, 2, 3, 4, 5], times: { start: '23:00', end: '07:00' } };
const input = { pattern: nights };
// Tuesday 2026-01-06 with defaults: arrival 07:15, wind-down 08:00, sleep 08:45, wake 16:45,
// first meal 17:15, pre-shift meal 19:10, leave 22:40, shift 23:00.
const t = (h: number, m = 0, d = 6) => new Date(2026, 0, d, h, m);

describe('Now / Next phases on a standard night shift', () => {
  const cases: [string, Date, string, string][] = [
    ['mid-shift', t(1, 0), 'On shift', 'Caffeine cutoff in 1 h 45 min'],
    ['commute home', t(7, 5), 'Commute home', 'Post-shift snack in 10 min'],
    ['free block at home', t(7, 30), 'Free block', 'Start winding down in 30 min'],
    ['wind-down', t(8, 10), 'Winding down', 'Go to sleep in 35 min'],
    ['sleeping', t(12, 0), 'Sleeping', 'Wake up in 4 h 45 min'],
    ['just woke up', t(17, 0), 'Pre-shift', 'First meal in 15 min'],
    ['pre-shift', t(18, 0), 'Pre-shift', 'Pre-shift meal in 1 h 10 min'],
    ['time to leave', t(22, 30), 'Pre-shift', 'Leave for work in 10 min'],
    ['commute to work', t(22, 50), 'Commute to work', 'Caffeine cutoff in 3 h 55 min'],
  ];
  it.each(cases)('%s', (_name, now, phase, headline) => {
    const r = getNowNext(input, now);
    expect(r.phaseLabel).toBe(phase);
    expect(r.next?.headline).toBe(headline);
  });
});

describe('Now / Next on days off', () => {
  it('is a free block far from any shift (Saturday evening, after waking)', () => {
    // Saturday 2026-01-10 18:00: awake since 16:45, next leave is Monday, far outside the pre-shift window.
    const r = getNowNext(input, t(18, 0, 10));
    expect(r.phase).toBe('free');
  });
  it('reports when the phase ends', () => {
    const r = getNowNext(input, t(12, 0));
    expect(r.phase).toBe('sleeping');
    expect(r.phaseEndsAt?.getHours()).toBe(16);
    expect(r.phaseEndsAt?.getMinutes()).toBe(45);
  });
  it('gives a second action after the next one', () => {
    const r = getNowNext(input, t(12, 0));
    expect(r.after).not.toBeNull();
    expect(r.after!.at.getTime()).toBeGreaterThan(r.next!.at.getTime());
  });
});

describe('copy', () => {
  it('uses no banned health words in any action text', () => {
    const texts: string[] = [];
    for (let h = 0; h < 24; h++) {
      const r = getNowNext(input, t(h, 5));
      texts.push(r.phaseLabel, r.next?.headline ?? '', r.after?.headline ?? '');
    }
    expect(texts.join(' ')).not.toMatch(/\b(treat\w*|cure\w*|fix\w*|diagnos\w*|heal\w*)\b/i);
  });
});
