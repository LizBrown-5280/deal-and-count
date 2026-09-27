---
id: "game-sessions-panel-bugs-2026-09-27"
status: "todo"
priority: "critical"
assignee: null
epic: null
dueDate: null
created: "2026-09-27T19:36:13.210Z"
modified: "2026-09-27T19:36:15.766Z"
completedAt: null
labels: []
order: "a0"
---
# Game Sessions Panel bugs

A/C\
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
- else if no Next round button was clicked, just discard the data. 

What seems to be happening is if a new game is started and it progresses at least one round the data is not being stored and the whole thing is being thrown away.\
\
AND if the in progress game is resumed with new rounds being played none of those scores are being saved.\
\
The vue layouts, stores, componets, views are all done. There is just some logical errors in the code that is not allowing for the sessions to work. There should be a start new session button, might be an 'in progress' button and might be 'archived' buttons. It just depends on how much the user has used the app.