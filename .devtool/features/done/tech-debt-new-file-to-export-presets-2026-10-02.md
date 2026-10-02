---
id: "tech-debt-new-file-to-export-presets-2026-10-02"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-10-02T17:16:59.878Z"
modified: "2026-10-02T19:26:33.000Z"
completedAt: "2026-10-02T19:26:33.000Z"
labels: []
order: "a0"
---
# Tech debt: new file to export presets

Ok. I realize that we removed the Swipe View page, which is fine since we are using the AceGameView.vue for all. And that the ACE view file contains a const `acePresets` to hold all the preset objects.  But I have an issue with this. When we add more games, which use ACE, this object will get rather lengthy. I want to break out the presets into one new file that is imported and that file exports indiviual score pad presets. It'll make it will make the view code less cluttered and easier to add a new game.  that new file should be told which game preset to export.

Progress:

- Moved the preset definitions into `src/components/ace/acePresets.ts` and added `getAcePreset(mode)` as the game-keyed selector.
- Preserved the existing Swipe preset values; Adaptive returns no preset and keeps its configurable setup.
- Added direct selector tests. Full validation passes: 50 unit tests, 1 Playwright smoke, type-check, Oxlint, ESLint, and production build.
- Confirmed API: pass the game mode to `getAcePreset(mode)` and return that game's preset.