import { defaultDraft, draftToPattern, draftToPrefs, validateDraft } from '../draft';

const today = '2026-01-05';

describe('draft to pattern', () => {
  it('defaults to a valid fixed night pattern', () => {
    const d = defaultDraft(today);
    expect(validateDraft(d)).toEqual([]);
    expect(draftToPattern(d)).toEqual({
      kind: 'fixed', days: [1, 2, 3, 4, 5], times: { start: '23:00', end: '07:00' },
    });
  });
  it('builds a cycle pattern with the start date', () => {
    const d = { ...defaultDraft(today), kind: 'cycle' as const, cycleStart: '2026-01-12' };
    expect(draftToPattern(d)).toEqual({
      kind: 'cycle', onDays: 4, offDays: 3, startDate: '2026-01-12',
      times: { start: '23:00', end: '07:00' },
    });
  });
  it('builds a custom pattern from per-day times', () => {
    const d = { ...defaultDraft(today), kind: 'custom' as const, perDay: { 2: { start: '19:00', end: '03:00' } } };
    expect(draftToPattern(d)).toEqual({ kind: 'custom', perDay: { 2: { start: '19:00', end: '03:00' } } });
  });
  it('passes commute, settle time and sleep length as adjustable defaults', () => {
    expect(draftToPrefs({ ...defaultDraft(today), commuteMin: 25, settleMin: 150, sleepLengthMin: 450 }))
      .toEqual({ commuteMin: 25, settleMin: 150, sleepLengthMin: 450 });
  });
});

describe('draft validation', () => {
  it('requires at least one fixed day', () => {
    expect(validateDraft({ ...defaultDraft(today), fixedDays: [] })).toHaveLength(1);
  });
  it('rejects identical start and end', () => {
    const d = defaultDraft(today);
    expect(validateDraft({ ...d, times: { start: '07:00', end: '07:00' } })).toHaveLength(1);
  });
  it('requires days on and off in a cycle', () => {
    const d = { ...defaultDraft(today), kind: 'cycle' as const, onDays: 0, offDays: 0 };
    expect(validateDraft(d)).toHaveLength(2);
  });
  it('requires at least one custom day', () => {
    expect(validateDraft({ ...defaultDraft(today), kind: 'custom' })).toHaveLength(1);
  });
});
