import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useGameSessionStore, type ACEConfig } from './gameSession'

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
    expect(localStorage.getItem('ace_active_session')).not.toBeNull()
    expect(localStorage.getItem('swipe_game_history')).toBeNull()
  })

  it('discards an untouched session when it is paused', () => {
    const store = startSession()

    store.pauseCurrentSession()

    expect(store.isActive).toBe(false)
    expect(store.players).toHaveLength(0)
    expect(localStorage.getItem('ace_active_session')).toBeNull()
    expect(localStorage.getItem('swipe_game_history')).toBeNull()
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

  it('resumes a paused session and saves later score edits', () => {
    const store = startSession()
    completeFirstRound(store)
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
})
