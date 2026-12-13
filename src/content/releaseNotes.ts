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
    date: null,
    draft: true,
    changes: [
      {
        title: 'Manage players',
        description: 'On individual score pages, tap a player’s name to edit it, move them, or remove them and their scores. Hover over a name to see it in full.',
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
        title: 'Name your teams',
        description: 'In ACE single-team-input games, use the pencil to give each team a custom name. Team wording and labels are clearer throughout setup and scoring.',
      },
      {
        title: 'Team results',
        description: 'Final team results show members beneath their team names and rank teams by total score, including in Canasta. Some older shared-score games may not have saved member names.',
      },
      {
        title: 'Next Round on mobile',
        description: 'The Next Round button now appears above the other score-page actions on smaller screens.',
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
