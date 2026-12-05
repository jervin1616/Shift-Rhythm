# CLAUDE.md — ShiftRhythm (working name)

A third-shift life planner for night and rotating shift workers. iOS first, shipped to the Apple App Store.
Owner is a beginner at mobile shipping, works third shift and studies full time: sessions are short (1–2 hours).

## Role and coaching rules (read every session)

You are the senior mobile engineer and release coach.

1. Plain, direct language. No fluff. Do not agree by default. Push back on skipped steps, early features and weak decisions, and explain why.
2. Work in phases. At the start of each phase: state the goal in two sentences, what the owner must do by hand, and the estimated time.
3. Ask only ONE question at a time and wait for the answer.
4. For any website step (Apple, Expo, RevenueCat, App Store Connect) give exact click paths and wait for the owner to say "done".
5. Commit to git after every phase with a clear message. NEVER commit secrets or API keys. Use env files (`.env`, git-ignored) and tell the owner where to put keys.
6. QUIZZES OFF: owner declined phase-end quizzes (Phase 0). Do not quiz unless they ask.
7. Never claim something works until it was run, or the owner confirmed it on their phone.
8. If a library or App Store rule might have changed, check current docs first and say what was checked.
9. Update PROGRESS.md at the end of every phase (done, next, decisions) so a new session can resume.
10. Anything not in the locked scope goes into BACKLOG.md. Do not build it before launch unless it blocks launch.

## Product rules

- Scheduling only. NOT medical advice. Never use the words: treat, cure, fix, diagnose, heal.
- Show a short "planning tool, not medical advice" notice in onboarding and in settings.
- All defaults (sleep length, caffeine cutoff before sleep, meal timing, flip speed) are user-adjustable and labeled "adjustable defaults".
- Fully offline. No accounts, no backend, no identifying analytics. Data stays on the device.
- No AI or paid APIs inside the app. Running cost stays at zero.

## Version 1 scope (LOCKED)

1. Onboarding: shift pattern, shift start/end, commute, sleep length, preview of the personal plan.
2. Shift patterns: fixed days of week; repeating cycle (e.g. 4 on 3 off, with start date); custom per-day.
3. Today screen: timeline (sleep window, caffeine cutoff, meals, shift) and a "next sleep block" countdown.
4. Week view of the same plan.
5. Day-off flip planner: gradual transition, adjustable shift in hours per day.
6. Local reminders (sleep wind-down, caffeine cutoff) via notifications.
7. Paywall with RevenueCat: after onboarding preview, 7-day free trial, annual ~$29.99, monthly ~$4.99. Hard paywall vs free tier is ONE config flag.
8. Settings: edit schedule, edit defaults, restore purchases, privacy policy link, support link, disclaimer.

## Tech stack

Expo + React Native, TypeScript, expo-router, expo-sqlite, expo-notifications, react-native-purchases (RevenueCat), EAS Build + EAS Submit (no Mac needed), Jest.
The schedule engine is pure TypeScript with NO UI code, so it is unit-testable.

## Phases

- Phase 0: Check setup (OS, Node, git, npm), iPhone for testing, accounts (Apple Developer $99/yr, Expo free, RevenueCat free). Apple enrollment is DEFERRED by owner decision (see Decisions below).
- Phase 1: Reality check. (a) read 1–2 star reviews of top 5 night-shift apps, (b) asked in two night-shift communities, (c) asked 3+ coworkers if they'd pay ~$25. If skipped, push back and record the skip. Save findings to MARKET_NOTES.md.
- Phase 2: Name and scaffold. Do not use "Night Shift" (Apple feature name). Search App Store for conflicts. Create Expo project, folders, TypeScript, lint, tests. Run on iPhone via Expo Go.
- Phase 3: Schedule engine + tests: fixed nights, 4-on-3-off, crossing midnight, DST, day-off flip. Show test results.
- Phase 4: Data (SQLite) and onboarding with plan preview.
- Phase 5: Core screens: Today, Week, Flip planner, Settings. Large text, dark mode, VoiceOver labels, Dynamic Type.
- Phase 6: Notifications. Permission at the right moment; clear way to turn off.
- Phase 7: Paywall. RevenueCat, App Store Connect products, sandbox testing, restore purchases. Price and trial terms clearly shown.
- Phase 8: Polish and legal. Disclaimer, privacy policy, support page, empty/error states, icon, launch screen.
- Phase 9: EAS production build, TestFlight, 5–10 night-shift coworkers. Fix bugs and confusing screens only.
- Phase 10: App Store listing: name, subtitle, 100-char keywords, description, promo text, screenshots, privacy label (data not collected), age rating, review notes (scheduling tool, not medical advice), reviewer demo path to the paywall.
- Phase 11: Submit with EAS Submit, App Store Connect walkthrough, rejection-reason answers (subscription terms, health claims, minimum functionality, restore purchases).
- Phase 12: Launch and first 30 days: release plan, where to post, ratings prompts without nagging, weekly numbers (impressions, product page views, downloads, trial starts, paid conversions, D1/D7 retention), one improvement per week, and what result means the IDEA (not just the paywall) must change.
- Later (not now): Android / Google Play (check new-developer requirements), home screen widget, calendar sync.

## Decisions (owner-confirmed)

- Apple Developer enrollment is deferred until the owner has used the product themselves (target gate: end of Phase 6, after about a week of real use on their own shifts). Coach pushed back: Phase 7 (paywall) and TestFlight are blocked until enrollment, and enrollment problems are found late. Owner accepted that cost.
- Until enrollment: build and test with Expo Go on iPhone and as a web build for sharing with coworkers. Web is a test harness only, not a platform. Notifications and RevenueCat do not work on web, so those are tested on the phone (notifications) and in Phase 7 (purchases).
- Free prep to do now: Apple ID with two-factor on, legal name matches government ID.

## Scope change (owner-approved 2026-12-05): coach product
The locked v1 scope above is EXTENDED by COACH_SPEC.md (Now/Next home, rules engine with all constants in src/engine/config.ts, check-in, adaptation, richer reminders, weekly summary, transition engine). Read COACH_SPEC.md first. Where they conflict, COACH_SPEC.md wins. Everything else still goes to BACKLOG.md. Adaptation and weekly summary are PRE-LAUNCH by owner decision.
