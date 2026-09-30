import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useGameSessionStore, type ACEConfig } from './gameSession'
import { getSessionStatus } from '@/types/gameSession'

const swipeConfig: ACEConfig = {
  mode: 'swipe',
  winCondition: 'lowest_wins',
  reportingMode: 'individual_inputs',
  groupingStyle: 'single_person_scoring',
  totalRounds: 3,
  useQuickFill: true,
  quickFillAmount: -10
}

const startSession = () => {
  const store = useGameSessionStore()
  store.initializeSession(swipeConfig, ['Alex', 'Sam'])
  return store
}

const completeFirstRound = (store: ReturnType<typeof useGameSessionStore>) => {
  store.updateCellScore(1, '1', -10)
  store.updateCellScore(1, '2', 5)
  store.completedRounds = 1
  store.currentRoundIndex = 2
  store.persistCurrentSession()
}

describe('game session lifecycle', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('starts in the scratchpad without adding an unplayed session to history', () => {
    const store = startSession()

    expect(store.isActive).toBe(true)
    expect(store.players).toHaveLength(2)
    expect(localStorage.getItem('ace_active_session_swipe')).not.toBeNull()
    expect(localStorage.getItem('swipe_game_history')).toBeNull()
  })

  it('discards an untouched session when it is paused', () => {
    const store = startSession()

    store.pauseCurrentSession()

    expect(store.isActive).toBe(false)
    expect(store.players).toHaveLength(0)
    expect(localStorage.getItem('ace_active_session_swipe')).toBeNull()
    expect(localStorage.getItem('swipe_game_history')).toBeNull()
  })

  it('removes a reopened untouched session from history when it is cancelled', () => {
    const store = startSession()
    const sessionId = store.startedAt?.toString()
    localStorage.setItem('swipe_game_history', JSON.stringify([{
      id: sessionId,
      startedAt: store.startedAt,
      config: swipeConfig,
      players: store.players,
      rounds: store.rounds,
      currentRoundIndex: 1,
      completedRounds: 0,
      isActive: false,
      isCompleted: false,
      completedCleanly: false
    }]))

    store.loadSessionById(sessionId || '', 'swipe')
    store.pauseCurrentSession()

    expect(JSON.parse(localStorage.getItem('swipe_game_history') || '[]')).toHaveLength(0)
    expect(localStorage.getItem('ace_active_session_swipe')).toBeNull()
  })

  it('archives a played session when it is paused', () => {
    const store = startSession()
    completeFirstRound(store)

    store.pauseCurrentSession()
    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')

    expect(history).toHaveLength(1)
    expect(history[0].completedRounds).toBe(1)
    expect(history[0].isActive).toBe(false)
    expect(history[0].completedCleanly).toBe(false)
  })

  it('archives an early-ended session as completed before all rounds are played', () => {
    const store = startSession()
    store.updateCellScore(1, '1', -10)
    store.updateCellScore(1, '2', 5)
    store.completedRounds = 1
    store.currentRoundIndex = 2
    store.isCompleted = true

    store.endCurrentSession()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(history).toHaveLength(1)
    expect(history[0].completedRounds).toBe(1)
    expect(history[0].isCompleted).toBe(true)
    expect(history[0].completedCleanly).toBe(true)
    expect(history[0].isActive).toBe(false)
    expect(store.players).toHaveLength(0)
    expect(localStorage.getItem('ace_active_session_swipe')).toBeNull()
  })

  it('loads a completed session as inactive for read-only viewing', () => {
    const store = startSession()
    store.updateCellScore(1, '1', -10)
    store.updateCellScore(1, '2', 5)
    store.completedRounds = 1
    store.currentRoundIndex = 2
    store.isCompleted = true
    store.endCurrentSession()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    store.loadSessionById(history[0].id, 'swipe')

    expect(store.isCompleted).toBe(true)
    expect(store.isActive).toBe(false)
    expect(localStorage.getItem('ace_active_session_swipe')).toBeNull()
  })

  it('adds a late player after an existing player with optional median history', () => {
    const store = startSession()
    completeFirstRound(store)
    store.currentRoundIndex = 2
    store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: 1,
      joinCurrentRound: true,
      previousScoreMode: 'median',
      groupIndex: null
    })

    expect(store.players.map(player => player.playerName)).toEqual(['Alex', 'Taylor', 'Sam'])
    expect(store.players.find(player => player.playerName === 'Taylor')?.seatIndex).toBe(3)
    expect(store.rounds[0]?.scores['3']).toBe(-2.5)
    expect(store.rounds[1]?.scores['3']).toBeNull()
  })

  it('resumes a paused session and saves later score edits', () => {
    const store = startSession()
    completeFirstRound(store)
    store.startedAt = Date.now() - 1000
    store.pauseCurrentSession()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    const sessionId = history[0].id

    store.loadSessionById(sessionId, 'swipe')
    store.updateCellScore(2, '1', 8)
    store.completedRounds = 2
    store.currentRoundIndex = 3
    store.persistCurrentSession()

    const updatedHistory = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(store.isActive).toBe(true)
    expect(updatedHistory[0].completedRounds).toBe(2)
    expect(updatedHistory[0].rounds[1].scores['1']).toBe(8)
  })

  it('marks a paused session as not completed after four hours without deleting it', () => {
    const store = startSession()
    completeFirstRound(store)
    store.pauseCurrentSession()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    history[0].startedAt = Date.now() - (4 * 60 * 60 * 1000 + 1)
    localStorage.setItem('swipe_game_history', JSON.stringify(history))

    const reloadedHistory = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(getSessionStatus(reloadedHistory[0])).toBe('not_completed')
    expect(reloadedHistory).toHaveLength(1)
  })

  it('keeps a paused session paused when a replacement setup is abandoned', () => {
    const store = startSession()
    completeFirstRound(store)
    store.startedAt = Date.now() - 1000
    store.pauseCurrentSession()

    store.initializeSession(swipeConfig, ['Taylor', 'Jordan'])
    store.pauseCurrentSession()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(history.find((game: { players: Array<{ playerName: string }> }) => game.players[0]?.playerName === 'Alex').status).toBe('paused')
  })

  it('marks the previous paused session not completed after the replacement completes round one', () => {
    const store = startSession()
    completeFirstRound(store)
    store.startedAt = Date.now() - 1000
    store.pauseCurrentSession()

    store.initializeSession(swipeConfig, ['Taylor', 'Jordan'])
    store.updateCellScore(1, '1', -10)
    store.updateCellScore(1, '2', 4)
    store.completeCurrentRound()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(history.find((game: { players: Array<{ playerName: string }> }) => game.players[0]?.playerName === 'Alex').status).toBe('not_completed')
  })

  it('assigns alternating seats across the configured ACE group count', () => {
    const store = useGameSessionStore()
    store.initializeSession({
      ...swipeConfig,
      mode: 'adaptive',
      groupingStyle: 'alternating_seats',
      totalGroups: 3
    }, ['Alex', 'Sam', 'Lee', 'Jo', 'Max', 'Kim'])

    expect(store.players.map(player => player.assignedTeamId)).toEqual([1, 2, 3, 1, 2, 3])
    expect(store.teamTotals).toEqual({ 1: 0, 2: 0, 3: 0 })
  })
})
