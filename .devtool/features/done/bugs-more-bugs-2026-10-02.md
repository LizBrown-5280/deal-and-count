---
id: "bugs-more-bugs-2026-10-02"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-10-02T20:31:34.567Z"
modified: "2026-10-02T22:20:14.545Z"
completedAt: "2026-10-02T22:20:14.545Z"
labels: []
order: "Zu"
---
# Bugs: More bugs

A small set of easy bugs to fix hopefully.

- on a scoring sheet, if the max players is set and there are the maximum players playing, the "Add player" button should not show.
- When entering the players names on the setup page, the keyboard pops up which is expect. but above the keyboard is a white bar with a key, credit card, and address set of icons. none of these are needed to fill in the player names. Can we tell it so so the bar won't show?

Progress:

- Hide flat and grouped Add Player controls once the configured number of player names has been entered; the limit validation remains as a fail-safe.
- Disable form-level autocomplete in addition to autocomplete, autocorrect, autocapitalize, and spellcheck suppression on player-name inputs to discourage the Android keyboard's key/card/address autofill suggestions. Confirm the native keyboard behavior on an Android device during hands-on testing.
- Added focused regression tests. Validation passed: 53 unit tests, 2 browser tests, type-check, Oxlint, and ESLint.

New from me:

- On the scoring sheet when the next round or see winner buttons are clicked and the column hasn't been filled out in full or a winner for the round not selected, then error messages shows up for each, which is correct. I'd like it that when the cells are being filled out to remove each error message if the condition is finally met for them.

- On the scoring sheet, when advancing to a round whose score column is horizontally offscreen, automatically scroll that next round into view.

Progress:

- Clear the winner warning when a valid winner score is entered and clear the incomplete-scores warning when all current-round cells are filled. Each message clears independently after its own condition is resolved.
- Score edits and quick-fill actions both reconcile the active round's validation messages.
- Advancing rounds scrolls the new active score column into view; the mobile browser regression passes.
- Added regression coverage for Next Round and See Final Scores correction flows.
- Automated tests verify the form and player-name fields request autofill suppression. Confirm the Android keyboard accessory bar behavior on-device.
- Latest validation: 55 unit tests, 3 browser tests, type-check, Oxlint, ESLint, and production build.