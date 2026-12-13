export type GameMode = 'swipe' | 'adaptive'

export const activeSessionStorageKey = (mode: GameMode) => `ace_active_session_${mode}`

export type SessionStatus = 'active' | 'paused' | 'not_completed' | 'completed'

export const SESSION_GRACE_PERIOD_MS = 4 * 60 * 60 * 1000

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

export const getSessionStatus = ({ isActive, isCompleted, startedAt = Date.now(), status }: SessionStateFields & { startedAt?: number; status?: SessionStatus }): SessionStatus => {
  if (status === 'not_completed') return 'not_completed'
  if (isCompleted) return 'completed'
  if (isActive) return 'active'
  if (Date.now() - startedAt >= SESSION_GRACE_PERIOD_MS) return 'not_completed'
  return 'paused'
}

export const sessionStatusLabel: Record<SessionStatus, string> = {
  active: 'In Progress',
  paused: 'Paused',
  not_completed: 'Not Completed',
  completed: 'Completed'
}

export const gameModeLabel: Record<GameMode, string> = {
  swipe: 'SWIPE',
  adaptive: 'ACE'
}
