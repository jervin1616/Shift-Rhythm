# Schedule engine (pure TypeScript)

No React, React Native or Expo imports in this folder. Entry point: `buildTimeline(input, fromDate, days)`.
Every number below is an ADJUSTABLE DEFAULT (see `defaults.ts`).

## Rules (all constants in config.ts)
1. A shift belongs to the date it starts. If end <= start it ends the next day.
2. Night shift = wall-clock midpoint inside NIGHT_SHIFT_MIDPOINT (default 20:00-08:00).
   - Night shift: arrival = end + commute; sleep start = arrival + settleMin; wake = sleep start + sleepLengthMin.
   - Other shifts: wake = leave - wakeBufferMin; sleep start = wake - sleepLengthMin.
   - leave = shift start - commute - leaveBufferMin.
3. Sleep lasts `sleepLengthMin` of REAL elapsed time, so a daylight saving night keeps the same real hours.
4. Between two shifts with a gap, flip steps follow the last anchored sleep (replaced by the transition engine in stage 7).
5. Per sleep block: wind-down (never before arrival), caffeine cutoff, wake, first meal. Per shift: leave, pre-shift meal (skipped if it falls in or before sleep), shift meal (off by default), post-shift snack. First meal is dropped if closer than minMealGapMin to the pre-shift meal.
6. `getNowNext(input, now)` in coach.ts returns the current phase and the single next action.
7. Days are wall-clock based. Tests run in America/New_York (`jest.global-setup.js`).

## Known limits (not built, see BACKLOG.md)
- No nap or pre-first-night sleep. After a flip, the first night of a run has no planned sleep before it.
- Meals around a night shift are thin: nothing is planned during the shift itself.
- Back-to-back shifts with a very short gap can overlap planned sleep; no warning yet.
- The flip always takes the shorter direction; no override.
- A shift start inside a spring-forward gap resolves forward by the platform.
