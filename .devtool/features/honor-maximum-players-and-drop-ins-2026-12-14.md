---
id: "honor-maximum-players-and-drop-ins-2026-12-14"
status: "backlog"
priority: "medium"
assignee: null
dueDate: null
created: "2026-12-14T20:48:05.000Z"
modified: "2026-12-14T20:48:05.000Z"
completedAt: null
labels: ["bug", "players", "validation"]
order: "aH"
---

# Honor Maximum Players and Drop-Ins

Enforce a selected maximum when adding players during setup or adding drop-in players during a game. Account for players who have been deleted when deciding whether another player can be added.

## Acceptance Criteria

- Adding a player or drop-in cannot exceed the configured maximum.
- Removing a player frees a slot, so a replacement can be added without exceeding the maximum.
- A failed add attempt leaves the game unchanged and shows a concise, context-specific notification.
- Add buttons remain visible and enabled; validation occurs when they are clicked.
- Cover configured limits, available slots after deletion, and games with no configured maximum.
