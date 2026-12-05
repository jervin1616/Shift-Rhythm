# PROGRESS.md

Resume here in any new session. Read CLAUDE.md first.

## Current phase
Coach build (see COACH_SPEC.md): stages 1-8 BUILT in the cloud and tested in a browser build. NOT yet confirmed on the iPhone. Next: owner phone test, then fixes.

## Done
- CLAUDE.md, PROGRESS.md, BACKLOG.md created.
- Owner's Mac checked (from screenshot): macOS 27.0.1, Node v22.23.4, npm 12.2.3, git 2.54.0, Homebrew present. Xcode NOT needed.
- Owner's iPhone: iPhone 17, latest iOS.
- Cloud sandbox checked (NOT the owner's machine): Node v22.23.5, npm 10.9.9, git 2.43.0, Linux.

## Phase 2 results (verified in cloud container)
- Expo SDK 58.1.1 (npm latest), React Native 0.88.1, expo-router 58, TypeScript 6. Node requirement ^22.13 OK (Mac has 22.23.4).
- npm test: 3 passed. npm run lint: exit 0. npm run typecheck: exit 0. Static web export OK; headless Chromium render showed the home text with no console errors.
- Fix after owner's Mac install showed peer-dependency warnings: moved jest and @types/jest to 30 (jest-expo 58 is built on Jest 30). ESLint stays on 9: ESLint 10 crashes eslint-plugin-react inside eslint-config-expo. npm may still print an ESLint 9 'no longer supported' notice; harmless. Clean `npm ci` here shows no ERESOLVE warnings.
- Correction: `expo start --tunnel` on SDK 58 requires a logged-in (free) Expo account (`npx expo login`). Same-Wi-Fi Expo Go needs no account. "simctl" error on Mac is harmless (no Xcode).
- Owner reported "im in the app" on iPhone via Expo Go tunnel (screen text not independently confirmed).
- `npx expo install` is blocked in the cloud sandbox network; versions were taken from node_modules/expo/bundledNativeModules.json. On the Mac use `npx expo install` for new packages.
- Codename: turnaround. Final name picked before the enrollment gate (ShiftRhythm is taken on the App Store). No bundle identifier set yet (needs the final name).
- Owner workflow: coach writes all code in the cloud session; owner pulls on Mac to run, and deploys the web build.

## Phase 3 results (verified in cloud container, TZ America/New_York)
- Engine in src/engine (see its README.md for rules and limits). 31 tests pass across 3 suites: fixed nights, 4-on-3-off, shifts crossing midnight, custom per-day, daylight saving (spring forward and fall back, shift length and flip on wall clock), day-off flip (speed adjustable), meal cutoff, next-sleep countdown, banned-word label check.
- tsc and lint exit 0.
- Owner schedule used as sample: 23:00-07:00, commute 15 min. Owner's work days not yet asked (tests assume Mon-Fri starts).
- Owner decision: wants the "not medical advice" line removed. Coach kept it (locked scope, onboarding and settings only; verify Apple wording in Phase 10).

## Phase 4 results (verified in cloud container; NOT yet on the owner's phone)
- Storage: src/db. Native uses expo-sqlite (kv table, JSON blob, version 1) in kv.ts; web test build uses localStorage in kv.web.ts. Reason: expo-sqlite web is alpha and needs COOP/COEP headers on the host (checked Expo docs). Corrupt or unknown saved data is treated as no data (tested).
- Onboarding: welcome (with "planning tool, not medical advice" notice) -> pattern -> details (fixed days / cycle with start date / custom per-day) -> commute + sleep length -> plan preview -> home. Time input uses +/- steppers (no date-picker library, works on web).
- Temporary home shows a 7-day plan list and a "Redo setup" button; Phase 5 replaces both.
- Tests: 56 jest tests pass (engine, draft, storage, formatting). tsc and lint exit 0.
- Headless Chromium drove the whole flow on the web build: 23 checks pass, incl. defaults (Mon-Fri 11 PM-7 AM, 15 min, 8 h), validation, save, reload persistence, redo, cycle path, no console errors.
- Bug found by that run and fixed: on web the selected/checked state was not exposed (accessibilityState). Switched to aria-checked / aria-disabled props.
- NOT verified: expo-sqlite path on the iPhone (kv.ts), VoiceOver, Dynamic Type (Phase 5).
- typedRoutes disabled in app.json (types are generated only by the dev server; hrefs are plain strings).
- Owner schedule confirmed: shifts START Mon-Fri at 11 PM, end 7 AM next day, commute ~15 min, does not eat during shift.

## Phase 5a results (verified in cloud container web build; NOT yet on the owner's phone)
- Owner phone test of Phase 4: reached the plan screen; data persisted after closing and reopening Expo Go (expo-sqlite path confirmed on iPhone).
- Owner feedback: plan was weak. Real routine: 2-3 hours between getting home and being asleep. Fix: settleMin default 30 -> 90, new onboarding stepper "From getting home to asleep" (0-4 h), wind-down never fires before arriving home. Owner should Redo setup (Settings tab) and set about 2.5 h; old saved data uses the 90 min default.
- Owner feedback: text list unusable; wants a calendar-app look. Built Today as a calendar-style day view: hour rows, sleep and shift blocks sized by duration (left lane), meal/caffeine/wind-down markers (right lane), now line, previous/next day, next-sleep countdown card, dark and light.
- Navigation: tabs Today / Week / Days off / Settings under src/app/(tabs). Root index is a gate (onboarding vs /today).
- Tests: 73 jest tests pass; tsc and lint exit 0. Browser run: onboarding flow 23 checks pass, Today screenshots at fixed clock times, no console errors.
- Bugs found by looking at screenshots and measuring boxes: marker covered the shift title; lane widths wrong on web; time text clipped. All fixed.
- NOT verified: Today on the iPhone, VoiceOver, Dynamic Type. Week, Days off and Settings editing not built yet.
- Backlog added: appointments/meetings/recurring tasks (first post-launch candidate), month grid view.

## Coach stage 1 results (verified in cloud container; engine only, UI unchanged)
- Owner converted the product to a coach and approved the plan (COACH_SPEC.md). Owner chose adaptation + weekly summary PRE-launch.
- New src/engine/config.ts holds every constant (replaces defaults.ts); new coach.ts (phases + next action with countdown); plan.ts rewritten to the spec formulas; event kinds now: shift, sleep, wake, leave, caffeine_cutoff, wind_down, first_meal, pre_shift_meal, shift_meal, post_shift_snack. Meal toggles added to prefs.
- Tests for: standard 11 PM-7 AM, day shift, 12-hour shift, long commute, midnight-crossing sleep, meal toggles/gap, 9 Now/Next phase cases. 98 tests pass; tsc and lint exit 0. Flip chain unchanged until stage 7 (test for work week -> off nights -> back comes then).
- Not verified on phone (no UI change yet). Old saved state still loads (prefs keys unchanged).

## Coach stages 2-8 results (owner asked for all stages built in one go, questions at the end)
- Verified in the cloud: 136 jest tests, tsc, lint, web build, and a headless-browser run of 20 checks (check-in flow, adaptation accept and dismiss, week summary, days off, task suggest and schedule, settings persist, edit schedule). No console errors.
- Stage 2 Now tab: phase label above a big countdown, next action, "Then" line, full day behind one tap (Day tab). Check-in, suggestion and reminder prompts appear as cards on this tab.
- Stage 7 transition engine: default style "stay nocturnal" from the owner's real weekend (off-night sleep 04:00, last off night 05:00, 8 h sleep, optional 90 min nap ending 90 min before leaving, OFF by default since 2026-12-05). Old gradual flip kept as a selectable style. Both styles and all numbers adjustable on the Days off tab.
- Stage 3 check-in: wake time pre-filled (0 taps if on plan), quality, energy, followed = 3 taps + Save. Saved on device.
- Stage 5 adaptation: after 3 check-ins since the last answer, ONE suggestion (earlier caffeine cutoff if quality averages 2.5 or lower; otherwise longer or shorter sleep if wake drifts 30+ min). Accept applies it, "No thanks" keeps the plan, never silent. Constants in config.ts ADAPT.
- Stage 6 weekly summary: Week tab, last 7 days, plain numbers. Check-in now asks when you fell asleep (pre-filled from the plan, +/-15 min and +/-1 h buttons), so average sleep is measured; older check-ins without it are estimated and the summary says 'partly estimated'.
- Stage 4 reminders: 8 types, per-type toggles, quiet while scheduled to sleep, max 6/day by priority, rolling 7-day window, up to 60 pending, permission asked only when the user turns reminders on. Checked: expo-notifications ~58.1.11 installed from Expo's bundled versions; DATE trigger type confirmed in the package types. NOT confirmed on a phone. Web build skips notifications.
- Stage 8 weekend tasks: Days off tab. Title + length, coach suggests the first awake slot on a day with no shift start (never over sleep, wind-down, nap, shift or commute), user accepts, asks for another time, marks done, or removes. Scheduled tasks show on Day and Week. Starter list of 5 on request.
- Settings: edit schedule (opens setup pre-filled), adjustable defaults, meal toggles, reminders, disclaimer, privacy/support placeholders, delete all data. Saved data from older builds still loads (new fields default).
- Known limits: reminders cannot react to events and go stale if the app is not opened for about a week; privacy and support links are placeholders until URLs exist; no RevenueCat or paywall yet (needs Apple enrollment).

## UI redesign (owner chose concept 1 Feed + checklist from concept 3, strong dark mode; 2026-12-05)
- Feed layout: top bar with app name, rounded cards on a gray (light) or near-black (dark) page, icon tab bar, pill buttons, switches and inline steppers in Settings, round checkbox task cards, "What do you need to do?" composer.
- Now tab: hero card (phase chip, big countdown, then-line), suggestion/check-in/reminder cards, "Your day" checklist (green check done, ringed dot next, outline later), tasks bar.
- Dark mode: Settings > Appearance (System / Dark / Light). Palette in src/theme/palette.ts; a jest test checks every text/background pair meets WCAG AA 4.5:1 in both modes. Softer off-white text in dark.
- Added dependency @expo/vector-icons (bundled with Expo Go).
- Week tab is now a 7-column calendar grid (hours down, colored sleep/shift/task blocks, today highlighted, now line); tap a day to open it on the Day tab. Summary shown as three stat tiles.
- Weekend tasks: each task now gets its own time (no two the same), 8 AM-10 PM window, max 2 per day.
- Verified: 175 jest tests, tsc, lint, 21 browser checks, dark and light screenshots of every tab. NOT yet seen on the iPhone.

## Next
- Owner: pull, run on iPhone via Expo Go, report what is wrong or confusing (README has commands). Specifically test: Now tab, check-in, reminders permission prompt and one real reminder, Days off plan vs your real weekend, a task suggestion.
- Phase 5b: Week view (calendar-style), Days off (flip planner with adjustable hours per day), Settings (edit schedule and every adjustable default, privacy/support links placeholders, disclaimer). Then VoiceOver and Dynamic Type check.
- Owner: run on Mac + Expo Go and confirm the screen (README has the commands).
- Phase 3: schedule engine + tests.
- Revisit willingness-to-pay question with real people before the enrollment gate.
- Phase 2: name + scaffold, Expo Go on iPhone, check Expo Node requirement and expo-sqlite web support in current docs first.
- Later: enrollment gate at end of Phase 6 (see decisions).

## Decisions made
- Phase-end quizzes turned off by owner.
- Apple enrollment deferred until the product has been used (owner decision, coach disagreed on timing; cost: Phase 7 blocked until approval, late-found identity issues).
- Enroll as individual vs organization: still undecided.
- Working name ShiftRhythm is already an App Store app; rename in Phase 2.
- Expo and RevenueCat accounts: not needed until Phase 7; Expo Go needs no account.

## Open questions
- Where to run the build: owner's Mac (Expo Go needs the dev server on the Mac; this cloud container cannot reach the phone easily).
- Individual vs organization enrollment (decide at the enrollment gate).

## Owner weekend pattern recorded (2026-12-05)
See COACH_SPEC.md "Owner's real weekend pattern". Stage 7 must model stay-nocturnal off nights. Next: stage 2 Now/Next screen (countdown headline big, phase small label above).
- Stage 8 (weekend task list, small) added PRE-launch, owner approved.
