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
    date: null,
    draft: true,
    changes: [
      {
        title: 'Responsive typography across screens',
        description: 'Text is more consistent across the home, setup, settings, dialog, and results screens, with sizes suited to phones, touch-oriented tablets, and desktops.',
      },
      {
        title: 'More readable scoring on tablets',
        description: 'ACE and Swipe scorepads use larger text on touch-oriented tablets, including player names, scores, totals, and controls. Scoring text is also easier to read on other larger screens.',
      },
      {
        title: 'Easier quick fill and score controls',
        description: 'On wider tablets and desktops, winner quick-fill buttons expand to show full player names. Score controls now follow the same visual and keyboard order across screen sizes.',
      },
      {
        title: 'Roomier home page',
        description: 'Score pad cards have more room for text on larger screens, with rows centered and arranged to fit the available space. The phone layout remains a single column.',
      },
      {
        title: 'Clearer saved-game cards',
        description: 'Session cards give dates and game status more room on phones, tablets, and desktops. Canasta cards show the scoring mode beneath the date.',
      },
      {
        title: 'Pick up where you left off',
        description: 'Paused games remain available to resume after starting another game. If you refresh or leave the app during a game, you can return to your saved scores, even in the first round.',
      },
      {
        title: 'Games ended early',
        description: 'ACE and Swipe games ended before the final round appear in Historic Games as Ended Early. You can review their scores, but they cannot be resumed. Older unfinished games previously labeled ended early remain available to resume.',
      },
    ],
  },
  {
    version: '0.13.0',
    date: '2026-12-13',
    draft: false,
    changes: [
      {
        title: 'Score controls stay in reach',
        description: 'In ACE and its presets, player rows scroll while the bottom action bar and column headings stay visible. Phone action buttons now share one horizontal row, keeping Next Round and the other actions together.',
      },
      {
        title: 'More room on larger screens',
        description: 'Score tables use more of the available tablet and desktop width. At widths of 1280px and up, player names and score fields use 16px text, with room for all 12 Swipe rounds at normal zoom. Smaller screens and ACE games with more rounds can still scroll horizontally.',
      },
      {
        title: 'Readability and easier navigation',
        description: 'Touch-friendly action buttons and clearer keyboard focus make scoring easier to navigate. Enlarged text can scroll rather than being squeezed to fit. Advancing a round brings the first player back into view and focuses their next score field.',
      },
      {
        title: 'Sort by totals',
        description: 'In ACE and its presets, click Totals to show leaders first using your Winning Score setting. Click again to reverse the order, then once more to restore seating order. Names, round scores, and totals move together without changing seating or starting-player rotation.',
      },
      {
        title: 'Steady score entry',
        description: 'Sorted rows stay in place while you enter scores. Successfully advancing to the next round restores seating order before focusing the first score field; missing scores leave the current order unchanged.',
      },
      {
        title: 'Consistent Totals labels',
        description: 'ACE score sheets now use Totals in either column position, with matching Totals Column Placement wording in Settings.',
      },
      {
        title: 'A clearer update announcement',
        description: 'A bold, amber-accented What’s New announcement makes updates easier to spot. It stays for 10 seconds with a countdown, or you can close it early using the touch-friendly × button.',
      },
      {
        title: 'Unread release-note reminders',
        description: 'Yellow dots on the Settings gear and Release Notes link guide you to unread updates. They stay after the announcement closes and clear together when you open Release Notes. Your read status is remembered on each browser or device.',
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
