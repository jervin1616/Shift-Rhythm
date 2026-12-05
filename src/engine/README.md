# Schedule engine (pure TypeScript)

No React, React Native or Expo imports in this folder. Entry point: `buildTimeline(input, fromDate, days)`.
Every number below is an ADJUSTABLE DEFAULT (see `defaults.ts`).

## Rules
1. A shift belongs to the date it starts. If end <= start it ends the next day.
2. Night shift = wall-clock midpoint between 20:00 and 08:00.
   - Night shift: main sleep starts at shift end + commute + settle (default 15 + 30 min).
   - Other shifts: main sleep ends commute + wake buffer (15 + 60 min) before the shift.
3. Sleep lasts `sleepLengthMin` of REAL elapsed time (default 8h), so a daylight saving night keeps 8 real hours.
4. Between two shifts with a gap, flip steps follow the last anchored sleep: each next sleep starts one day later on the wall clock, moved up to `flipMinutesPerDay` (default 120) toward `normalSleepStart` (default 23:00) the shorter way. Steps that would collide with the next shift's commute or its own sleep are dropped.
5. Per sleep block: wind-down 30 min before, last caffeine 6h before, main meal 60 min after waking, snack 4h after that. No meal inside 3h of the next sleep.
6. Days are wall-clock based. Tests run in America/New_York (`jest.global-setup.js`).

## Known limits (not built, see BACKLOG.md)
- No nap or pre-first-night sleep. After a flip, the first night of a run has no planned sleep before it.
- Meals around a night shift are thin: nothing is planned during the shift itself.
- Back-to-back shifts with a very short gap can overlap planned sleep; no warning yet.
- The flip always takes the shorter direction; no override.
- A shift start inside a spring-forward gap resolves forward by the platform.
