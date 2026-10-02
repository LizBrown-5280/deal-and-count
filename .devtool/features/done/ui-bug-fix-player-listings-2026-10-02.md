---
id: "ui-bug-fix-player-listings-2026-10-02"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-10-02T20:04:36.493Z"
modified: "2026-10-02T20:24:57.000Z"
completedAt: "2026-10-02T20:24:57.000Z"
labels: []
order: "a0"
---
# UI Bug: fix player listings

On the scoring sheet player names are listed in two spots, one in the quickfill bar and the other is in the scoring rows. There are some responsive design issues that need correction.\
\
Quickbar:\
I want the buttons to be one size at all times, 100px wide. That will hold the 4 + 1 char ellipses names.\
@ mobile, I want the buttons not to be in 2 columns I want them to just wrap from one to two lines naturally.\
\
as the the screen widens at max we should have all the buttons showing. Do not use a scroll bar, just widen the containing div to accomodate them all.\
\
Ask questions if needed.

Progress:

- Quick-fill player buttons now have a fixed 100px width and wrap naturally instead of using a two-column mobile grid or horizontal scroller.
- The quick bar content can grow to fit all player buttons when the viewport is wide enough.
- Added a Playwright regression for mobile wrapping, fixed button width, no horizontal overflow, and one-row desktop fit.
- Validation passed: 50 unit tests, 2 browser tests, type-check, Oxlint, ESLint, and production build.