# COACH_SPEC.md — approved coach-product spec (owner, 2026-12-05)

Owner converted ShiftRhythm/turnaround from a schedule table into a coach: it notices what happened, adapts the plan, prompts the next right action. This file is the approved spec plus coach decisions. Overrides the older "locked v1 scope" wherever they differ.

## Product rules
1. Home = "Now / Next": current phase (pre-shift, on shift, commute home, wind-down, sleeping, free block), the single next action, a live countdown ("Caffeine cutoff in 47 min"). Full-day schedule behind one tap.
2. Rules engine, computed backward from the shift. Every constant in src/engine/config.ts only.
   - arrival = shift end + commute; sleep start = arrival + settleMin (night shifts)
   - wake = sleep start + sleep need (default 8 h)
   - leave = shift start - commute - 5 min
   - first meal = wake + 30; pre-shift meal = leave - 3.5 h; caffeine cutoff = sleep start - 6 h
   - shift meal = shift start + 4 h (OFF by default); post-shift snack = arrival
   - free blocks = remaining time
3. Transition engine (stage 7): delay sleep at most 3 h/day, advance at most 1-2 h/day, fixed 4 h anchor sleep on off days (owner's wording; coach read: same clock time every off day), 90 min pre-shift nap on first night back. Day-by-day plan.

## Coaching layer
4. Daily check-in (<20 s, <=4 taps): actual wake time, sleep quality 1-5, energy 1-5, caffeine cutoff and meals followed. Local.
5. Adaptation: after 3+ check-ins compare planned vs actual; suggest ONE specific change (e.g. sleep 30 min earlier); user accepts or dismisses; never silently change the plan.
6. Local notifications: leave for work, caffeine cutoff, pre-shift meal, shift meal, sunglasses (if daylight on the drive home), wind-down start, sleep start, hydration nudge. Max 6/day, quiet hours while scheduled to sleep, each type toggleable. Short plain wording.
7. Weekly summary: avg sleep hours, wake-time consistency, how often cutoff and meals followed, one suggestion. Plain language, no charts.
8. Tone: direct, supportive, no guilt, no streak shaming, no medical claims. Say "suggested schedule". Short "not medical advice; talk to a doctor about persistent sleep problems" note.

## V1 limits
One shift pattern per user (fixed days, cycle, or custom per-day all stay), local-first, no accounts/backend, no third-party data collection.

## Coach decisions (owner approved the plan 2026-12-05)
- Two separate numbers: home-to-asleep (`settleMin`, default 90, owner ~150) and wind-down (`windDownMin`, 45, the last part of it, never before arrival).
- Non-night shifts keep "sleep ends before the shift" (wake = leave - 60); the spec formula would put a day-shift sleep at 4 PM.
- `minMealGapMin` (90): first meal dropped when closer than that to the pre-shift meal. Pre-shift meal skipped when it would land in or before sleep.
- Every meal is a toggle; shift meal off by default (owner does not eat on shift).
- Reminder priority when more than 6 would fire: sleep start, leave, caffeine cutoff, wind-down, pre-shift meal, then the rest.
- Sunglasses reminder uses a manual sunrise/sunset setting, no location permission.
- Local notifications are scheduled ahead (rolling window, iOS caps ~64 pending) and cannot react to events; a stale plan if the app is not opened for days.
- Adaptation and weekly summary are built PRE-LAUNCH (owner decision, coach had recommended post-launch). They are tested on synthetic data; real validation needs the owner's own check-ins for ~2 weeks during Phases 7-9.

## Stages
1. Rules engine + config (DONE, see PROGRESS.md) 2. Now/Next screen 3. Check-in 4. Reminders 5. Adaptation 6. Weekly summary 7. Transition engine (coach suggests moving it earlier because stage 2 needs the first-night-back nap).
After each stage: tell owner what to test on the phone and wait for confirmation.
