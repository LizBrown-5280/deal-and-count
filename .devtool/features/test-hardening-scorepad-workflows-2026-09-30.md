---
id: "test-hardening-scorepad-workflows-2026-09-30"
status: "in-progress"
priority: "high"
assignee: null
epic: null
dueDate: null
created: "2026-09-30T21:58:00.000Z"
modified: "2026-09-30T22:02:44.000Z"
completedAt: null
labels: ["testing", "quality"]
order: "a0"
---
# Test Hardening: Scorepad Workflows

Protect the scorepad workflows that carry the most user risk with focused component and smoke coverage.

## Acceptance Criteria

- Add SetupWizardPanel tests for continuous keyboard player entry, empty-row removal, Add Player focus flow, and removal of empty roster entries on submit.
- Add SetupWizardPanel tests for individual and grouped setup paths without changing unrelated setup behavior.
- Add AceScorePad tests for final-round validation, See Final Scores, End Game confirmation, winner overlay transition, and completed-session read-only behavior.
- Add coverage for pause, resume, and score persistence through the user-facing scorepad flow.
- Add at least one browser smoke test covering Swipe setup, score entry, pause, resume, and value preservation.
- Keep tests focused on observable behavior rather than implementation details.
- Run the full test, type-check, lint, and production-build commands successfully.

Progress:

- Added five SetupWizardPanel interaction tests covering Enter-to-add, empty-row cleanup, X-button navigation, Add Player focus, and submit cleanup.
- Full suite now passes 18 tests.
- Added three AceScorePad component tests covering final-score completion, missing-score validation, and completed-session read-only rendering.
- Full suite now passes 22 tests.
- Added early End Game confirmation and winner-overlay-to-tally-book transition coverage.
- Full suite now passes 24 tests.
- Browser smoke coverage was not added because no browser test runner is installed in this repository; the observable component and store flows are covered instead.

## Notes

Start with component interaction tests. Add browser coverage after the high-risk setup and completion paths are protected.
