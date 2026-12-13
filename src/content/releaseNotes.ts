export interface ReleaseNote {
  version: string
  date: string | null
  draft: boolean
  changes: { title: string; description: string }[]
}

// Drafts are visible for review but do not trigger the startup announcement.
export const releaseNotes: ReleaseNote[] = [
  {
    version: '0.12.0',
    date: '2026-12-12',
    draft: false,
    changes: [
      {
        title: 'Manage players',
        description: 'On individual score pages, tap a player’s name to edit, move, or remove them and their scores. Hover over or focus a shortened name to see it in full.',
      },
      {
        title: 'Choose the starting player',
        description: 'On individual score pages, tap START to choose who begins before the first round is complete. The marker rotates each round; if the current starter is removed, the next player starts.',
      },
      {
        title: 'Fill with average scores',
        description: 'When adding a player after the first round, fill their earlier scores using the rounded average of current player totals.',
      },
      {
        title: 'Allow drop-ins',
        description: 'ACE and Swipe allow drop-ins by default, including in team games. Turn off Allow Drop-Ins in setup to hide the Add Player button beneath the player column.',
      },
      {
        title: 'Name your teams',
        description: 'In ACE team games with single team input or individually scored teams sitting together, use the pencil to give each team a custom name. Team wording and labels are clearer throughout setup and scoring.',
      },
      {
        title: 'Back to Setup',
        description: 'Before advancing past round 1, return to setup with your game details filled in. Confirm before clearing any entered scores. In Canasta, selecting a later round locks setup; older saved games may remain locked to protect scores.',
      },
      {
        title: 'Team results',
        description: 'Final team results show members beneath their team names and rank teams by total score, including in Canasta. Some older shared-score games may not have saved member names.',
      },
      {
        title: 'Score-page improvements',
        description: 'On smaller screens, Next Round appears above the other actions, and totals placed beside players stay aligned. After advancing, focus moves to the first score field in the new round.',
      },
      {
        title: 'Organized game list',
        description: 'Resumable games and historic games now appear in separate sections. A one-point score is labeled pt instead of pts.',
      },
      {
        title: 'Release notes',
        description: 'Find the latest changes in a game’s Settings, even offline. A brief announcement lets you know when the app has been updated.',
      },
    ],
  },
]

export function newestReleaseNotes(notes: ReleaseNote[]): ReleaseNote[] {
  return [...notes].sort((a, b) => {
    const aParts = a.version.split('.').map(Number)
    const bParts = b.version.split('.').map(Number)
    for (let index = 0; index < 3; index++) {
      const difference = (bParts[index] ?? 0) - (aParts[index] ?? 0)
      if (difference !== 0) return difference
    }
    return 0
  })
}
