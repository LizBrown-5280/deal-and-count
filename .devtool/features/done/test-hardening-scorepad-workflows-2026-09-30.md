---
id: "test-hardening-scorepad-workflows-2026-09-30"
status: "done"
priority: "high"
assignee: null
epic: null
dueDate: null
created: "2026-09-30T21:58:00.000Z"
modified: "2026-10-02T16:38:06.000Z"
completedAt: "2026-10-02T16:38:06.000Z"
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

- Added SetupWizardPanel coverage for continuous keyboard entry, empty-row cleanup, X-button navigation, Add Player focus, submit cleanup, block-seated individual scoring, and shared-team group scoring.
- Added AceScorePad coverage for final-round completion and validation, early End Game confirmation, winner-overlay transition, and completed-session read-only behavior.
- Added a Playwright browser smoke test covering Swipe setup, score entry, pause, resume, and preservation of saved round values.
- Full unit suite passes: 40 tests across 9 files.
- Browser smoke passes: 1 Playwright test.
- Type-check, Oxlint, ESLint, and production build all pass.

## Notes

Playwright reports and test results are ignored by Git.
