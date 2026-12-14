---
id: "review-and-consolidate-popup-modals-2026-12-14"
status: "backlog"
priority: "medium"
assignee: null
dueDate: null
created: "2026-12-14T17:34:13.178Z"
modified: "2026-12-14T17:34:13.178Z"
completedAt: null
labels: ["ui", "refactor", "architecture"]
order: "aB"
---
# Review and Consolidate Popup Modals

Review the app's popup and modal components for layout inconsistencies and opportunities to share structure or behavior. This is a discovery and planning task; do not assume every dialog should be consolidated or make implementation changes until separately requested.

## Acceptance Criteria

- [ ] Inventory the app's dialogs and overlays, including settings/release notes, confirmations/notices, player add/update, starting-player selection, Canasta tips, and the winner announcement.
- [ ] Compare their layout and shared interaction patterns across screen sizes and game modes, including sizing, spacing, alignment, scrolling, focus, Escape handling, and backdrop behavior.
- [ ] Recommend which layout or behavior should be shared and which dialogs should remain specialized, with reasons.
- [ ] Document a scoped implementation approach and relevant accessibility and regression tests before making code changes.
