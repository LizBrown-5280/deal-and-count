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
  allowDropIns?: boolean
  useQuickFill: boolean
  quickFillAmount: number
}

export interface PlayerSeat {
  seatIndex: number
  playerName: string
  assignedTeamId: number
  teamName?: string
  teamMembers?: string[]
  teamMembersIncomplete?: boolean
}

export interface SetupGroup {
  name: string
  players: string[]
}

export interface SetupValues {
  config: ACEConfig
  playerNames: string[]
  structuredGroups?: SetupGroup[]
  assignedTeamIds?: Array<number | null>
}

export type PlayerPosition = number | 'first' | null
export type PlayerUpdatePosition = PlayerPosition | 'unchanged'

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
  firstStarterSeatIndex?: number | null
  currentStarterSeatIndex?: number | null
  finalScores?: Record<string, number>
  completedCleanly?: boolean
  setupGroups?: SetupGroup[]
}

export const useGameSessionStore = defineStore('gameSession', () => {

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
    allowDropIns: true,
    useQuickFill: true,
    quickFillAmount: -10
  })

  const players = ref<PlayerSeat[]>([])
  const rounds = ref<RoundRow[]>([])
  const currentRoundIndex = ref<number>(1)
  const completedRounds = ref<number>(0)
  const firstStarterSeatIndex = ref<number | null>(null)
  const currentStarterSeatIndex = ref<number | null>(null)
  const pendingPreviousSession = ref<{ mode: GameMode; id: string } | null>(null)
  const errorMessage = ref<string | null>(null)
  const setupGroups = ref<SetupGroup[]>([])

  const hasScoresEntered = computed<boolean>(() => {
    return rounds.value.some(r =>
      Object.values(r.scores).some(val => val !== null && val !== undefined)
    )
  })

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
      firstStarterSeatIndex: firstStarterSeatIndex.value,
      currentStarterSeatIndex: currentStarterSeatIndex.value,
      setupGroups: setupGroups.value,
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

  const restoreFirstStarter = (savedSeatIndex: number | null | undefined) => {
    if (config.value.reportingMode !== 'individual_inputs' || config.value.groupingStyle !== 'single_person_scoring') return null
    const firstPlayer = players.value[0]
    if (savedSeatIndex == null) return firstPlayer?.seatIndex ?? null
    if (players.value.some(player => player.seatIndex === savedSeatIndex)) return savedSeatIndex
    errorMessage.value = 'The saved starting player is unavailable. The first player will start instead.'
    return firstPlayer?.seatIndex ?? null
  }

  const restoreCurrentStarter = (savedSeatIndex: number | null | undefined) => {
    if (config.value.reportingMode !== 'individual_inputs' || config.value.groupingStyle !== 'single_person_scoring') {
      if (savedSeatIndex == null) return null
      if (players.value.some(player => player.seatIndex === savedSeatIndex)) return savedSeatIndex
      errorMessage.value = 'The saved starting player is unavailable. The first player will start instead.'
      return players.value[0]?.seatIndex ?? null
    }
    if (savedSeatIndex != null) {
      if (players.value.some(player => player.seatIndex === savedSeatIndex)) return savedSeatIndex
      errorMessage.value = 'The saved starting player is unavailable. The first player will start instead.'
      return players.value[0]?.seatIndex ?? null
    }
    if (players.value.length === 0) return null
    const firstIndex = players.value.findIndex(player => player.seatIndex === firstStarterSeatIndex.value)
    return players.value[((firstIndex < 0 ? 0 : firstIndex) + currentRoundIndex.value - 1) % players.value.length]?.seatIndex ?? null
  }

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
        setupGroups.value = parsed.setupGroups ?? []
        currentRoundIndex.value = parsed.currentRoundIndex || 1
        completedRounds.value = parsed.completedRounds || Math.max(0, currentRoundIndex.value - 1)
        firstStarterSeatIndex.value = parsed.firstStarterSeatIndex === null && parsed.currentStarterSeatIndex != null && completedRounds.value > 0
          ? null : restoreFirstStarter(parsed.firstStarterSeatIndex)
        currentStarterSeatIndex.value = restoreCurrentStarter(parsed.currentStarterSeatIndex)
        startedAt.value = parsed.startedAt || null
        console.log('⚡ ACE Store: Interrupted game data safely reloaded.')
      }
    } catch {
      errorMessage.value = 'We could not restore the saved score page.'
    }
  }

  const loadSessionById = (targetId: string, mode: ACEConfig['mode'] = config.value.mode) => {
    try {
      const rawHistory = localStorage.getItem(`${mode}_game_history`)
      const historyList = (rawHistory ? JSON.parse(rawHistory) : []) as PersistedSessionEntry[]

      const matchedGame = historyList.find(game => game.id === targetId)

      if (matchedGame) {
        config.value = matchedGame.config || config.value
        players.value = matchedGame.players || []
        rounds.value = matchedGame.rounds || []
        setupGroups.value = matchedGame.setupGroups ?? []
        currentRoundIndex.value = matchedGame.currentRoundIndex || 1
        completedRounds.value = matchedGame.completedRounds || Math.max(0, currentRoundIndex.value - 1)
        firstStarterSeatIndex.value = matchedGame.firstStarterSeatIndex === null && matchedGame.currentStarterSeatIndex != null && completedRounds.value > 0
          ? null : restoreFirstStarter(matchedGame.firstStarterSeatIndex)
        currentStarterSeatIndex.value = restoreCurrentStarter(matchedGame.currentStarterSeatIndex)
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
      firstStarterSeatIndex: firstStarterSeatIndex.value,
      currentStarterSeatIndex: currentStarterSeatIndex.value,
      setupGroups: setupGroups.value,
      startedAt: startedAt.value
    }))
  }

  const initializeSession = (setupConfig: ACEConfig, enteredNames: string[], structuredGroups?: SetupGroup[], reuseCurrent = false, assignedTeamIds?: Array<number | null>) => {
    const previous = reuseCurrent ? {
      config: config.value,
      players: players.value,
      rounds: rounds.value,
      setupGroups: setupGroups.value,
      startedAt: startedAt.value,
      currentRoundIndex: currentRoundIndex.value,
      completedRounds: completedRounds.value,
      firstStarterSeatIndex: firstStarterSeatIndex.value,
      currentStarterSeatIndex: currentStarterSeatIndex.value,
      isActive: isActive.value,
      isCompleted: isCompleted.value,
      pendingPreviousSession: pendingPreviousSession.value
    } : null
    if (!isActive.value && players.value.length > 0 && startedAt.value && completedRounds.value > 0) {
      pendingPreviousSession.value = {
        mode: config.value.mode,
        id: startedAt.value.toString()
      }
    }

    const previousStartedAt = startedAt.value
    const previousStarterId = firstStarterSeatIndex.value ?? currentStarterSeatIndex.value
    const starterName = reuseCurrent
      ? players.value.find(player => player.seatIndex === previousStarterId)?.playerName
      : undefined
    const starterPosition = reuseCurrent
      ? players.value.findIndex(player => player.seatIndex === previousStarterId)
      : -1
    const rosterUnchanged = reuseCurrent && players.value.length === enteredNames.length &&
      players.value.every((player, index) => player.playerName === enteredNames[index])
    config.value = { ...setupConfig }
    setupGroups.value = (structuredGroups ?? []).map(group => ({ name: group.name, players: [...group.players] }))
    currentRoundIndex.value = 1
    completedRounds.value = 0
    isActive.value = true
    isCompleted.value = false
    startedAt.value = reuseCurrent && previousStartedAt ? previousStartedAt : Date.now()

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
        assignedTeamId: idx + 1,
        teamMembers: g.players.map(name => name.trim()).filter(Boolean)
      }))
    } else {
      const blockTeamIds = structuredGroups?.flatMap((group, index) =>
        group.players.filter(name => name.trim()).map(() => index + 1)
      )
      players.value = validNames.map((name, index) => {
        const seatIndex = index + 1
        let assignedTeamId = 1

        if (setupConfig.groupingStyle === 'single_person_scoring') {
          assignedTeamId = seatIndex
        } else if (setupConfig.groupingStyle === 'alternating_seats') {
          const savedTeamId = assignedTeamIds?.[index]
          assignedTeamId = savedTeamId != null && savedTeamId >= 1 && savedTeamId <= (setupConfig.totalGroups || 2)
            ? savedTeamId : (index % (setupConfig.totalGroups || 2)) + 1
        } else if (setupConfig.groupingStyle === 'block_seats') {
          assignedTeamId = blockTeamIds?.[index] ?? 1
        }

        const teamName = setupConfig.groupingStyle === 'block_seats'
          ? structuredGroups?.[assignedTeamId - 1]?.name.trim()
          : undefined
        return { seatIndex, playerName: name, assignedTeamId, ...(teamName ? { teamName } : {}) }
      })
    }

    firstStarterSeatIndex.value = restoreFirstStarter(null)
    if (starterName && setupConfig.reportingMode === 'individual_inputs' && setupConfig.groupingStyle === 'single_person_scoring') {
      const matches = players.value.filter(player => player.playerName === starterName)
      if (rosterUnchanged && starterPosition >= 0 && players.value[starterPosition]) {
        firstStarterSeatIndex.value = players.value[starterPosition]!.seatIndex
      } else if (matches.length === 1 && matches[0]) firstStarterSeatIndex.value = matches[0].seatIndex
      else errorMessage.value = 'The previous starting player could not be identified. The first player will start instead.'
    }
    currentStarterSeatIndex.value = firstStarterSeatIndex.value
    if (starterName && assignedTeamIds && setupConfig.reportingMode === 'individual_inputs' && setupConfig.groupingStyle === 'alternating_seats') {
      const matches = players.value.filter(player => player.playerName === starterName)
      if (rosterUnchanged && starterPosition >= 0 && players.value[starterPosition]) {
        currentStarterSeatIndex.value = players.value[starterPosition]!.seatIndex
      } else if (matches.length === 1 && matches[0]) currentStarterSeatIndex.value = matches[0].seatIndex
      else errorMessage.value = 'The previous starting player could not be identified. The first player will start instead.'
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

    if (previous) {
      try {
        persistSetupChanges()
      } catch (error) {
        config.value = previous.config
        players.value = previous.players
        rounds.value = previous.rounds
        setupGroups.value = previous.setupGroups
        startedAt.value = previous.startedAt
        currentRoundIndex.value = previous.currentRoundIndex
        completedRounds.value = previous.completedRounds
        firstStarterSeatIndex.value = previous.firstStarterSeatIndex
        currentStarterSeatIndex.value = previous.currentStarterSeatIndex
        isActive.value = previous.isActive
        isCompleted.value = previous.isCompleted
        pendingPreviousSession.value = previous.pendingPreviousSession
        throw error
      }
    } else saveActiveSessionToScratchpad()
  }

  const getSetupValues = (): SetupValues => {
    if (config.value.reportingMode !== 'shared_team_input' && config.value.groupingStyle !== 'block_seats') {
      return {
        config: { ...config.value },
        playerNames: players.value.map(player => player.playerName),
        ...(config.value.groupingStyle === 'alternating_seats'
          ? { assignedTeamIds: players.value.map(player => player.assignedTeamId) }
          : {})
      }
    }
    const groupCount = Math.max(2, config.value.totalGroups ?? 0, setupGroups.value.length,
      ...players.value.map(player => player.assignedTeamId))
    const groups = Array.from({ length: groupCount }, (_, index) => {
      const teamId = index + 1
      const teamPlayers = players.value.filter(player => player.assignedTeamId === teamId)
      const first = teamPlayers[0]
      const shared = config.value.reportingMode === 'shared_team_input'
      return {
        name: (shared ? first?.playerName : first?.teamName) || setupGroups.value[index]?.name || `Team ${teamId}`,
        players: shared
          ? [...(first?.teamMembers ?? setupGroups.value[index]?.players ?? []), ...teamPlayers.slice(1).map(player => player.playerName)]
          : teamPlayers.map(player => player.playerName)
      }
    })
    return {
      config: { ...config.value },
      playerNames: players.value.map(player => player.playerName),
      structuredGroups: groups
    }
  }

  const clearScoresForSetup = () => {
    if (isCompleted.value || completedRounds.value > 0) throw new Error('Setup cannot be changed after the first round.')
    const previousScores = rounds.value.map(round => ({ ...round.scores }))
    rounds.value.forEach(round => {
      Object.keys(round.scores).forEach(key => { round.scores[key] = null })
    })
    try {
      persistSetupChanges()
    } catch (error) {
      rounds.value.forEach((round, index) => {
        const scores = previousScores[index]
        if (scores) round.scores = scores
      })
      throw error
    }
  }

  const updateCellScore = (roundNum: number, targetKey: string, score: number | null) => {
    const targetRound = rounds.value.find(r => r.roundNumber === roundNum)
    if (targetRound) {
      targetRound.scores[targetKey] = score
      saveActiveSessionToScratchpad()
    }
  }

  const playerInsertIndex = (position: PlayerPosition, roster: PlayerSeat[]) => {
    if (position === 'first') return 0
    if (position === null) return roster.length
    const index = roster.findIndex(player => player.seatIndex === position)
    if (index === -1) throw new Error('The selected player position is no longer available.')
    return index + 1
  }

  const addLatePlayer = (payload: {
    playerName: string
    afterSeatIndex: PlayerPosition
    joinCurrentRound: boolean
    previousScoreMode: 'blank' | 'average'
    groupIndex: number | null
  }) => {
    if (config.value.reportingMode === 'shared_team_input') {
      if (payload.groupIndex === null) throw new Error('Choose a team.')
      const teamId = payload.groupIndex + 1
      const team = players.value.find(player => player.assignedTeamId === teamId)
      if (!team) throw new Error('The selected team is no longer available.')
      if (!team.teamMembers) team.teamMembersIncomplete = true
      team.teamMembers = [...(team.teamMembers ?? []), payload.playerName]
      persistPlayerChanges()
      return
    }
    const nextSeatIndex = players.value.reduce((highest, player) => Math.max(highest, player.seatIndex), 0) + 1
    const assignedTeamId = payload.groupIndex === null ? nextSeatIndex : payload.groupIndex + 1
    const newPlayer: PlayerSeat = {
      seatIndex: nextSeatIndex,
      playerName: payload.playerName,
      assignedTeamId,
      ...(config.value.groupingStyle === 'block_seats'
        ? { teamName: players.value.find(player => player.assignedTeamId === assignedTeamId)?.teamName ?? setupGroups.value[assignedTeamId - 1]?.name }
        : {})
    }
    const previousRoundCount = rounds.value.filter(round => round.roundNumber < currentRoundIndex.value).length
    if (payload.previousScoreMode === 'average' && previousRoundCount === 0) {
      throw new Error('Average scores are available after the first round.')
    }

    let baseScore = 0
    let remainingPoints = 0
    if (payload.previousScoreMode === 'average') {
      if (players.value.length === 0) throw new Error('Add players before calculating an average.')
      const total = players.value.reduce((sum, player) => sum + (individualTotals.value[player.seatIndex.toString()] ?? 0), 0)
      const mean = total / players.value.length
      const roundedAverage = Math.sign(mean) * Math.round(Math.abs(mean))
      baseScore = Math.trunc(roundedAverage / previousRoundCount)
      remainingPoints = roundedAverage - baseScore * previousRoundCount
    }
    const insertIndex = playerInsertIndex(payload.afterSeatIndex, players.value)
    if (config.value.groupingStyle === 'alternating_seats' && currentStarterSeatIndex.value === null) {
      currentStarterSeatIndex.value = starterTrackingByRound.value[currentRoundIndex.value] ?? null
    }
    players.value.splice(insertIndex, 0, newPlayer)

    rounds.value.forEach(round => {
      const key = nextSeatIndex.toString()
      let score: number | null = null
      if (payload.previousScoreMode === 'average' && round.roundNumber < currentRoundIndex.value) {
        const extraPoint = Math.sign(remainingPoints)
        score = baseScore + extraPoint
        remainingPoints -= extraPoint
      }
      round.scores[key] = score
    })

    persistCurrentSession()
  }

  const persistPlayerChanges = () => {
    try {
      persistCurrentSession()
    } catch (error) {
      if (!(error instanceof DOMException) && !(error instanceof SyntaxError)) throw error
      errorMessage.value = 'We could not save the player changes. Your current entries remain on screen.'
    }
  }

  const updatePlayer = (seatIndex: number, playerName: string, position: PlayerUpdatePosition) => {
    const player = players.value.find(item => item.seatIndex === seatIndex)
    const trimmedName = playerName.trim()
    if (!player) throw new Error('The selected player is no longer available.')
    if (!trimmedName) throw new Error('Enter a player name.')

    const updatedPlayers = players.value.filter(item => item.seatIndex !== seatIndex)
    const insertIndex = position === 'unchanged'
      ? players.value.findIndex(item => item.seatIndex === seatIndex)
      : playerInsertIndex(position, updatedPlayers)
    player.playerName = trimmedName
    updatedPlayers.splice(insertIndex, 0, player)
    players.value = updatedPlayers
    persistPlayerChanges()
  }

  const deletePlayer = (seatIndex: number) => {
    if (players.value.length <= 2) throw new Error('At least two players must remain.')
    if (!players.value.some(player => player.seatIndex === seatIndex)) {
      throw new Error('The selected player is no longer available.')
    }

    const deletedIndex = players.value.findIndex(player => player.seatIndex === seatIndex)
    const replacementStarter = currentStarterSeatIndex.value === seatIndex
      ? players.value[(deletedIndex + 1) % players.value.length] : null
    if (currentStarterSeatIndex.value === seatIndex && !replacementStarter) {
      throw new Error('No starting player is available.')
    }
    players.value = players.value.filter(player => player.seatIndex !== seatIndex)
    if (replacementStarter) currentStarterSeatIndex.value = replacementStarter.seatIndex
    if (firstStarterSeatIndex.value === seatIndex) {
      firstStarterSeatIndex.value = completedRounds.value === 0 ? currentStarterSeatIndex.value : null
    }
    rounds.value.forEach(round => { delete round.scores[seatIndex.toString()] })
    persistPlayerChanges()
    return replacementStarter
  }

  const setFirstStarter = (seatIndex: number) => {
    if (!isActive.value || isCompleted.value || completedRounds.value > 0 || currentRoundIndex.value !== 1 || config.value.reportingMode !== 'individual_inputs' || config.value.groupingStyle !== 'single_person_scoring') {
      throw new Error('The starting player cannot be changed on this score page.')
    }
    if (!players.value.some(player => player.seatIndex === seatIndex)) {
      throw new Error('The selected starting player is no longer available.')
    }
    firstStarterSeatIndex.value = seatIndex
    currentStarterSeatIndex.value = seatIndex
    try {
      saveActiveSessionToScratchpad()
      const rawHistory = localStorage.getItem(getStorageKey())
      const history = (rawHistory ? JSON.parse(rawHistory) : []) as PersistedSessionEntry[]
      if (completedRounds.value > 0 || history.some(game => game.id === startedAt.value?.toString())) {
        syncSessionToHistory()
      }
    } catch (error) {
      if (!(error instanceof DOMException) && !(error instanceof SyntaxError)) throw error
      errorMessage.value = 'We could not save the starting player. Your current entries remain on screen.'
    }
  }

  const completeCurrentRound = () => {
    if (isCompleted.value || completedRounds.value >= config.value.totalRounds) return

    if (completedRounds.value + 1 < config.value.totalRounds && currentStarterSeatIndex.value !== null) {
      const currentIndex = players.value.findIndex(player => player.seatIndex === currentStarterSeatIndex.value)
      const nextPlayer = currentIndex < 0 ? undefined : players.value[(currentIndex + 1) % players.value.length]
      if (!nextPlayer) throw new Error('The current starting player is no longer available.')
      currentStarterSeatIndex.value = nextPlayer.seatIndex
    }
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

  const persistSetupChanges = () => {
    const key = getActiveSessionKey()
    const previousScratchpad = localStorage.getItem(key)
    try {
      persistCurrentSession()
    } catch (error) {
      if (previousScratchpad === null) localStorage.removeItem(key)
      else localStorage.setItem(key, previousScratchpad)
      throw error
    }
  }

  const discardCurrentSession = () => {
    const sessionId = startedAt.value?.toString()
    if (sessionId) {
      const historyKey = getStorageKey()
      const history = JSON.parse(localStorage.getItem(historyKey) || '[]') as Array<{ id: string }>
      const remainingHistory = history.filter(game => game.id !== sessionId)
      if (remainingHistory.length === 0) localStorage.removeItem(historyKey)
      else localStorage.setItem(historyKey, JSON.stringify(remainingHistory))
    }

    localStorage.removeItem(getActiveSessionKey())
    players.value = []
    setupGroups.value = []
    rounds.value = []
    startedAt.value = null
    completedRounds.value = 0
    currentRoundIndex.value = 1
    firstStarterSeatIndex.value = null
    currentStarterSeatIndex.value = null
    isActive.value = false
    isCompleted.value = false
    pendingPreviousSession.value = null
  }

  const endCurrentSession = () => {
    try {
      const currentStorageKey = getStorageKey()
      const gameTimestamp = startedAt.value ? startedAt.value.toString() : Date.now().toString()

      if (players.value.length > 0 && (completedRounds.value > 0 || isCompleted.value)) {
        const rawHistory = localStorage.getItem(currentStorageKey)
        let historyList = (rawHistory ? JSON.parse(rawHistory) : []) as PersistedSessionEntry[]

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
          firstStarterSeatIndex: firstStarterSeatIndex.value,
          currentStarterSeatIndex: currentStarterSeatIndex.value,
          setupGroups: setupGroups.value,
          finalScores: finalCalculatedScores,
          completedCleanly: isCompleted.value,
          isCompleted: isCompleted.value,
          isActive: false
        }

        historyList.unshift(sessionSnapshot)
        localStorage.setItem(currentStorageKey, JSON.stringify(historyList))
        console.log('💾 Database: Active scorepad match logged successfully.')
      }

      localStorage.removeItem(getActiveSessionKey())
      players.value = []
      setupGroups.value = []
      rounds.value = []
      startedAt.value = null
      completedRounds.value = 0
      currentRoundIndex.value = 1
      firstStarterSeatIndex.value = null
      currentStarterSeatIndex.value = null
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
    const chosenStarterIndex = players.value.findIndex(player => player.seatIndex === firstStarterSeatIndex.value)
    const startingIndex = chosenStarterIndex < 0 ? 0 : chosenStarterIndex
    const currentStarterIndex = players.value.findIndex(player => player.seatIndex === currentStarterSeatIndex.value)
    rounds.value.forEach((r) => {
      const starterIndex = currentStarterIndex >= 0 && r.roundNumber >= currentRoundIndex.value
        ? (currentStarterIndex + r.roundNumber - currentRoundIndex.value) % totalPlayers
        : (startingIndex + r.roundNumber - 1) % totalPlayers
      const activePlayer = players.value[starterIndex]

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
    firstStarterSeatIndex,
    currentStarterSeatIndex,
    startedAt,
    initializeSession,
    getSetupValues,
    clearScoresForSetup,
    updateCellScore,
    addLatePlayer,
    updatePlayer,
    deletePlayer,
    setFirstStarter,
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
