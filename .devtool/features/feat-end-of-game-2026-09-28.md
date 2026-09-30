---
id: "feat-end-of-game-2026-09-28"
status: "backlog"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-09-28T16:38:38.239Z"
modified: "2026-09-30T16:52:47.767Z"
completedAt: null
labels: []
order: "a5"
---
# Feat: End of Game

I'd like a new winner's component that will show the winner in some glorious fashion.   We'll need a new component that will use the v-if condition already built into the scoring sheet to show it. Let's make these changes:

- the current 

When on the last round of any game, the "next round" button needs to change to "End Game" or something catchy. This button will open a new component that will do some flashy display with the winner(s) name(s). And the game should be marked as completed.

Will need to determine what the component will do and how to exit the component back to either the score pad, which then would then provide an exit to to the Sessions Panel or maybe the home page (TBD) by-passing the winner screen, or to the Sessions Panel or Home page (TBD).

Ask questions before starting as this will need so in-depth thought.