export type GameMode = 'swipe' | 'adaptive'

export const activeSessionStorageKey = (mode: GameMode) => `ace_active_session_${mode}`

export type SessionStatus = 'active' | 'paused' | 'not_completed' | 'completed'

export interface SessionStateFields {
  isActive: boolean
  isCompleted: boolean
  completedRounds: number
}

export interface PersistedSession extends SessionStateFields {
  id: string
  startedAt: number
  config: {
    mode: GameMode
    winCondition: 'lowest_wins' | 'highest_wins'
    reportingMode: 'individual_inputs' | 'shared_team_input'
    groupingStyle: 'single_person_scoring' | 'alternating_seats' | 'block_seats'
    totalRounds: number
    totalGroups?: number
    maxPlayers?: number | null
    allowDropIns?: boolean
    useQuickFill: boolean
    quickFillAmount: number
  }
  players: Array<{
    seatIndex: number
    playerName: string
    assignedTeamId: number
    teamName?: string
    teamMembers?: string[]
    teamMembersIncomplete?: boolean
  }>
  rounds: Array<{
    roundNumber: number
    scores: Record<string, number | null>
  }>
  currentRoundIndex: number
  firstStarterSeatIndex?: number | null
  currentStarterSeatIndex?: number | null
  setupGroups?: Array<{ name: string; players: string[] }>
  finalScores: Record<string, number>
  completedCleanly: boolean
  status?: SessionStatus
}

export const getSessionStatus = ({ isActive, isCompleted, completedRounds, totalRounds }: SessionStateFields & { totalRounds?: number }): SessionStatus => {
  if (isCompleted) {
    return totalRounds !== undefined && completedRounds < totalRounds ? 'not_completed' : 'completed'
  }
  if (isActive) return 'active'
  return 'paused'
}

export const sessionStatusLabel: Record<SessionStatus, string> = {
  active: 'In Progress',
  paused: 'Paused',
  not_completed: 'Ended Early',
  completed: 'Completed'
}

export const gameModeLabel: Record<GameMode, string> = {
  swipe: 'SWIPE',
  adaptive: 'ACE'
}
