import { beforeEach, describe, expect, it, vi } from 'vitest'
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
  store.completeCurrentRound()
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

  it('preserves shared team members in active and saved sessions', () => {
    const store = useGameSessionStore()
    const config: ACEConfig = { ...swipeConfig, mode: 'adaptive', reportingMode: 'shared_team_input', groupingStyle: 'block_seats', totalGroups: 2 }
    store.initializeSession(config, ['Alex', 'Sam', 'Taylor'], [
      { name: 'Fire', players: ['Alex', 'Sam'] },
      { name: 'Ice', players: ['Taylor'] },
    ])
    store.loadPersistedSession('adaptive')
    expect(store.players.map(player => player.teamMembers)).toEqual([['Alex', 'Sam'], ['Taylor']])
    store.updateCellScore(1, 'team_1', 10)
    store.updateCellScore(1, 'team_2', 20)
    store.completeCurrentRound()
    store.pauseCurrentSession()
    const history = JSON.parse(localStorage.getItem('adaptive_game_history') || '[]')
    store.loadSessionById(history[0].id, 'adaptive')
    expect(store.players.map(player => player.teamMembers)).toEqual([['Alex', 'Sam'], ['Taylor']])
  })

  it('restores edited roster and starter when restarting setup without duplicating a page', () => {
    const store = startSession()
    const originalId = store.startedAt
    store.setFirstStarter(2)
    store.updatePlayer(1, 'Alexandra', null)
    store.updateCellScore(1, '2', 7)
    const setup = store.getSetupValues()
    expect(setup.playerNames).toEqual(['Sam', 'Alexandra'])
    store.clearScoresForSetup()
    expect(store.rounds[0]?.scores).toEqual({ '1': null, '2': null })
    store.initializeSession(setup.config, setup.playerNames, setup.structuredGroups, true)
    expect(store.startedAt).toBe(originalId)
    expect(store.players.map(player => player.playerName)).toEqual(['Sam', 'Alexandra'])
    expect(store.players.find(player => player.seatIndex === store.firstStarterSeatIndex)?.playerName).toBe('Sam')
    expect(JSON.parse(localStorage.getItem('swipe_game_history') || '[]')).toHaveLength(1)
  })

  it('retains block and shared team setup including empty team names', () => {
    const store = useGameSessionStore()
    const blockConfig: ACEConfig = { ...swipeConfig, mode: 'adaptive', groupingStyle: 'block_seats', totalGroups: 3 }
    const groups = [
      { name: 'Fire', players: ['Alex'] },
      { name: 'Ice', players: ['Alex'] },
      { name: 'Water', players: [] }
    ]
    store.initializeSession(blockConfig, ['Alex', 'Alex'], groups)
    expect(store.players.map(player => player.assignedTeamId)).toEqual([1, 2])
    store.loadPersistedSession('adaptive')
    expect(store.getSetupValues().structuredGroups).toEqual(groups)

    store.initializeSession({ ...blockConfig, reportingMode: 'shared_team_input' }, ['Alex', 'Alex'], groups)
    store.loadPersistedSession('adaptive')
    expect(store.getSetupValues().structuredGroups).toEqual(groups)
  })

  it('adds shared-score drop-ins to the team roster without creating score cells', () => {
    const store = useGameSessionStore()
    const teamConfig: ACEConfig = { ...swipeConfig, mode: 'adaptive', reportingMode: 'shared_team_input', groupingStyle: 'alternating_seats', totalGroups: 2 }
    store.initializeSession(teamConfig, ['Alex', 'Sam'], [
      { name: 'Fire', players: ['Alex'] }, { name: 'Ice', players: ['Sam'] }
    ])
    store.updateCellScore(1, 'team_1', 10)
    store.addLatePlayer({ playerName: 'Taylor', groupIndex: 0, afterSeatIndex: null, joinCurrentRound: true, previousScoreMode: 'blank' })
    expect(store.players[0]?.teamMembers).toEqual(['Alex', 'Taylor'])
    expect(store.rounds[0]?.scores).toEqual({ team_1: 10, team_2: null })
    store.loadPersistedSession('adaptive')
    expect(store.players[0]?.teamMembers).toEqual(['Alex', 'Taylor'])
  })

  it('keeps the current starter when an alternating-team drop-in is seated before them', () => {
    const store = useGameSessionStore()
    const teamConfig: ACEConfig = { ...swipeConfig, mode: 'adaptive', groupingStyle: 'alternating_seats', totalGroups: 2 }
    store.initializeSession(teamConfig, ['Alex', 'Sam'])
    store.addLatePlayer({ playerName: 'Taylor', groupIndex: 1, afterSeatIndex: 'first', joinCurrentRound: true, previousScoreMode: 'blank' })
    expect(store.starterTrackingByRound[1]).toBe(1)
    store.loadPersistedSession('adaptive')
    expect(store.starterTrackingByRound[1]).toBe(1)
    const setup = store.getSetupValues()
    store.clearScoresForSetup()
    store.initializeSession(setup.config, setup.playerNames, setup.structuredGroups, true, setup.assignedTeamIds)
    expect(store.players.find(player => player.seatIndex === store.starterTrackingByRound[1])?.playerName).toBe('Alex')
    store.completeCurrentRound()
    expect(store.players.find(player => player.seatIndex === store.starterTrackingByRound[2])?.playerName).toBe('Sam')
  })

  it('retains an indication of missing historical team members when a drop-in joins', () => {
    const store = useGameSessionStore()
    const teamConfig: ACEConfig = { ...swipeConfig, mode: 'adaptive', reportingMode: 'shared_team_input', groupingStyle: 'alternating_seats', totalGroups: 2 }
    store.initializeSession(teamConfig, ['Alex', 'Sam'], [
      { name: 'Fire', players: ['Alex'] }, { name: 'Ice', players: ['Sam'] }
    ])
    delete store.players[0]!.teamMembers
    store.addLatePlayer({ playerName: 'Taylor', groupIndex: 0, afterSeatIndex: null, joinCurrentRound: true, previousScoreMode: 'blank' })
    expect(store.players[0]).toMatchObject({ teamMembers: ['Taylor'], teamMembersIncomplete: true })
  })

  it('does not clear scores after the first round has been completed', () => {
    const store = startSession()
    completeFirstRound(store)
    expect(() => store.clearScoresForSetup()).toThrow('Setup cannot be changed after the first round.')
    expect(store.rounds[0]?.scores).toEqual({ '1': -10, '2': 5 })
  })

  it('restores scores and scratchpad if saving the return to setup fails', () => {
    const store = startSession()
    store.updateCellScore(1, '1', -10)
    const scratchpad = localStorage.getItem('ace_active_session_swipe')
    const originalSetItem = Storage.prototype.setItem
    const save = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'swipe_game_history') throw new DOMException('Storage full', 'QuotaExceededError')
      return originalSetItem.call(this, key, value)
    })
    expect(() => store.clearScoresForSetup()).toThrow('Storage full')
    expect(store.rounds[0]?.scores['1']).toBe(-10)
    expect(localStorage.getItem('ace_active_session_swipe')).toBe(scratchpad)
    save.mockRestore()
  })

  it('preserves a first-round session when it is paused', () => {
    const store = startSession()
    store.updateCellScore(1, '1', 17)

    store.pauseCurrentSession()

    expect(store.isActive).toBe(false)
    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(history[0].status).toBe('paused')
    expect(history[0].rounds[0].scores['1']).toBe(17)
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
    store.discardCurrentSession()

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

  it('adds a late player after an existing player with a rounded average total', () => {
    const store = startSession()
    completeFirstRound(store)
    store.currentRoundIndex = 2
    store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: 1,
      joinCurrentRound: true,
      previousScoreMode: 'average',
      groupIndex: null
    })

    expect(store.players.map(player => player.playerName)).toEqual(['Alex', 'Taylor', 'Sam'])
    expect(store.players.find(player => player.playerName === 'Taylor')?.seatIndex).toBe(3)
    expect(store.rounds[0]?.scores['3']).toBe(-3)
    expect(store.rounds[1]?.scores['3']).toBeNull()
  })

  it('spreads the rounded mean of current totals across previous rounds', () => {
    const store = startSession()
    store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: null,
      joinCurrentRound: true,
      previousScoreMode: 'blank',
      groupIndex: null
    })
    store.updateCellScore(1, '1', -10)
    store.updateCellScore(1, '2', 5)
    store.updateCellScore(1, '3', 20)
    store.updateCellScore(2, '1', 3)
    store.updateCellScore(2, '2', 8)
    store.updateCellScore(2, '3', 1)
    store.currentRoundIndex = 3
    store.updateCellScore(3, '1', 2)

    store.addLatePlayer({
      playerName: 'Jordan',
      afterSeatIndex: null,
      joinCurrentRound: true,
      previousScoreMode: 'average',
      groupIndex: null
    })

    expect(store.rounds.map(round => round.scores['4'])).toEqual([5, 5, null])
    expect(store.individualTotals['4']).toBe(10)
    expect(store.individualTotals['1']).toBe(-5)
    expect(store.individualTotals['2']).toBe(13)
    expect(store.individualTotals['3']).toBe(21)
  })

  it('distributes negative remainders without changing the rounded total', () => {
    const store = useGameSessionStore()
    store.initializeSession({ ...swipeConfig, totalRounds: 4 }, ['Alex', 'Sam'])
    store.updateCellScore(1, '1', -10)
    store.updateCellScore(1, '2', -5)
    store.currentRoundIndex = 4
    store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: null,
      joinCurrentRound: true,
      previousScoreMode: 'average',
      groupIndex: null
    })

    expect(store.rounds.map(round => round.scores['3'])).toEqual([-3, -3, -2, null])
    expect(store.individualTotals['3']).toBe(-8)
  })

  it('rejects average scores before any round has been completed', () => {
    const store = startSession()
    expect(() => store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: null,
      joinCurrentRound: true,
      previousScoreMode: 'average',
      groupIndex: null
    })).toThrow('Average scores are available after the first round.')
    expect(store.players.map(player => player.playerName)).toEqual(['Alex', 'Sam'])
  })

  it('can add a late player in the first position without changing existing scores', () => {
    const store = startSession()
    completeFirstRound(store)
    store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: 'first',
      joinCurrentRound: true,
      previousScoreMode: 'blank',
      groupIndex: null
    })

    expect(store.players.map(player => player.playerName)).toEqual(['Taylor', 'Alex', 'Sam'])
    expect(store.rounds[0]?.scores).toEqual({ '1': -10, '2': 5, '3': null })
    expect(store.starterTrackingByRound[1]).toBe(1)
  })

  it('renames and moves a player without reassigning scores, and persists the changes', () => {
    const store = startSession()
    completeFirstRound(store)
    store.updatePlayer(2, 'Samantha', 'unchanged')
    expect(store.players.map(player => player.playerName)).toEqual(['Alex', 'Samantha'])

    store.updatePlayer(2, 'Samantha', 'first')
    expect(store.players.map(player => player.playerName)).toEqual(['Samantha', 'Alex'])
    expect(store.rounds[0]?.scores).toEqual({ '1': -10, '2': 5 })
    expect(store.starterTrackingByRound[1]).toBe(1)

    const saved = JSON.parse(localStorage.getItem('ace_active_session_swipe') || '{}')
    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(saved.players.map((player: { playerName: string }) => player.playerName)).toEqual(['Samantha', 'Alex'])
    expect(history[0].rounds[0].scores).toEqual({ '1': -10, '2': 5 })
    expect(history[0].players[0].playerName).toBe('Samantha')

    store.updatePlayer(2, 'Samantha', null)
    expect(store.players.map(player => player.playerName)).toEqual(['Alex', 'Samantha'])
  })

  it('deletes only the selected player and their scores while retaining at least two players', () => {
    const store = startSession()
    completeFirstRound(store)
    store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: null,
      joinCurrentRound: true,
      previousScoreMode: 'blank',
      groupIndex: null
    })
    store.updateCellScore(1, '3', 7)
    store.updateCellScore(2, '3', 4)
    store.deletePlayer(3)

    expect(store.players.map(player => player.playerName)).toEqual(['Alex', 'Sam'])
    expect(store.rounds[0]?.scores).toEqual({ '1': -10, '2': 5 })
    expect(store.rounds[1]?.scores).toEqual({ '1': null, '2': null })
    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(history[0].rounds[0].scores).toEqual({ '1': -10, '2': 5 })
    expect(() => store.deletePlayer(2)).toThrow('At least two players must remain.')
    expect(store.players).toHaveLength(2)
  })

  it('reports a storage failure when player changes cannot be saved', () => {
    const store = startSession()
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })

    try {
      store.updatePlayer(1, 'Alexander', 'unchanged')
      expect(store.players[0]?.playerName).toBe('Alexander')
      expect(store.errorMessage).toContain('could not save the player changes')
    } finally {
      setItem.mockRestore()
    }
  })

  it('uses the first player by default and rotates from a chosen starter without changing scores', () => {
    const store = startSession()
    store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: null,
      joinCurrentRound: true,
      previousScoreMode: 'blank',
      groupIndex: null
    })
    store.updateCellScore(1, '1', -10)
    expect(store.firstStarterSeatIndex).toBe(1)
    expect(Object.values(store.starterTrackingByRound)).toEqual([1, 2, 3])

    store.setFirstStarter(2)
    expect(Object.values(store.starterTrackingByRound)).toEqual([2, 3, 1])
    expect(store.rounds[0]?.scores['1']).toBe(-10)
    store.updatePlayer(2, 'Samantha', 'first')
    expect(store.firstStarterSeatIndex).toBe(2)
    expect(Object.values(store.starterTrackingByRound)).toEqual([2, 1, 3])
  })

  it('persists the selected starter for active, paused, and completed sessions', () => {
    const store = startSession()
    store.setFirstStarter(2)
    expect(localStorage.getItem('swipe_game_history')).toBeNull()
    const saved = JSON.parse(localStorage.getItem('ace_active_session_swipe') || '{}')
    expect(saved.firstStarterSeatIndex).toBe(2)
    store.firstStarterSeatIndex = 1
    store.loadPersistedSession('swipe')
    expect(store.firstStarterSeatIndex).toBe(2)

    completeFirstRound(store)
    store.pauseCurrentSession()
    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    store.firstStarterSeatIndex = 1
    store.loadSessionById(history[0].id, 'swipe')
    expect(store.firstStarterSeatIndex).toBe(2)
    expect(store.starterTrackingByRound[2]).toBe(1)

    store.isCompleted = true
    store.endCurrentSession()
    const completed = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(completed[0].firstStarterSeatIndex).toBe(2)
    store.loadSessionById(completed[0].id, 'swipe')
    expect(store.firstStarterSeatIndex).toBe(2)
  })

  it('defaults older saved sessions to the first listed player and resets for a new game', () => {
    const store = startSession()
    const saved = JSON.parse(localStorage.getItem('ace_active_session_swipe') || '{}')
    delete saved.firstStarterSeatIndex
    delete saved.currentStarterSeatIndex
    localStorage.setItem('ace_active_session_swipe', JSON.stringify(saved))
    store.firstStarterSeatIndex = 2
    store.loadPersistedSession('swipe')
    expect(store.firstStarterSeatIndex).toBe(1)

    completeFirstRound(store)
    store.pauseCurrentSession()
    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    delete history[0].firstStarterSeatIndex
    delete history[0].currentStarterSeatIndex
    localStorage.setItem('swipe_game_history', JSON.stringify(history))
    store.firstStarterSeatIndex = 2
    store.loadSessionById(history[0].id, 'swipe')
    expect(store.firstStarterSeatIndex).toBe(1)
    expect(store.currentStarterSeatIndex).toBe(2)

    store.initializeSession(swipeConfig, ['Jordan', 'Taylor'])
    expect(store.firstStarterSeatIndex).toBe(store.players[0]?.seatIndex)
  })

  it('keeps the first starter when players join or move, and replaces a deleted starter', () => {
    const store = startSession()
    store.setFirstStarter(2)
    store.addLatePlayer({
      playerName: 'Taylor',
      afterSeatIndex: 'first',
      joinCurrentRound: true,
      previousScoreMode: 'blank',
      groupIndex: null
    })
    expect(store.firstStarterSeatIndex).toBe(2)
    store.updatePlayer(2, 'Samantha', 'first')
    expect(store.firstStarterSeatIndex).toBe(2)
    expect(store.deletePlayer(2)?.playerName).toBe('Taylor')
    expect(store.firstStarterSeatIndex).toBe(3)
    expect(store.starterTrackingByRound[1]).toBe(3)
  })

  it('reports an invalid saved starter and falls back to the first player', () => {
    const store = startSession()
    const saved = JSON.parse(localStorage.getItem('ace_active_session_swipe') || '{}')
    saved.firstStarterSeatIndex = 99
    localStorage.setItem('ace_active_session_swipe', JSON.stringify(saved))
    store.loadPersistedSession('swipe')
    expect(store.firstStarterSeatIndex).toBe(1)
    expect(store.errorMessage).toContain('saved starting player is unavailable')
  })

  it('locks manual starter changes after round one', () => {
    const store = startSession()
    store.setFirstStarter(2)
    completeFirstRound(store)
    expect(store.currentStarterSeatIndex).toBe(1)
    expect(() => store.setFirstStarter(1)).toThrow('The starting player cannot be changed')
    expect(store.currentStarterSeatIndex).toBe(1)
  })

  it('keeps the current starter through other roster changes and advances when they are deleted', () => {
    const store = useGameSessionStore()
    store.initializeSession({ ...swipeConfig, totalRounds: 8 }, ['Alex', 'Sam', 'Taylor', 'Jordan'])
    store.completeCurrentRound()
    store.completeCurrentRound()
    expect(store.currentStarterSeatIndex).toBe(3)

    expect(store.deletePlayer(1)).toBeNull()
    expect(store.currentStarterSeatIndex).toBe(3)
    store.pauseCurrentSession()
    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    store.loadSessionById(history[0].id, 'swipe')
    expect(store.currentStarterSeatIndex).toBe(3)
    expect(store.errorMessage).toBeNull()

    store.updatePlayer(2, 'Sam', null)
    store.addLatePlayer({
      playerName: 'Morgan',
      afterSeatIndex: 'first',
      joinCurrentRound: true,
      previousScoreMode: 'blank',
      groupIndex: null
    })
    expect(store.currentStarterSeatIndex).toBe(3)
    expect(store.deletePlayer(3)?.playerName).toBe('Jordan')
    expect(store.currentStarterSeatIndex).toBe(4)
    store.completeCurrentRound()
    expect(store.currentStarterSeatIndex).toBe(2)
  })

  it('wraps to the first remaining player when the last starter is deleted', () => {
    const store = useGameSessionStore()
    store.initializeSession(swipeConfig, ['Alex', 'Sam', 'Taylor'])
    store.setFirstStarter(3)
    expect(store.deletePlayer(3)?.playerName).toBe('Alex')
    expect(store.currentStarterSeatIndex).toBe(1)
    expect(store.firstStarterSeatIndex).toBe(1)
  })

  it('uses the next player when a starter is deleted after a full rotation', () => {
    const store = useGameSessionStore()
    store.initializeSession({ ...swipeConfig, totalRounds: 6 }, ['Alex', 'Sam', 'Taylor'])
    for (let round = 0; round < 4; round++) store.completeCurrentRound()
    expect(store.currentStarterSeatIndex).toBe(2)
    expect(store.deletePlayer(2)?.playerName).toBe('Taylor')
    expect(store.currentStarterSeatIndex).toBe(3)
    store.completeCurrentRound()
    expect(store.currentStarterSeatIndex).toBe(1)
  })

  it('surfaces storage failures when saving the first starter', () => {
    const store = startSession()
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })
    try {
      store.setFirstStarter(2)
      expect(store.errorMessage).toContain('could not save the starting player')
    } finally {
      setItem.mockRestore()
    }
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

  it('keeps an old paused session resumable after four hours', () => {
    const store = startSession()
    completeFirstRound(store)
    store.pauseCurrentSession()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    history[0].startedAt = Date.now() - (4 * 60 * 60 * 1000 + 1)
    localStorage.setItem('swipe_game_history', JSON.stringify(history))

    const reloadedHistory = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(getSessionStatus(reloadedHistory[0])).toBe('paused')
    expect(reloadedHistory).toHaveLength(1)
    store.loadSessionById(reloadedHistory[0].id, 'swipe')
    expect(store.isActive).toBe(true)
  })

  it('keeps a paused session paused when a replacement setup is abandoned', () => {
    const store = startSession()
    completeFirstRound(store)
    store.startedAt = Date.now() - 1000
    store.pauseCurrentSession()

    store.initializeSession(swipeConfig, ['Taylor', 'Jordan'])
    store.discardCurrentSession()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    expect(history.find((game: { players: Array<{ playerName: string }> }) => game.players[0]?.playerName === 'Alex').status).toBe('paused')
  })

  it('keeps the previous paused session resumable after another game starts', () => {
    const store = startSession()
    completeFirstRound(store)
    store.startedAt = Date.now() - 1000
    store.pauseCurrentSession()

    store.initializeSession(swipeConfig, ['Taylor', 'Jordan'])
    store.updateCellScore(1, '1', -10)
    store.updateCellScore(1, '2', 4)
    store.completeCurrentRound()

    const history = JSON.parse(localStorage.getItem('swipe_game_history') || '[]')
    const previous = history.find((game: { players: Array<{ playerName: string }> }) => game.players[0]?.playerName === 'Alex')
    expect(previous.status).toBe('paused')
    store.loadSessionById(previous.id, 'swipe')
    expect(store.isActive).toBe(true)
    expect(store.players[0]?.playerName).toBe('Alex')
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
