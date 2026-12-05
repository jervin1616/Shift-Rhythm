import { formatClock, wrapMinutes } from '../time';

describe('time helpers (scaffold smoke test)', () => {
  it('wraps minutes past midnight', () => {
    expect(wrapMinutes(1500)).toBe(60);
  });
  it('wraps negative minutes', () => {
    expect(wrapMinutes(-30)).toBe(1410);
  });
  it('formats a time that crosses midnight', () => {
    expect(formatClock(23 * 60 + 90)).toBe('00:30');
  });
});
