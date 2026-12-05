import { APP_STATE_KEY, createAppStateRepo, parseAppState } from '../appState';
import { createMemoryStore } from '../memoryStore';

const pattern = { kind: 'fixed' as const, days: [1, 2, 3, 4, 5] as (0|1|2|3|4|5|6)[], times: { start: '23:00', end: '07:00' } };

describe('app state repository', () => {
  it('returns null on a fresh install', async () => {
    expect(await createAppStateRepo(createMemoryStore()).load()).toBeNull();
  });
  it('saves and loads back the same state', async () => {
    const repo = createAppStateRepo(createMemoryStore());
    await repo.save({ pattern, prefs: { commuteMin: 15, sleepLengthMin: 480 } });
    expect(await repo.load()).toEqual({
      version: 1, pattern, prefs: { commuteMin: 15, sleepLengthMin: 480 },
    });
  });
  it('clear removes the saved state', async () => {
    const repo = createAppStateRepo(createMemoryStore());
    await repo.save({ pattern, prefs: {} });
    await repo.clear();
    expect(await repo.load()).toBeNull();
  });
});

describe('parsing saved text safely', () => {
  it.each([
    ['not json', '{oops'],
    ['wrong version', JSON.stringify({ version: 99, pattern, prefs: {} })],
    ['bad pattern kind', JSON.stringify({ version: 1, pattern: { kind: 'x' }, prefs: {} })],
    ['bad clock', JSON.stringify({ version: 1, pattern: { ...pattern, times: { start: '25:00', end: '07:00' } }, prefs: {} })],
    ['bad weekday', JSON.stringify({ version: 1, pattern: { ...pattern, days: [9] }, prefs: {} })],
    ['negative pref', JSON.stringify({ version: 1, pattern, prefs: { commuteMin: -5 } })],
    ['text pref', JSON.stringify({ version: 1, pattern, prefs: { commuteMin: 'a lot' } })],
    ['array', '[]'],
    ['empty', ''],
  ])('treats %s as no saved state', (_name, raw) => {
    expect(parseAppState(raw)).toBeNull();
  });
  it('drops unknown pref keys but keeps the rest', () => {
    const raw = JSON.stringify({ version: 1, pattern, prefs: { commuteMin: 20, mystery: 1 } });
    expect(parseAppState(raw)?.prefs).toEqual({ commuteMin: 20 });
  });
  it('uses the shared storage key', () => {
    expect(APP_STATE_KEY).toBe('app_state');
  });
});
