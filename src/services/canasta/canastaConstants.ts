import type { CanastaHandId, CanastaSessionType, CanastaTeamId } from '@/types/canasta'

export const CANASTA_HANDS: Array<{ id: CanastaHandId; label: string }> = [
  { id: 'hand1', label: '1' },
  { id: 'hand2', label: '2' },
  { id: 'hand3', label: '3' },
  { id: 'hand4', label: '4' },
]

export const CANASTA_TEAMS: Array<{ id: CanastaTeamId; label: string }> = [
  { id: 'teamWe', label: 'We' },
  { id: 'teamThey', label: 'Them' },
]

export const CANASTA_SESSION_TYPES: Array<{ id: CanastaSessionType; label: string }> = [
  { id: 'myTeamOnly', label: "My Team Full Scoring + Opponent's Totals" },
  { id: 'bothTeams', label: 'Both Teams Full Scoring' },
  { id: 'totalScoresOnly', label: 'Both Teams Totals Only' },
]

export const CANASTA_POINTS = {
  cleanSevens: 5000,
  cleanFives: 3000,
  wilds: 2500,
  clean: 500,
  dirty: 300,
  wentOut: 200,
  allRequirements: 11300,
  fastCleanTens: 70,
  fastCleanFives: 35,
  fastCleanAces: 140,
  redThree: 100,
  redThreeBook: 1000,
} as const
