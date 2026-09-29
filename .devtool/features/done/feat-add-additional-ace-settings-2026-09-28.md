---
id: "feat-add-additional-ace-settings-2026-09-28"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-09-28T16:33:12.767Z"
modified: "2026-09-28T18:50:00.000Z"
completedAt: "2026-09-28T18:50:00.000Z"
labels: []
order: "a0"
---
# FEAT: Add additional ACE settings

We need to add additional inputs ot the Score Pad Setup:

- Number of groups, I think it is defaulting to 2. This also determines who's in the group based on seating for one of the group combinations. What's best for mobile? an input or a input with up and down arrows?

- I'd say "how many players" but by adding players will determine how many players. I don't think a set number of players should be used at all. And I think I'd like to remove this input where it is being used.

- Add a max number of players (optional) if max is set then only that many players can be added. If the add player button is clicked, the message should be "Max number of players reached." How to work this amoungst group players as well as the individual setting? What's best for mobile? an input or a input with up and down arrows?

- How many rounds input. This determines the number of round columns, though a game can be ended sooner for any reason. What's best for mobile? an input or a input with up and down arrows?

- "Highest" or "Lowest" score is the winner. Radio buttons

All validation rules needs to be inplement where needed, so I assume that each setting/input would need a small matching validation function for when it is being used or set OR we add some kind of guards for some OR we check all validations when trying to move on from the page.\
\
Also Swipe might need it's presets updated.\
\
Let's start with these and be sure to ask any questions before starting work.