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
