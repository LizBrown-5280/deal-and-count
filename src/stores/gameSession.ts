import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'

export type WinCondition = 'lowest_wins' | 'highest_wins'
export type ReportingMode = 'individual_inputs' | 'shared_team_input'
export type GroupingStyle = 'single_person_scoring' | 'alternating_seats' | 'block_seats'

export interface ACEConfig {
  mode: 'swipe' | 'adaptive'
  winCondition: WinCondition
  reportingMode: ReportingMode
  groupingStyle: GroupingStyle
  totalRounds: number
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
    useQuickFill: true,
    quickFillAmount: -10
  })

  const players = ref<PlayerSeat[]>([])
  const rounds = ref<RoundRow[]>([])
  const currentRoundIndex = ref<number>(1)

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

  /**
   * Restores an active session from local storage memory on app initialization
   */
  const loadPersistedSession = () => {
    try {
      const saved = localStorage.getItem('ace_active_session')
      if (saved) {
        const parsed = JSON.parse(saved)
        isActive.value = parsed.isActive
        isCompleted.value = parsed.isCompleted || false
        config.value = parsed.config
        players.value = parsed.players
        rounds.value = parsed.rounds
        currentRoundIndex.value = parsed.currentRoundIndex || 1
        startedAt.value = parsed.startedAt || null
        console.log('⚡ ACE Store: Interrupted game data safely reloaded.')
      }
    } catch (e) {
      console.error('Failed to parse cached game session properties:', e)
    }
  }

  /**
   * Database Retrieval Engine: Pulls a specific match profile key straight
   * from local storage arrays to seamlessly reconstruct a live scoring board.
   */
  const loadSessionById = (targetId: string) => {
    try {
      const rawHistory = localStorage.getItem(getStorageKey())
      const historyList = rawHistory ? JSON.parse(rawHistory) : []

      // Find the specific historical object match inside our saved timeline index logs array
      const matchedGame = historyList.find((game: any) => game.id === targetId)

      if (matchedGame) {
        // Hydrate our reactive state trackers completely with the recovered session cache data
        config.value = matchedGame.config || config.value
        players.value = matchedGame.players || []
        rounds.value = matchedGame.rounds || []
        currentRoundIndex.value = matchedGame.currentRoundIndex || 1
        isActive.value = matchedGame.isActive ?? true
        isCompleted.value = matchedGame.isCompleted ?? false
        startedAt.value = matchedGame.startedAt || Date.now()

        console.log(`💾 Pinia Database: Successfully recovered session timeline ID: ${targetId}`)
      }
    } catch (err) {
      console.error('Failed to parse or re-hydrate target historical game logs payload:', err)
    }
  }


  /**
   * Initializes a brand-new live match session with fixed time-tracking anchors
   */
  const initializeSession = (setupConfig: ACEConfig, enteredNames: string[], structuredGroups?: any[]) => {
    // FIX FOR PROBLEM 2: If a game is already in progress, archive it cleanly FIRST before overwriting state!
    if (isActive.value && players.value.length > 0) {
      const currentStorageKey = `${config.value.mode || 'ace-custom'}_game_history`
      try {
        const rawHistory = localStorage.getItem(currentStorageKey)
        let historyList = rawHistory ? JSON.parse(rawHistory) : []
        const gameTimestamp = startedAt.value ? startedAt.value.toString() : Date.now().toString()

        // Remove old copies of this game from list history logs
        historyList = historyList.filter((game: any) => game.id !== gameTimestamp)

        const finalCalculatedScores: Record<string, number> = {}
        players.value.forEach(p => {
          finalCalculatedScores[p.seatIndex.toString()] = individualTotals.value[p.seatIndex.toString()] || 0
        })

        // Seal Game A as Completed cleanly
        const forcedArchiveSnapshot = {
          id: gameTimestamp,
          startedAt: startedAt.value || Date.now(),
          config: { ...config.value },
          players: [...players.value],
          rounds: [...rounds.value],
          currentRoundIndex: currentRoundIndex.value,
          finalScores: finalCalculatedScores,
          completedCleanly: true, // Mark old game as archived/completed!
          isCompleted: true,
          isActive: false
        }

        historyList.unshift(forcedArchiveSnapshot)
        localStorage.setItem(currentStorageKey, JSON.stringify(historyList))
        console.log('📦 Core Database: Previous active session automatically archived successfully.')
      } catch (err) {
        console.error('Failed to auto-archive previous session:', err)
      }
    }

    // Now proceed with initializing Game B safely
    config.value = { ...setupConfig }
    currentRoundIndex.value = 1
    isActive.value = true
    isCompleted.value = false
    startedAt.value = Date.now()

    const validNames = enteredNames.filter(name => name.trim() !== '')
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
      players.value = enteredNames.map((name, index) => {
        const seatIndex = index + 1
        let assignedTeamId = 1

        if (setupConfig.groupingStyle === 'single_person_scoring') {
          assignedTeamId = seatIndex
        } else if (setupConfig.groupingStyle === 'alternating_seats') {
          assignedTeamId = (index % 2) + 1
        } else if (setupConfig.groupingStyle === 'block_seats') {
          const groupMatch = structuredGroups?.findIndex(g => g.players.includes(name))
          assignedTeamId = groupMatch !== undefined && groupMatch !== -1 ? groupMatch + 1 : 1
        }

        return { seatIndex, playerName: name, assignedTeamId }
      })
    }

    totalTeamsCount = setupConfig.reportingMode === 'shared_team_input'
      ? players.value.length
      : (setupConfig.groupingStyle === 'single_person_scoring' ? players.value.length : 2)

    rounds.value = Array.from({ length: config.value.totalRounds }, (_, i) => {
      const initialScores: Record<string, number | null> = {}

      if (setupConfig.reportingMode === 'individual_inputs') {
        players.value.forEach(p => { initialScores[p.seatIndex.toString()] = null })
      } else {
        for (let t = 1; t <= totalTeamsCount; t++) { initialScores[`team_${t}`] = null }
      }

      return { roundNumber: i + 1, scores: initialScores }
    })
  }


  const updateCellScore = (roundNum: number, targetKey: string, score: number | null) => {
    const targetRound = rounds.value.find(r => r.roundNumber === roundNum)
    if (targetRound) {
      targetRound.scores[targetKey] = score
    }
  }

  /**
   * Safe Session Closer: Auto-saves any active game progress to the
   * long-term timeline database before clearing out hot memory state variables.
   */
  const endCurrentSession = () => {
    try {
      const currentStorageKey = getStorageKey()
      const gameTimestamp = startedAt.value ? startedAt.value.toString() : Date.now().toString()

      if (players.value.length > 0) {
        const rawHistory = localStorage.getItem(currentStorageKey)
        let historyList = rawHistory ? JSON.parse(rawHistory) : []

        // FIX FOR PROBLEM 1: Filter out by original guarded timestamp string key cleanly
        historyList = historyList.filter((game: any) => game.id !== gameTimestamp)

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
          finalScores: finalCalculatedScores,
          completedCleanly: isCompleted.value,
          isCompleted: isCompleted.value,
          isActive: false // Close it out so it registers in dashboard lists
        }

        // Add to history loop list stack
        historyList.unshift(sessionSnapshot)
        localStorage.setItem(currentStorageKey, JSON.stringify(historyList))
        console.log('💾 Auto-Save Database: Active scorepad state logged securely.')
      }

      // Safe clean sweep resets AFTER local disk array writing is completed
      localStorage.removeItem('ace_active_session')
      players.value = []
      rounds.value = []
      startedAt.value = null
      isActive.value = false
    } catch (err) {
      console.error('Failed to execute automatic scoring state persistence routines:', err)
    }
  }

  // --- AUTOMATED MONITOR REACTIVE WATCHER ---
  watch(
    [isActive, isCompleted, config, players, rounds, currentRoundIndex, startedAt],
    () => {
      if (isActive.value) {
        localStorage.setItem('ace_active_session', JSON.stringify({
          isActive: isActive.value,
          isCompleted: isCompleted.value,
          config: config.value,
          players: players.value,
          rounds: rounds.value,
          currentRoundIndex: currentRoundIndex.value,
          startedAt: startedAt.value
        }))
      }
    },
    { deep: true }
  )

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
    startedAt,
    initializeSession,
    updateCellScore,
    endCurrentSession,
    loadPersistedSession,
    loadSessionById,
    individualTotals,
    teamTotals,
    playerPlacements,
    starterTrackingByRound,
    hasScoresEntered
  }
})
