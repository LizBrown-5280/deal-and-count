---
id: "feat-bright-mode-large-text-controls-2026-09-30"
status: "backlog"
priority: "medium"
assignee: null
dueDate: null
created: "2026-10-01T01:25:09.000Z"
modified: "2026-10-01T01:25:09.000Z"
completedAt: null
labels: ["accessibility", "settings", "ui", "ace", "canasta"]
order: "a9"
---
# Bright Mode and Larger Text Controls

Add user-selectable display options so players can choose a brighter interface and increase text size for readability. Keep the current dark appearance and game color identities available.

## Scope

- Add a Bright Mode appearance option alongside the existing dark appearance.
- Add adjustable text sizing, with a default size and one or more larger options.
- Persist the selected appearance and text size with user settings and apply them consistently to ACE/Swipe and Canasta.
- Cover shared and game-specific screens, including sessions, setup, score entry, totals, settings, confirmations, and results.
- Use accessible control labels, visible focus states, and sufficient text/control contrast in both appearances.

## Acceptance Criteria

- Players can switch between dark and bright appearance from settings without losing the existing game-specific accent colors.
- Players can increase text size, and the selected size persists when the app is reopened.
- Text, inputs, buttons, labels, dialogs, and score tables remain legible and usable at each supported size.
- Layouts adapt at phone and desktop widths without clipped text, overlapping controls, or horizontal overflow.
- Verify representative ACE and Canasta screens in both appearances and at larger text sizes.
