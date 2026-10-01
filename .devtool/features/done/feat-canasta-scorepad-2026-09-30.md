---
id: "feat-canasta-scorepad-2026-09-30"
status: "done"
priority: "high"
assignee: null
epic: null
dueDate: null
created: "2026-09-30T22:30:00.000Z"
modified: "2026-10-01T01:19:13.000Z"
completedAt: "2026-10-01T01:19:13.000Z"
labels: ["canasta", "scoring"]
order: "a1"
---
# Feature: Canasta Scorepad

Build the Canasta scorepad using the existing sessions, setup, confirmation, winner, leaderboard, header, and settings components where they fit.

## Domain Decisions

- Seven-deck Canasta variant.
- Four hands plus a totals view.
- Two groups: We and Them.
- Four-player and six-player table setup, with two or three players per group.
- Alternating seating is supported.
- A starter player is selected during setup.
- Session modes: My Team Only, Both Teams, and Total Scores Only.
- Manual totals are available where a team is tracking only its total.

## Acceptance Criteria

- Add typed Canasta session and hand models.
- Implement tested Canasta scoring for Big Count, Fast Count, Red 3s, card count, penalties, and manual totals.
- Build setup for session type, two groups, four or six players, and starting player.
- Build four-hand navigation and a totals view.
- Reuse session persistence and read-only archived-session behavior.
- Reuse the confirmation modal, final winner panel, final leaderboard, header, and settings where appropriate.
- Add focused component coverage for setup, hand entry, totals, and completion behavior.

Progress:

- Added the Canasta route at `/canasta`.
- Replaced the placeholder Canasta view with the supplied `CanastaScorePad` parent.
- Corrected the parent import to use `CanastaTeamScoringSection`.
- Settings remain available through the existing settings modal.
- Child scoring controls are bound to the parent-owned hand model and update live totals.
- Added a Canasta session shelf with New Score Page, resume, and archived-page selection.
- Setup, active round, and hand scores persist in localStorage and restore after refresh.
- Starting a new page archives the prior page; archived pages open read-only.
- Added a confirmed End Game flow with a winner reveal for a leading team and direct final standings for ties.
- Completed pages persist as read-only and can reopen their final standings from the scorepad.
- Added focused Canasta scorepad completion tests for confirmation, winner selection, ties, and closing standings.
- Added component tests for setup validation, alternating 4/6-player seats, detailed scoring entry, totals-only entry, and the totals ledger.
- Added Canasta view tests for score persistence through exit/resume and completed-page status/read-only restoration.
- Fixed reactive hand-state cloning by unwrapping Vue proxies before structured cloning.
- Session entry remains local-only; shared live scoring is tracked separately in its backlog ticket.
