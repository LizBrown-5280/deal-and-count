# Project UI Rules

## Button Accessibility

- Buttons must remain visible and enabled.
- Do not use native `disabled` on buttons to communicate validation or preset locks.
- Validate when a button is clicked.
- If validation passes, perform the action.
- If validation fails, show a concise, context-specific error message and return without changing state.
- For a locked preset button, expose `aria-disabled="true"`, keep the button enabled for assistive technology, and return from its click handler after explaining the lock.
- Disabled non-button inputs are acceptable when the interaction genuinely cannot apply, such as future score cells that are not yet reachable.

## ACE and Presets

- ACE is the standalone configurable scorepad engine.
- Swipe is the first ACE preset; future games may add additional presets.
- Do not apply Swipe-specific validation rules to ACE or future presets.

## Ticket and Release Workflow

- When asked whether a ticket is complete, check its acceptance criteria against the implementation and relevant validation results.
- If all acceptance criteria are satisfied, update the card to `status: "done"`, set `completedAt` and `modified`, and move it into `.devtool/features/done/`. If a release was also requested, do this before staging so the completion state ships with the implementation.
- If any criteria remain unmet or unverified, leave the card in its current column and report what remains; do not mark it done just because a release was requested.
- A request to check or mark a ticket done does not by itself authorize a commit, push, version bump, or deployment; perform those only when separately requested.
- Include every feature card newly created during the current work in the release commit; feature cards are tracked project work, not disposable notes.
- Leave pre-existing unrelated cards unchanged and unstaged unless the user explicitly asks to ship all board changes.

## Release Notes

- “Write release notes” is a separate request to draft or revise the locally bundled notes for Liz to preview and edit. Do not write or revise note text automatically during “ship it” or deployment.
- Before every deployment, compare the prepared notes with the changes actually being deployed since the last production release. Cover user-facing changes and internal changes that are pertinent to share; check content completeness and freshness as well as the intended version and date.
- If notes are missing, stale, unclear, still marked as a draft, or cannot be verified against a reliable release baseline, pause and discuss the specific concerns with Liz before deployment. If the notes are current and verified, no separate check-in is required.
