import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { activeSessionStorageKey, getSessionStatus, type GameMode } from '@/types/gameSession'

export type WinCondition = 'lowest_wins' | 'highest_wins'
export type ReportingMode = 'individual_inputs' | 'shared_team_input'
export type GroupingStyle = 'single_person_scoring' | 'alternating_seats' | 'block_seats'

export interface ACEConfig {
  mode: GameMode
  winCondition: WinCondition
  reportingMode: ReportingMode
  groupingStyle: GroupingStyle
  totalRounds: number
  totalGroups?: number
  maxPlayers?: number | null
  useQuickFill: boolean
  quickFillAmount: number
}

export interface PlayerSeat {
  seatIndex: number
  playerName: string
  assignedTeamId: number
}

export interface RoundRow {
  roundNumber: number
  scores: Record<string, number | null>
}

interface PersistedSessionEntry {
  id: string
  status?: string
  isCompleted?: boolean
  isActive?: boolean
  startedAt?: number
  config?: ACEConfig
  players?: PlayerSeat[]
  rounds?: RoundRow[]
  currentRoundIndex?: number
  completedRounds?: number
  finalScores?: Record<string, number>
  completedCleanly?: boolean
}

export const useGameSessionStore = defineStore('gameSession', () => {

  // --- STATE ANCHORS ---
  const isActive = ref<boolean>(false)
  const isCompleted = ref<boolean>(false)
  const startedAt = ref<number | null>(null)

  const config = ref<ACEConfig>({
    mode: 'swipe',
    winCondition: 'lowest_wins',
    reportingMode: 'individual_inputs',
    groupingStyle: 'single_person_scoring',
    totalRounds: 12,
    maxPlayers: null,
    useQuickFill: true,
    quickFillAmount: -10
  })

  const players = ref<PlayerSeat[]>([])
  const rounds = ref<RoundRow[]>([])
  const currentRoundIndex = ref<number>(1)
  const completedRounds = ref<number>(0)
  const pendingPreviousSession = ref<{ mode: GameMode; id: string } | null>(null)
  const errorMessage = ref<string | null>(null)

  // --- COMPUTED VALIDATORS ---

  /**
   * Rule #3 Guardian: Scans the table matrix deep arrays to evaluate
   * if your mom has saved at least one actual round of scores.
   */
  const hasScoresEntered = computed<boolean>(() => {
    return rounds.value.some(r =>
      Object.values(r.scores).some(val => val !== null && val !== undefined)
    )
  })

  // --- ACTIONS & LIFECYCLE CONTROLLERS ---

 /**
 * Dynamic Database Sandbox Guard:
 * Generates an entirely unique local storage key name file for ANY game template.
 * Example outputs: 'swipe_game_history', 'canasta_game_history', 'ace-custom_game_history'
 */
const getStorageKey = () => {
  const gameId = config.value.mode || 'ace-custom'
  return `${gameId}_game_history`
}

  const getActiveSessionKey = (mode = config.value.mode) => activeSessionStorageKey(mode)

  const syncSessionToHistory = () => {
    if (!startedAt.value || players.value.length === 0) return

    const sessionId = startedAt.value.toString()
    const rawHistory = localStorage.getItem(getStorageKey())
    const historyList = rawHistory ? JSON.parse(rawHistory) : []
    const snapshot = {
      id: sessionId,
      startedAt: startedAt.value,
      config: { ...config.value },
      players: [...players.value],
      rounds: [...rounds.value],
      currentRoundIndex: currentRoundIndex.value,
      completedRounds: completedRounds.value,
      finalScores: Object.fromEntries(
        players.value.map(player => [player.seatIndex.toString(), individualTotals.value[player.seatIndex.toString()] || 0])
      ),
      completedCleanly: isCompleted.value,
      isCompleted: isCompleted.value,
      isActive: isActive.value,
      status: getSessionStatus({
        isActive: isActive.value,
        isCompleted: isCompleted.value,
        completedRounds: completedRounds.value,
        startedAt: startedAt.value
      })
    }

    localStorage.setItem(
      getStorageKey(),
      JSON.stringify([snapshot, ...historyList.filter((game: { id: string }) => game.id !== sessionId)])
    )
  }

  /**
   * Restores an active session from local storage memory on app initialization
   */
  const loadPersistedSession = (mode: GameMode = config.value.mode) => {
    try {
      const saved = localStorage.getItem(getActiveSessionKey(mode))
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.config?.mode !== mode) return
        isActive.value = parsed.isActive
        isCompleted.value = parsed.isCompleted || false
        config.value = parsed.config
        players.value = parsed.players
        rounds.value = parsed.rounds
        currentRoundIndex.value = parsed.currentRoundIndex || 1
        completedRounds.value = parsed.completedRounds || Math.max(0, currentRoundIndex.value - 1)
        startedAt.value = parsed.startedAt || null
        console.log('⚡ ACE Store: Interrupted game data safely reloaded.')
      }
    } catch {
      errorMessage.value = 'We could not restore the saved score page.'
    }
  }

  /**
   * Database Retrieval Engine: Pulls a specific match profile key straight
   * from local storage arrays to seamlessly reconstruct a live scoring board.
   */
  const loadSessionById = (targetId: string, mode: ACEConfig['mode'] = config.value.mode) => {
    try {
      const rawHistory = localStorage.getItem(`${mode}_game_history`)
      const historyList = (rawHistory ? JSON.parse(rawHistory) : []) as PersistedSessionEntry[]

      // Find the specific historical object match inside our saved timeline index logs array
      const matchedGame = historyList.find(game => game.id === targetId)

      if (matchedGame) {
        // Hydrate our reactive state trackers completely with the recovered session cache data
        config.value = matchedGame.config || config.value
        players.value = matchedGame.players || []
        rounds.value = matchedGame.rounds || []
        currentRoundIndex.value = matchedGame.currentRoundIndex || 1
        completedRounds.value = matchedGame.completedRounds || Math.max(0, currentRoundIndex.value - 1)
        isActive.value = !matchedGame.isCompleted
        isCompleted.value = matchedGame.isCompleted ?? false
        startedAt.value = matchedGame.startedAt || Date.now()

        if (isActive.value) saveActiveSessionToScratchpad()

        console.log(`💾 Pinia Database: Successfully recovered session timeline ID: ${targetId}`)
      }
    } catch {
      errorMessage.value = 'We could not open that saved score page.'
    }
  }

  /**
   * Universal Local Disk Persistence Writer:
   * Saves the current active state to a safe temporary scratchpad slot.
   */
  const saveActiveSessionToScratchpad = () => {
    if (!isActive.value) return
    localStorage.setItem(getActiveSessionKey(), JSON.stringify({
      isActive: isActive.value,
      isCompleted: isCompleted.value,
      config: config.value,
      players: players.value,
      rounds: rounds.value,
      currentRoundIndex: currentRoundIndex.value,
      completedRounds: completedRounds.value,
      startedAt: startedAt.value
    }))
  }

  /**
   * Initializes a brand-new live match session with fixed time-tracking anchors
   */
  const initializeSession = (setupConfig: ACEConfig, enteredNames: string[], structuredGroups?: Array<{ name: string; players: string[] }>) => {
    if (!isActive.value && players.value.length > 0 && startedAt.value && completedRounds.value > 0) {
      pendingPreviousSession.value = {
        mode: config.value.mode,
        id: startedAt.value.toString()
      }
    }

    // Now cleanly initialize Game B
    config.value = { ...setupConfig }
    currentRoundIndex.value = 1
    completedRounds.value = 0
    isActive.value = true
    isCompleted.value = false
    startedAt.value = Date.now()

    const validNames = enteredNames.map(name => name.trim()).filter(Boolean)
    const totalPlayers = validNames.length
    let totalTeamsCount = 2

    if (config.value.groupingStyle === 'single_person_scoring') {
      totalTeamsCount = totalPlayers
    }

    if (setupConfig.reportingMode === 'shared_team_input') {
      players.value = (structuredGroups || []).map((g, idx) => ({
        seatIndex: idx + 1,
        playerName: g.name || `Team ${idx + 1}`,
        assignedTeamId: idx + 1
      }))
    } else {
      players.value = validNames.map((name, index) => {
        const seatIndex = index + 1
        let assignedTeamId = 1

        if (setupConfig.groupingStyle === 'single_person_scoring') {
          assignedTeamId = seatIndex
        } else if (setupConfig.groupingStyle === 'alternating_seats') {
          assignedTeamId = (index % (setupConfig.totalGroups || 2)) + 1
        } else if (setupConfig.groupingStyle === 'block_seats') {
          const groupMatch = structuredGroups?.findIndex(g => g.players.includes(name))
          assignedTeamId = groupMatch !== undefined && groupMatch !== -1 ? groupMatch + 1 : 1
        }

        return { seatIndex, playerName: name, assignedTeamId }
      })
    }

    totalTeamsCount = setupConfig.reportingMode === 'shared_team_input'
      ? players.value.length
      : (setupConfig.groupingStyle === 'single_person_scoring' ? players.value.length : setupConfig.totalGroups || 2)

    rounds.value = Array.from({ length: config.value.totalRounds }, (_, i) => {
      const initialScores: Record<string, number | null> = {}
      if (setupConfig.reportingMode === 'individual_inputs') {
        players.value.forEach(p => { initialScores[p.seatIndex.toString()] = null })
      } else {
        for (let t = 1; t <= totalTeamsCount; t++) { initialScores[`team_${t}`] = null }
      }
      return { roundNumber: i + 1, scores: initialScores }
    })

    // Explicitly write the scratchpad backup for Game B immediately
    saveActiveSessionToScratchpad()
  }

  /**
   * Tracks individual input cell score changes explicitly
   */
  const updateCellScore = (roundNum: number, targetKey: string, score: number | null) => {
    const targetRound = rounds.value.find(r => r.roundNumber === roundNum)
    if (targetRound) {
      targetRound.scores[targetKey] = score
      // Explicitly write updates to scratchpad immediately on input changes
      saveActiveSessionToScratchpad()
    }
  }

  const addLatePlayer = (payload: {
    playerName: string
    afterSeatIndex: number | null
    joinCurrentRound: boolean
    previousScoreMode: 'blank' | 'median'
    groupIndex: number | null
  }) => {
    const nextSeatIndex = players.value.reduce((highest, player) => Math.max(highest, player.seatIndex), 0) + 1
    const assignedTeamId = payload.groupIndex === null ? nextSeatIndex : payload.groupIndex + 1
    const newPlayer: PlayerSeat = {
      seatIndex: nextSeatIndex,
      playerName: payload.playerName,
      assignedTeamId
    }
    const insertIndex = payload.afterSeatIndex === null
      ? players.value.length
      : players.value.findIndex(player => player.seatIndex === payload.afterSeatIndex) + 1
    players.value.splice(insertIndex < 1 ? players.value.length : insertIndex, 0, newPlayer)

    rounds.value.forEach(round => {
      const key = nextSeatIndex.toString()
      let score: number | null = null
      if (payload.previousScoreMode === 'median' && round.roundNumber < currentRoundIndex.value) {
        const values = Object.values(round.scores).filter((value): value is number => typeof value === 'number').sort((a, b) => a - b)
        const middle = Math.floor(values.length / 2)
        score = values.length === 0 ? null : values.length % 2 === 0 ? ((values[middle - 1] ?? 0) + (values[middle] ?? 0)) / 2 : values[middle] ?? null
      }
      round.scores[key] = score
    })

    persistCurrentSession()
  }

  const completeCurrentRound = () => {
    if (isCompleted.value || completedRounds.value >= config.value.totalRounds) return

    completedRounds.value++
    if (completedRounds.value >= config.value.totalRounds) {
      isCompleted.value = true
    } else {
      currentRoundIndex.value = completedRounds.value + 1
    }

    if (pendingPreviousSession.value) {
      const { mode, id } = pendingPreviousSession.value
      const historyKey = `${mode}_game_history`
      const historyList = JSON.parse(localStorage.getItem(historyKey) || '[]')
      localStorage.setItem(historyKey, JSON.stringify(historyList.map((game: { id: string; status?: string }) =>
        game.id === id ? { ...game, status: 'not_completed' } : game
      )))
      pendingPreviousSession.value = null
    }

    persistCurrentSession()
  }

  const pauseCurrentSession = () => {
    if (completedRounds.value === 0) {
      discardCurrentSession()
      return
    }

    isActive.value = false
    syncSessionToHistory()
  }

  const persistCurrentSession = () => {
    saveActiveSessionToScratchpad()
    syncSessionToHistory()
  }

  const discardCurrentSession = () => {
      localStorage.removeItem(getActiveSessionKey())
      players.value = []
      rounds.value = []
      startedAt.value = null
      completedRounds.value = 0
      currentRoundIndex.value = 1
      isActive.value = false
      isCompleted.value = false
      pendingPreviousSession.value = null
  }

  /**
   * Safe Session Closer: Logs active metrics to historical logs,
   * then clears out active hot state memory blocks cleanly.
   */
  const endCurrentSession = () => {
    try {
      const currentStorageKey = getStorageKey()
      const gameTimestamp = startedAt.value ? startedAt.value.toString() : Date.now().toString()

      if (players.value.length > 0 && (completedRounds.value > 0 || isCompleted.value)) {
        const rawHistory = localStorage.getItem(currentStorageKey)
        let historyList = (rawHistory ? JSON.parse(rawHistory) : []) as PersistedSessionEntry[]

        // Remove any stale copies of this unique timestamp
        historyList = historyList.filter(game => game.id !== gameTimestamp)

        const finalCalculatedScores: Record<string, number> = {}
        players.value.forEach(p => {
          finalCalculatedScores[p.seatIndex.toString()] = individualTotals.value[p.seatIndex.toString()] || 0
        })

        const sessionSnapshot = {
          id: gameTimestamp,
          startedAt: startedAt.value || Date.now(),
          config: { ...config.value },
          players: [...players.value],
          rounds: [...rounds.value],
          currentRoundIndex: currentRoundIndex.value,
          completedRounds: completedRounds.value,
          finalScores: finalCalculatedScores,
          completedCleanly: isCompleted.value,
          isCompleted: isCompleted.value,
          isActive: false
        }

        historyList.unshift(sessionSnapshot)
        localStorage.setItem(currentStorageKey, JSON.stringify(historyList))
        console.log('💾 Database: Active scorepad match logged successfully.')
      }

      // Explicitly clear memory and erase the temporary active scratchpad key
      localStorage.removeItem(getActiveSessionKey())
      players.value = []
      rounds.value = []
      startedAt.value = null
      completedRounds.value = 0
      currentRoundIndex.value = 1
      isActive.value = false
      isCompleted.value = false
    } catch {
      errorMessage.value = 'We could not save the score page. Your current entries remain on screen.'
    }
  }

  const clearError = () => {
    errorMessage.value = null
  }

  const deleteAllSessions = (mode: GameMode = config.value.mode) => {
    localStorage.removeItem(`${mode}_game_history`)
    localStorage.removeItem(activeSessionStorageKey(mode))
    if (config.value.mode === mode) discardCurrentSession()
  }

  // --- COMPUTED MATRIX CALCULATORS ---
  const individualTotals = computed<Record<string, number>>(() => {
    const totals: Record<string, number> = {}
    players.value.forEach(p => { totals[p.seatIndex.toString()] = 0 })
    rounds.value.forEach(r => {
      Object.keys(r.scores).forEach(key => {
        const val = r.scores[key]
        if (val !== null && typeof val === 'number') {
          totals[key] = (totals[key] || 0) + val
        }
      })
    })
    return totals
  })

  const teamTotals = computed<Record<number, number>>(() => {
    const teamSums: Record<number, number> = {}
    if (config.value.reportingMode === 'individual_inputs') {
      players.value.forEach(p => {
        const seatTotal = individualTotals.value[p.seatIndex.toString()] || 0
        teamSums[p.assignedTeamId] = (teamSums[p.assignedTeamId] || 0) + seatTotal
      })
    } else {
      rounds.value.forEach(r => {
        Object.keys(r.scores).forEach(key => {
          if (key.startsWith('team_')) {
            const teamId = parseInt(key.replace('team_', ''), 10)
            const val = r.scores[key]
            if (val !== null && typeof val === 'number') {
              teamSums[teamId] = (teamSums[teamId] || 0) + val
            }
          }
        })
      })
    }
    return teamSums
  })

  const playerPlacements = computed<Record<string, number>>(() => {
    const ranks: Record<string, number> = {}
    if (players.value.length === 0) return ranks
    const scoreList = players.value.map(p => ({
      key: p.seatIndex.toString(),
      score: individualTotals.value[p.seatIndex.toString()] || 0
    }))
    scoreList.sort((a, b) => config.value.winCondition === 'lowest_wins' ? a.score - b.score : b.score - a.score)
    let currentRank = 1
    scoreList.forEach((item, index) => {
      // FIX: Added optional chaining (?.) so it never errors on an undefined lookbehind
      if (index > 0 && item.score !== scoreList[index - 1]?.score) {
        currentRank = index + 1
      }
      ranks[item.key] = currentRank
    })
    return ranks
  })

  const starterTrackingByRound = computed<Record<number, number>>(() => {
    const dealerMap: Record<number, number> = {}
    const totalPlayers = players.value.length
    if (totalPlayers === 0) return dealerMap
    rounds.value.forEach((r) => {
      const starterIndex = (r.roundNumber - 1) % totalPlayers
      const activePlayer = players.value[starterIndex]

      // FIX: Ensure we only read seatIndex if activePlayer is strictly defined
      if (activePlayer) {
        dealerMap[r.roundNumber] = activePlayer.seatIndex
      } else {
        dealerMap[r.roundNumber] = 1 // Fallback safety baseline seed
      }
    })
    return dealerMap
  })

  return {
    isActive,
    isCompleted,
    config,
    players,
    rounds,
    currentRoundIndex,
    completedRounds,
    startedAt,
    initializeSession,
    updateCellScore,
    addLatePlayer,
    completeCurrentRound,
    persistCurrentSession,
    pauseCurrentSession,
    discardCurrentSession,
    endCurrentSession,
    deleteAllSessions,
    loadPersistedSession,
    loadSessionById,
    individualTotals,
    teamTotals,
    playerPlacements,
    starterTrackingByRound,
    hasScoresEntered,
    errorMessage,
    clearError
  }
})
