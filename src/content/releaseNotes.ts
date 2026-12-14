export interface ReleaseNote {
  version: string
  date: string | null
  draft: boolean
  changes: { title: string; description: string }[]
}

// Drafts are visible for review but do not trigger the startup announcement.
export const releaseNotes: ReleaseNote[] = [
  {
    version: '0.14.0',
    date: '2026-12-14',
    draft: false,
    changes: [
      {
        title: 'Resume your games',
        description: 'Paused games remain available even after you start another game. If ACE or Swipe is interrupted by a refresh or closing the app, your scores are saved, even in the first round.',
      },
      {
        title: 'Games ended early',
        description: 'ACE and Swipe games ended early are saved in Historic Games for viewing only. After completing a round, use Pause Game instead if you want to continue later.',
      },
      {
        title: 'A clearer layout',
        description: 'Updated layouts make the app easier to read on phones, tablets, and computers.',
      },
    ],
  },
  {
    version: '0.13.0',
    date: '2026-12-13',
    draft: false,
    changes: [
      {
        title: 'Easier scoring',
        description: 'ACE and Swipe score pages are easier to read, with headings and controls kept in view as you scroll.',
      },
      {
        title: 'Sort by totals',
        description: 'Tap Totals in ACE or Swipe to sort by score, reverse the order, or return to seating order. Advancing a round restores seating order.',
      },
      {
        title: 'Update reminders',
        description: 'An announcement and yellow dots let you know when new release notes are available in Settings.',
      },
    ],
  },
  {
    version: '0.12.0',
    date: '2026-12-12',
    draft: false,
    changes: [
      {
        title: 'Manage players',
        description: 'On individual score pages, tap a player’s name to edit or move them, or remove them and their scores.',
      },
      {
        title: 'Drop-in players',
        description: 'Add players during a game and optionally fill earlier rounds with average scores. You can turn off drop-ins in ACE or Swipe setup.',
      },
      {
        title: 'Choose the starting player',
        description: 'On individual score pages, tap START before the first round is complete to choose who begins. The marker rotates each round.',
      },
      {
        title: 'Teams',
        description: 'In ACE, name teams when scoring by team or seating teammates together. Final team results show members and rankings, including in Canasta.',
      },
      {
        title: 'Setup and saved games',
        description: 'Return to setup before advancing past the first round; any entered scores will be cleared. Resumable and historic games appear in separate lists.',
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
