---
id: "feat-ace-preset-builder-2026-09-28"
status: "backlog"
priority: "low"
assignee: null
epic: null
dueDate: null
created: "2026-09-28T18:35:00.000Z"
modified: "2026-09-28T18:35:00.000Z"
completedAt: null
labels: []
order: "a7"
---
# FEAT: ACE Preset Builder

Create a private, local-only tool for the scorekeeper to define reusable ACE game scoring pads without introducing a generic form generator or authentication system.

## Scope

- Add an explicit ACE Preset Builder page or panel for personal use.
- Keep built-in presets such as Swipe available.
- Allow custom ACE presets to be saved locally in `localStorage`.
- Allow custom presets to be edited, duplicated, renamed, and deleted.
- Keep custom presets separate from scoring pages and player/session data.
- Do not treat this as an authenticated admin system; it is a personal-device configuration tool.

## Preset Fields

- Preset name
- Tagline
- Description
- Win condition
- Scoring framework: individual or team
- Point capture method
- Grouping/seating style
- Number of rounds or open-ended rounds
- Quick-fill behavior and value
- Locked settings that the preset should not allow players to change

## Acceptance Criteria

- The form uses explicit, typed ACE fields; it is not a dynamic form generator.
- A saved custom preset can be selected from the home page as a Game Scoring Pad.
- Opening a preset creates a separate Scoring Page using that preset's configuration.
- Swipe remains a built-in ACE preset and continues to enforce its own preset rules only.
- Standalone ACE remains available for arbitrary game scoring.
- Preset-locked buttons stay enabled for accessibility, expose `aria-disabled="true"`, and return from click validation without changing state.
- Existing built-in presets and scoring pages continue to work when no custom presets exist.
