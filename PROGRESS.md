# PROGRESS.md

Resume here in any new session. Read CLAUDE.md first.

## Current phase
Phase 3 — Schedule engine (built and tested; owner review of the plan output pending)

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

## Next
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
