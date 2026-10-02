---
id: "plan-flutter-android-port-ace-swipe-2026-10-02"
status: "backlog"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-10-02T21:21:48.000Z"
modified: "2026-10-02T22:19:04.000Z"
completedAt: null
labels: ["android", "flutter", "planning", "ace", "swipe"]
order: "aA"
---
# Plan Flutter Android Port: ACE and Swipe First

Plan a separate Flutter/Dart Android app while keeping the current PWA intact. This ticket is planning only: do not scaffold the Flutter project or begin the port until planning is explicitly approved.

## Decisions So Far

- Initial target is Android. iOS may be considered as a separate future project.
- Port ACE and Swipe first. Port Canasta only after ACE and Swipe are complete.
- The Flutter app starts with fresh data; importing the PWA's browser localStorage is not required.
- ACE and Swipe game data can initially remain on-device in SQLite, accessed through Drift.
- Target distribution is the Google Play Store.
- Available hardware: Samsung Galaxy S24 Ultra phone, Android tablet, a 2021 MacBook, and an Alienware 18 Area-51 laptop (just over one year old). No Apple phone is available.

## Planning Work

- Inventory the current ACE and Swipe workflows, scoring rules, settings, favorites, session history, pause/resume, and completion behavior to preserve.
- Propose Flutter app structure, navigation, state management, and typed Dart models for ACE/Swipe.
- Design the Drift/SQLite schema and migration strategy for future app updates.
- Define Android phone/tablet, keyboard, accessibility, lifecycle, and offline expectations.
- Choose one development host (Mac or Windows laptop) and verify the toolchain there; test on the Galaxy S24 Ultra and Android tablet. No iOS-device validation is in scope for the initial Android phase.
- Break the approved plan into implementation tickets with observable acceptance criteria.
- After the new Flutter project is set up, identify and move or recreate only the relevant ACE/Swipe tickets in that project's board; keep this PWA's tickets and board in place until then.
- Explain release steps and terms in plain language, including private Play Store testing before public release.

## Testing Approach

- Keep tests lean while the UI and architecture are exploratory; do not build a large, brittle widget-test suite around layouts that are still changing.
- Add tests early for stable, high-risk boundaries: scoring rules, round transitions, persistence, and database migrations.
- Prefer tests of observable behavior and stable domain contracts over implementation details, so refactoring does not require rewriting tests.
- Expand widget, integration, and real-device regression coverage near feature completion and before Play Store release.

## Collaboration and Learning

- The assistant should do most implementation work while briefly explaining what changed and why, including useful Flutter/Dart concepts and tradeoffs without narrating every edit.
- Keep routine explanations concise to conserve tokens; provide a deeper walkthrough when requested. Gemini may also be used as a supplementary learning resource.

## Decisions Deferred

- Whether Canasta shared scoring will use cloud sync, and which backend and conflict/offline strategy it needs.
- Authentication, paid access/entitlements, and monetization. Do not implement or select a provider until these are planned separately.
- Whether a later iOS app should share code or be a separate project.

## Acceptance Criteria

- A reviewed, phased implementation plan and appropriately scoped backlog tickets exist before project scaffolding begins.
- The initial release scope is ACE and Swipe for Android only; the existing PWA remains unchanged.
- Existing PWA tickets are not migrated before the Flutter project and its board exist.
- Local-only ACE/Swipe persistence and the fresh-data start are documented.
- The initial test strategy is risk-based and deliberately light during exploration, with broader regression coverage planned before release.
- Canasta cloud sync, authentication, paid access, and monetization are clearly recorded as deferred decisions, not accidental assumptions.
- Play Store testing and release terminology is explained in beginner-friendly language.
