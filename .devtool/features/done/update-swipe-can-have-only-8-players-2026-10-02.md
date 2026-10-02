---
id: "update-swipe-can-have-only-8-players-2026-10-02"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-10-02T16:51:02.304Z"
modified: "2026-10-02T19:18:08.000Z"
completedAt: "2026-10-02T17:07:35.000Z"
labels: []
order: "a0"
---
# Update: Swipe can have only 8 players

For Swipe, set the max players preset for Swipe to 8 and of course it should not show on the settings page becuase presets fields don't show.\
\
For ACE,  next to the players title, in smaller font add "(max ##)" filling it in with the preset or, if the field is available, the number from the input. If the input and preset are empty then don't show the max text.\
\
For ACE, when max is set to a number only allow that many players to be added. Treat the button as we've discused it remains enabled and have a condition on it returning nothing if needed. Also add a small error message under the player button that "Max players added" if there are as many inputs as the max number is.

## Completion

- Swipe uses a fixed eight-player preset and does not show the editable Max Players control.
- ACE shows a max beside Players only when a limit is configured; configured limits apply to flat and grouped input slots.
- Add Player stays enabled at the cap, shows "Max players added" only after an add attempt, and works again after a slot is removed.
- Leaving Max Players reports when an existing roster exceeds the new limit; Start Scoring also blocks over-limit rosters with the same message.
- Tabbing from the X on an empty flat player row removes all empty flat rows at once and moves focus to Start Scoring; clicking an X still removes only that row.
- Validation passed: 48 unit tests, 1 browser smoke test, type-check, Oxlint, ESLint, and production build. The empty-row follow-up also passes type-check and focused lint.