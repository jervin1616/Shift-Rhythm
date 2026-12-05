import { APP_STATE_KEY, EMPTY_EXTRAS, createAppStateRepo, parseAppState } from '../appState';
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
      ...EMPTY_EXTRAS,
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

describe('coach data', () => {
  const base = { pattern: { kind: 'fixed' as const, days: [1], times: { start: '23:00', end: '07:00' } }, prefs: {} };
  it('defaults the extras for old saved data', () => {
    const s = parseAppState(JSON.stringify({ version: 1, ...base }));
    expect(s?.checkins).toEqual([]);
    expect(s?.tasks).toEqual([]);
    expect(s?.reminders.enabled).toBe(false);
  });
  it('round-trips tasks, reminders and new prefs, and drops bad rows', () => {
    const raw = JSON.stringify({
      version: 1,
      ...base,
      prefs: { offDayStyle: 'flip', napOn: false, offNightSleepStart: '03:30' },
      tasks: [
        { id: 'a', title: 'Groceries', durationMin: 60, done: false, scheduledAt: null, skipCount: 0 },
        { id: 'bad', title: 5 },
      ],
      reminders: { enabled: true, types: { leave: false, nonsense: true }, sunrise: '06:30' },
    });
    const s = parseAppState(raw)!;
    expect(s.prefs).toEqual({ offDayStyle: 'flip', napOn: false, offNightSleepStart: '03:30' });
    expect(s.tasks).toHaveLength(1);
    expect(s.reminders.enabled).toBe(true);
    expect(s.reminders.types.leave).toBe(false);
    expect(s.reminders.types.sleep_start).toBe(true);
    expect(s.reminders.sunrise).toBe('06:30');
  });
  it('rejects a bad off-day style', () => {
    expect(parseAppState(JSON.stringify({ version: 1, ...base, prefs: { offDayStyle: 'sideways' } }))).toBeNull();
  });
});
