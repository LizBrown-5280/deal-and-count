export type CanastaTeamId = 'teamWe' | 'teamThey'
export type CanastaSessionType = 'myTeamOnly' | 'bothTeams' | 'totalScoresOnly'
export type CanastaHandId = 'hand1' | 'hand2' | 'hand3' | 'hand4'

export interface CanastaSetup {
  sessionType: CanastaSessionType
  players: Array<{ id: number; name: string; team: CanastaTeamId }>
  starterPlayerId: number
}

export interface CanastaHandInputs {
  allRequirements: boolean
  requirement7s: number
  requirement5s: number
  requirementWilds: number
  requirementCleans: number
  requirementDirtys: number
  red3s: number
  wentOut: boolean
  fastClean10Books: number
  fastClean5Books: number
  fastCleanABooks: number
  cardCount: number
  penaltyCount: number
  manualBigCount: number | null
  manualCardCount: number | null
  manualPenaltyCount: number | null
}

export interface CanastaHandTotals {
  bigCount: number
  fastCount: number
  cardCount: number
  penaltyCount: number
  total: number
}

export interface CanastaSessionEnvelope {
  sessionId: number
  createdAt: number
  updatedAt: number
  sessionType: CanastaSessionType
  activeHand: CanastaHandId
  handState: Record<CanastaHandId, Record<CanastaTeamId, CanastaHandInputs>>
  schemaVersion: number
}

export function createEmptyCanastaHandInputs(): CanastaHandInputs {
  return {
    allRequirements: false,
    requirement7s: 0,
    requirement5s: 0,
    requirementWilds: 0,
    requirementCleans: 0,
    requirementDirtys: 0,
    red3s: 0,
    wentOut: false,
    fastClean10Books: 0,
    fastClean5Books: 0,
    fastCleanABooks: 0,
    cardCount: 0,
    penaltyCount: 0,
    manualBigCount: null,
    manualCardCount: null,
    manualPenaltyCount: null,
  }
}

export function createEmptyCanastaSession(
  sessionType: CanastaSessionType,
  now: number = Date.now(),
): CanastaSessionEnvelope {
  const hands = {} as CanastaSessionEnvelope['handState']
  for (const handId of ['hand1', 'hand2', 'hand3', 'hand4'] as CanastaHandId[]) {
    hands[handId] = {
      teamWe: createEmptyCanastaHandInputs(),
      teamThey: createEmptyCanastaHandInputs(),
    }
  }

  return {
    sessionId: now,
    createdAt: now,
    updatedAt: now,
    sessionType,
    activeHand: 'hand1',
    handState: hands,
    schemaVersion: 1,
  }
}
