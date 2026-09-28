---
id: "game-sessions-panel-bugs-2026-09-27"
status: "done"
priority: "critical"
assignee: null
dueDate: null
modified: "2026-09-28T17:59:40.000Z"
completedAt: "2026-09-28T17:59:40.000Z"
labels: []
order: "a0"
---
# Game Sessions Panel bugs
\
As a user when I land on the Game Sessions Panel from currently either Swipe or ACE from the home screen I want the ability to choose the session I need AND when I leave a game by some means listed I want the session to save appropriately.\
\
All the code has been built out, but sessions does not work properly.\
\
Given when I land on the Game Sessions panel, I should have the ability to:\
\* Start a new session, which opens the settings page and afterwards opens the score pad

- If upon completing one round, using the Next round button
- then clicking the quit button or accidently leaving the page will save all scores.
- Once returning back to the sessions page, that game will be marked as the 'in progress' game and the 'in progress' game should be now an 'archived game' (this might need to be marked during the game itself after Next round is clicked.)
AND if the in progress game is resumed with new rounds being played none of those scores are being saved.\
\
The vue layouts, stores, componets, views are all done. There is just some logical errors in the code that is not allowing for the sessions to work. There should be a start new session button, might be an 'in progress' button and might be 'archived' buttons. It just depends on how much the user has used the app.

## Completion Notes

- A scoring page with no completed round is discarded.
- A page with at least one completed round is saved and can be resumed.
- Leaving the scorepad saves the page; resuming it preserves later score edits.
- Recent interrupted pages are labeled `Paused`.
- Paused pages older than four hours are labeled `Not Completed` but remain reopenable.
- Starting a replacement page does not invalidate the previous paused page until the replacement completes its first round.
- Swipe winner-marker validation is limited to the Swipe preset; standalone ACE remains rule-agnostic.
- ACE and Swipe use separate active-page and history storage.