---
id: "bugs-misc-bugs-2026-09-30"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-09-30T20:21:47.804Z"
modified: "2026-09-30T20:47:04.000Z"
completedAt: "2026-09-30T20:47:04.000Z"
labels: []
order: "a8"
---
# Bugs: Misc bugs

- Name field is too long for mobile phones in portrait mode. Let's shorten it and only show four letters with "..." AND if the four letters are the same can we show three letters "..." and then the last letter in their name. OR should we just do that no matter what.
- Quick Fill. I don't know if we need to shorten the names or make two rows. I think two rows for mobile portrait will be a must. I wonder if instead of quick fill we are just able to double tab any name in the column to do the same thing, with the logic working the same way as it doesn now.
- White mobile bar - when I click into player name to add a name this white bar. I hear its the Keyboard Accessory Bar or Autofill Suggestion Toolbar - see below o
- ARCHIVED (## days) does not update when I user selects a different choice in the user settings.

Keyboard Accessory Bar or Autofill Suggestion Toolbar - potential fix

<input v-model="flatPlayers[index]" type="text" placeholder="Player Name" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" class="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none placeholder-slate-600" />

Progress:

- Dense scorepad names now use compact four-character labels with an ellipsis while preserving full names elsewhere.
- Compact labels now include a cleaned last-name or last-initial suffix, such as `Eliz...B` or `Eliz...E`.
- When multiple names share the same first four characters, surname initials disambiguate them; names without surnames use a differing final letter when available.
- Quick Fill wraps into two rows on narrow portrait screens.
- Player-name inputs use mobile autofill/autocorrect blockers.
- Score inputs use the same mobile suggestion-bar blockers while remaining numeric fields.
- Setup, settings, group-name, and Add Player controls now use the same protections consistently.
- Name fields automatically capitalize name parts when the user leaves the field.
- The archive-retention label now follows the selected settings value.