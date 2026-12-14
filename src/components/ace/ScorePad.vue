<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useGameSessionStore, type PlayerPosition, type PlayerUpdatePosition } from '@/stores/gameSession'
import { useSwipeSettingsStore } from '@/stores/swipeSettings'
import ConfirmationModal from '@/components/ConfirmationModal.vue'
import FinalLeaderBoard from '@/components/FinalLeaderBoard.vue'
import FinalWinnerPanel from '@/components/FinalWinnerPanel.vue'
import AddLatePlayerModal from '@/components/ace/AddLatePlayerModal.vue'
import StartingPlayerModal from '@/components/ace/StartingPlayerModal.vue'


const emit = defineEmits<{
  (e: 'quit'): void
  (e: 'finish'): void
  (e: 'back-to-setup'): void
}>()

const props = defineProps<{
  readOnly?: boolean
}>()


const sessionStore = useGameSessionStore()
const settingsStore = useSwipeSettingsStore()

const { players, rounds, config, playerPlacements, individualTotals, teamTotals, starterTrackingByRound, firstStarterSeatIndex, currentRoundIndex, completedRounds } = storeToRefs(sessionStore)
const { settings } = storeToRefs(settingsStore)
const isLeaderBoardVisible = ref(false)
const isEndGameConfirmationVisible = ref(false)
const isFirstRound = computed(() => currentRoundIndex.value === 1)
const isLastRound = computed(() => currentRoundIndex.value === config.value.totalRounds)
const isWinnerOverlayVisible = ref(false)
const isAddPlayerModalVisible = ref(false)
const isPlayerDetailsVisible = ref(false)
const isStartingPlayerModalVisible = ref(false)
const starterNotice = ref('')
const selectedSeatIndex = ref<number | null>(null)
const selectedPlayer = computed(() => players.value.find(player => player.seatIndex === selectedSeatIndex.value) ?? null)
const hasIndividualPlayers = computed(() =>
  config.value.reportingMode === 'individual_inputs' && config.value.groupingStyle === 'single_person_scoring'
)
const playerNameTooltip = ref<{ name: string; left: number; top: number; above: boolean } | null>(null)
const roundHeaderElements = new Map<number, HTMLElement>()
const scoreTable = ref<HTMLTableElement | null>(null)
const scoreScroller = ref<HTMLDivElement | null>(null)

const hidePlayerNameTooltip = () => { playerNameTooltip.value = null }

const showPlayerNameTooltip = (event: Event, name: string) => {
  if (event.type === 'pointerenter' && (event as PointerEvent).pointerType !== 'mouse') return
  if (!(event.currentTarget instanceof HTMLElement)) return

  const visibleName = [...event.currentTarget.querySelectorAll<HTMLElement>('.player-name-full, .player-name-compact, .quick-fill-name')]
    .find(element => element.getClientRects().length > 0)
  if (!visibleName || (visibleName.textContent?.trim() === name.trim() && visibleName.scrollWidth <= visibleName.clientWidth)) {
    hidePlayerNameTooltip()
    return
  }

  const bounds = event.currentTarget.getBoundingClientRect()
  const maxWidth = Math.min(320, window.innerWidth - 16)
  const above = bounds.bottom + 120 > window.innerHeight && bounds.top > 120
  playerNameTooltip.value = {
    name,
    left: Math.max(8, Math.min(bounds.left, window.innerWidth - maxWidth - 8)),
    top: above ? bounds.top - 8 : bounds.bottom + 8,
    above
  }
}

onMounted(() => {
  window.addEventListener('scroll', hidePlayerNameTooltip, true)
  window.addEventListener('resize', hidePlayerNameTooltip)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', hidePlayerNameTooltip, true)
  window.removeEventListener('resize', hidePlayerNameTooltip)
})

const setRoundHeaderRef = (element: unknown, roundNumber: number) => {
  if (element instanceof HTMLElement) roundHeaderElements.set(roundNumber, element)
  else roundHeaderElements.delete(roundNumber)
}

watch(currentRoundIndex, async roundNumber => {
  await nextTick()
  roundHeaderElements.get(roundNumber)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
})

const compactNames = (names: string[]) => {
  const baseCounts = new Map<string, number>()
  names.forEach(name => {
    const base = name.trim().slice(0, 4).toLowerCase()
    baseCounts.set(base, (baseCounts.get(base) || 0) + 1)
  })

  return new Map(names.map(name => {
    const trimmedName = name.trim()
    const base = trimmedName.slice(0, 4)
    if ((baseCounts.get(base.toLowerCase()) || 0) < 2) {
      return [name, trimmedName.length > 4 ? `${base}...` : trimmedName]
    }

    const nameParts = trimmedName.split(/\s+/)
    const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1]?.replace(/[^a-zA-Z0-9]/g, '') : ''
    const suffix = lastName?.charAt(0).toUpperCase() || trimmedName.replace(/[^a-zA-Z0-9]/g, '').slice(-1).toUpperCase()
    return [name, `${base}...${suffix}`]
  }))
}

const teamNamePrefix = (teamId: number, name: string | undefined) =>
  name === `Team ${teamId}` ? '' : 'Team: '

const rowsToRender = computed(() => {
  if (config.value.reportingMode === 'individual_inputs') {
    const compactNameMap = compactNames(players.value.map(player => player.playerName))
    return players.value.map(p => ({
      key: p.seatIndex.toString(),
      displayName: p.playerName,
      compactDisplayName: compactNameMap.get(p.playerName) || p.playerName,
      isGroupRow: false,
      rank: playerPlacements.value[p.seatIndex.toString()] || '—',
      totalScore: individualTotals.value[p.seatIndex.toString()] || 0,
      seatIndex: p.seatIndex
    }))
  } else {
    const teamsMap: Record<number, string[]> = {}
    players.value.forEach(p => {
      if (!teamsMap[p.assignedTeamId]) {
        teamsMap[p.assignedTeamId] = []
      }

      const targetTeamArray = teamsMap[p.assignedTeamId]
      if (targetTeamArray) {
        targetTeamArray.push(p.playerName)
      }
    })

    return Object.keys(teamsMap).map(teamIdStr => {
      const teamId = parseInt(teamIdStr, 10)
      const playerList = teamsMap[teamId] || [] // FIX: Fallback to safe array
      const compactNameMap = compactNames(playerList)
      const prefix = teamNamePrefix(teamId, playerList[0])

      return {
        key: `team_${teamId}`,
        displayName: `${prefix}${playerList.join(' & ')}`,
        compactDisplayName: `${prefix}${playerList.map((name, index) => index === 0 && !prefix ? name : compactNameMap.get(name) || name).join(' & ')}`,
        isGroupRow: true,
        rank: '—',
        totalScore: teamTotals.value[teamId] || 0,
        seatIndex: teamId
      }
    })
  }
})

const totalsSort = ref<'original' | 'leaders' | 'opposite'>('original')
// Capture order, not row data, so editing scores never moves an active input.
const sortedRowKeys = ref<string[]>([])
const totalsSortDirection = computed(() => {
  if (totalsSort.value === 'original') return 'none'
  const leadersAscending = config.value.winCondition === 'lowest_wins'
  return (totalsSort.value === 'leaders' ? leadersAscending : !leadersAscending) ? 'ascending' : 'descending'
})
const totalsSortAction = computed(() => {
  if (totalsSort.value === 'opposite') return 'Totals: restore original order'
  const ascending = config.value.winCondition === 'lowest_wins'
  const nextAscending = totalsSort.value === 'original' ? ascending : !ascending
  return `Totals: sort ${nextAscending ? 'lowest to highest' : 'highest to lowest'}`
})
const tableRows = computed(() => {
  if (totalsSort.value === 'original') return rowsToRender.value
  const rowsByKey = new Map(rowsToRender.value.map(row => [row.key, row]))
  return sortedRowKeys.value.flatMap(key => {
    const row = rowsByKey.get(key)
    return row ? [row] : []
  })
})
const resetTotalsSort = () => {
  totalsSort.value = 'original'
  sortedRowKeys.value = []
}
const cycleTotalsSort = () => {
  hidePlayerNameTooltip()
  if (totalsSort.value === 'opposite') {
    resetTotalsSort()
    return
  }
  totalsSort.value = totalsSort.value === 'original' ? 'leaders' : 'opposite'
  sortedRowKeys.value = [...rowsToRender.value]
    .sort((first, second) => totalsSortDirection.value === 'ascending'
      ? first.totalScore - second.totalScore
      : second.totalScore - first.totalScore)
    .map(row => row.key)
}

watch(() => players.value.map(player => `${player.seatIndex}:${player.assignedTeamId}`).join(','), resetTotalsSort)

const standings = computed(() => {
  const entries = hasIndividualPlayers.value
    ? rowsToRender.value
    : [...new Set(players.value.map(player => player.assignedTeamId))].map(teamId => {
      const teamPlayers = players.value.filter(player => player.assignedTeamId === teamId)
      const firstPlayer = teamPlayers[0]
      const sharedScore = config.value.reportingMode === 'shared_team_input'
      const teamName = sharedScore ? firstPlayer?.playerName : firstPlayer?.teamName
      return {
        displayName: teamName ? `Team: ${teamName}` : `Team ${teamId}`,
        marqueeName: teamName ? `${teamNamePrefix(teamId, teamName)}${teamName}` : `Team ${teamId}`,
        totalScore: teamTotals.value[teamId] ?? 0,
        members: sharedScore
          ? [...(firstPlayer?.teamMembers ?? []), ...(firstPlayer?.teamMembersIncomplete ? ['Earlier members not recorded'] : []), ...teamPlayers.slice(1).map(player => player.playerName)]
          : teamPlayers.map(player => player.playerName),
      }
    })
  return [...entries]
    .sort((first, second) => config.value.winCondition === 'lowest_wins'
      ? first.totalScore - second.totalScore
      : second.totalScore - first.totalScore)
})

const leaderboardEntries = computed(() => standings.value.map(entry => {
  if (!('marqueeName' in entry)) return entry
  const { marqueeName, ...rest } = entry
  return { ...rest, displayName: marqueeName }
}))

const canAddLatePlayer = computed(() => !props.readOnly && config.value.allowDropIns !== false)

const groupNames = computed(() => {
  const count = Math.max(config.value.totalGroups ?? 0, ...players.value.map(player => player.assignedTeamId))
  return Array.from({ length: count }, (_, index) => `Team ${index + 1}`)
})

const handleAddLatePlayer = (payload: {
  playerName: string
  afterSeatIndex: PlayerPosition
  joinCurrentRound: boolean
  previousScoreMode: 'blank' | 'average'
  groupIndex: number | null
}) => {
  sessionStore.addLatePlayer(payload)
}

const handleUpdatePlayer = (payload: { seatIndex: number; playerName: string; position: PlayerUpdatePosition }) => {
  sessionStore.updatePlayer(payload.seatIndex, payload.playerName, payload.position)
  starterNotice.value = ''
}

const handleDeletePlayer = (seatIndex: number) => {
  const replacementStarter = sessionStore.deletePlayer(seatIndex)
  starterNotice.value = replacementStarter ? `${replacementStarter.playerName} now starts this round.` : ''
  clearResolvedRoundErrors()
}

const handleStarterUpdate = (seatIndex: number) => {
  sessionStore.setFirstStarter(seatIndex)
  starterNotice.value = ''
}

const focusStarterButton = async () => {
  await nextTick()
  document.querySelector<HTMLButtonElement>('[data-starter-control]')?.focus()
}

const requestEndGame = () => {
  if (standings.value.length > 0) isEndGameConfirmationVisible.value = true
}

const showWinnerPanel = () => {
  if (standings.value.length === 0) return

  sessionStore.isCompleted = true
  sessionStore.persistCurrentSession()
  isLeaderBoardVisible.value = true
}

const confirmEndGame = (choice: 'confirm' | 'cancel') => {
  if (choice === 'confirm') showWinnerPanel()
}

const finishGame = () => {
  sessionStore.endCurrentSession()
  emit('finish')
}

const showCompletedWinner = () => {
  isWinnerOverlayVisible.value = true
}

const showCompletedLeaderBoard = () => {
  isWinnerOverlayVisible.value = false
  isLeaderBoardVisible.value = true
}

const showFinalScores = () => {
  if (!validateCurrentRound()) return

  activeErrors.value = []
  sessionStore.completeCurrentRound()
  showCompletedWinner()
}

const handleInputUpdate = (roundNum: number, targetKey: string, event: Event) => {
  const target = event.target as HTMLInputElement
  const val = target.value === '' ? null : parseInt(target.value, 10)
  sessionStore.updateCellScore(roundNum, targetKey, val)
  clearResolvedRoundErrors()
}

const activeErrors = ref<string[]>([])

const clearResolvedRoundErrors = () => {
  if (activeErrors.value.length === 0) return

  const activeRound = rounds.value.find(round => round.roundNumber === currentRoundIndex.value)
  if (!activeRound) return

  const scores = Object.values(activeRound.scores)
  const hasWinner = config.value.mode !== 'swipe' || scores.some(score => score === 0 || score === -10)
  const hasEmptyCells = scores.some(score => score === null || score === undefined)

  activeErrors.value = activeErrors.value.filter(error => {
    if (error === 'A winner must be chosen') return !hasWinner
    if (error === 'All scores must be entered') return hasEmptyCells
    return true
  })
}

const validateCurrentRound = (): boolean => {
  const errors: string[] = []
  const currentRoundNum = currentRoundIndex.value
  const activeRound = rounds.value.find(r => r.roundNumber === currentRoundNum)

  if (!activeRound) return false

  const activeScores = Object.values(activeRound.scores)

  // Swipe requires one of its preset winner markers; ACE remains score-rule agnostic.
  if (config.value.mode === 'swipe') {
    const hasWinner = activeScores.some(score => score === 0 || score === -10)
    if (!hasWinner) {
      errors.push('A winner must be chosen')
    }
  }

  const hasEmptyCells = activeScores.some(score => score === null || score === undefined)
  if (hasEmptyCells) {
    errors.push('All scores must be entered')
  }

  activeErrors.value = errors
  return errors.length === 0
}

const advanceToNextRound = async () => {
  if (!validateCurrentRound()) return

  activeErrors.value = []

  const previousRound = currentRoundIndex.value
  const wasCompleted = sessionStore.isCompleted
  sessionStore.completeCurrentRound()
  if (currentRoundIndex.value !== previousRound || (!wasCompleted && sessionStore.isCompleted)) resetTotalsSort()
  if (!wasCompleted && sessionStore.isCompleted) {
    showCompletedWinner()
  } else if (currentRoundIndex.value !== previousRound) {
    await nextTick()
    if (scoreScroller.value) scoreScroller.value.scrollTop = 0
    scoreTable.value?.querySelector<HTMLInputElement>(`tbody tr:first-child input[data-round="${currentRoundIndex.value}"]`)?.focus({ preventScroll: true })
  }
}

const triggerQuickFill = (targetKey: string) => {
  const amount = config.value.quickFillAmount
  const currentRoundNum = currentRoundIndex.value

  rowsToRender.value.forEach(row => {
    const currentScore = sessionStore.rounds.find(r => r.roundNumber === currentRoundNum)?.scores[row.key]

    if (row.key !== targetKey && (currentScore === 0 || currentScore === -10)) {
      sessionStore.updateCellScore(currentRoundNum, row.key, null)
    }
  })

  sessionStore.updateCellScore(currentRoundNum, targetKey, amount)
  clearResolvedRoundErrors()
}

const toggleQuickFillValue = () => {
  const oldAmount = config.value.quickFillAmount
  const newAmount = oldAmount === -10 ? 0 : -10

  config.value.quickFillAmount = newAmount

  sessionStore.rounds.forEach(round => {
    Object.keys(round.scores).forEach(key => {
      if (round.scores[key] === oldAmount) {
        sessionStore.updateCellScore(round.roundNumber, key, newAmount)
      }
    })
  })

  console.log(`🔄 Matrix Rule Toggle: Converted all winner tokens from ${oldAmount} to ${newAmount} PTS.`)
}

</script>

<template>
  <div class="score-pad flex-1 flex flex-col select-none" :class="{ 'score-pad-grid': !isLeaderBoardVisible, 'score-totals-end': settings.totalColumnPlacement === 'end' }">
    <Teleport to="body">
      <div
        v-if="playerNameTooltip"
        aria-hidden="true"
        class="player-name-tooltip pointer-events-none fixed z-[70] rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm font-bold text-white shadow-xl"
        :style="{ left: `${playerNameTooltip.left}px`, top: `${playerNameTooltip.top}px`, transform: playerNameTooltip.above ? 'translateY(-100%)' : undefined }"
      >
        {{ playerNameTooltip.name }}
      </div>
    </Teleport>
    <AddLatePlayerModal
      v-model="isAddPlayerModalVisible"
      :players="players"
      :is-group-mode="config.groupingStyle !== 'single_person_scoring' || config.reportingMode === 'shared_team_input'"
      :allow-group-position="config.reportingMode === 'individual_inputs' && config.groupingStyle === 'alternating_seats'"
      :shared-team-input="config.reportingMode === 'shared_team_input'"
      :group-names="groupNames"
      :previous-round-count="currentRoundIndex - 1"
      @add="handleAddLatePlayer"
    />
    <AddLatePlayerModal
      v-model="isPlayerDetailsVisible"
      :players="players"
      :is-group-mode="false"
      :mode="props.readOnly ? 'view' : 'update'"
      :selected-player="selectedPlayer"
      @update-player="handleUpdatePlayer"
      @delete-player="handleDeletePlayer"
    />
    <StartingPlayerModal
      v-model="isStartingPlayerModalVisible"
      :players="players"
      :first-starter-seat-index="firstStarterSeatIndex"
      @save="handleStarterUpdate"
      @closed="focusStarterButton"
    />
    <FinalWinnerPanel
      v-if="isWinnerOverlayVisible && standings[0]"
      :winner-name="standings[0].displayName"
      :winner-score="standings[0].totalScore"
      @finished="showCompletedLeaderBoard"
    />
    <ConfirmationModal
      v-model="isEndGameConfirmationVisible"
      title="End this score page?"
      message="This score page will be marked complete and will no longer be editable."
      confirm-label="End Game"
      @choice="confirmEndGame"
    />
    <FinalLeaderBoard
      v-if="isLeaderBoardVisible"
      :entries="leaderboardEntries"
      :team-mode="!hasIndividualPlayers"
      @finish="finishGame"
    />

    <template v-else>
      <div v-if="starterNotice" role="status" class="score-starter-notice flex items-center justify-between gap-3 bg-blue-950/60 px-4 py-3 text-xs font-bold text-blue-200">
        <span>{{ starterNotice }}</span>
        <button type="button" class="rounded-lg px-2 py-1 text-blue-200 hover:text-white" aria-label="Dismiss starting player notice" @click="starterNotice = ''">✕</button>
      </div>
      <!-- 👑 Winner Quick Fill Row (Only unfolds if active mode config allows it) -->
      <section v-if="config.useQuickFill && !props.readOnly" class="score-quickfill w-full overflow-hidden bg-slate-800/40 border-b border-slate-700/30 px-4 py-3">
      <div class="mx-auto w-fit max-w-full">
         <div class="score-quickfill-rule flex items-center space-x-3 mb-2">
          <span class="text-[10px] font-black tracking-wider text-slate-400 uppercase">
            Winner Quick Fill
          </span>
          <!-- Clickable Interactive Value Rule Toggle Badge -->
          <button
            type="button"
            @click="toggleQuickFillValue"
            class="text-[9px] font-black text-teal-400 uppercase tracking-widest bg-teal-950/60 hover:bg-teal-900 border border-teal-500/30 px-2 py-0.5 rounded transition-all active:scale-95 cursor-pointer flex items-center space-x-1"
          >
            <span>VALUE: {{ config.quickFillAmount }} PTS</span>
            <span class="text-slate-500 font-normal">🔄</span>
          </button>
        </div>
        <div class="flex max-w-full flex-wrap gap-2 pb-1">

          <button
            v-for="row in rowsToRender"
            :key="row.key"
            :aria-label="`Choose ${row.displayName} as winner`"
            @pointerenter="showPlayerNameTooltip($event, row.displayName)"
            @pointerleave="hidePlayerNameTooltip"
            @focus="showPlayerNameTooltip($event, row.displayName)"
            @blur="hidePlayerNameTooltip"
            @click="hidePlayerNameTooltip(); triggerQuickFill(row.key)"
            class="quick-fill-player-button w-[100px] min-w-[100px] max-w-[100px] shrink-0 bg-slate-800 border border-slate-600/70 hover:border-teal-500 rounded-xl px-2 py-2 text-xs font-black text-slate-200 active:scale-95 transition-all shadow flex items-center space-x-1.5 cursor-pointer"
          >
            <span>👑</span>
            <span class="quick-fill-name quick-fill-name-compact truncate lg:hidden">{{ row.compactDisplayName }}</span>
            <span class="quick-fill-name quick-fill-name-full hidden min-w-0 lg:block">{{ row.displayName }}</span>
          </button>
        </div>
      </div>
      </section>

      <!-- Dynamic Score Board Grid Wrapper -->
      <main class="score-board-main w-full mx-auto p-4 flex flex-col flex-1">
      <div class="score-board-card w-full bg-slate-800/90 border border-slate-700/60 rounded-2xl shadow-2xl flex flex-col flex-1">
        <div ref="scoreScroller" class="score-scroller overflow-x-auto w-full relative" tabindex="0" role="region" aria-label="Scores by player and round">
          <table ref="scoreTable" :style="{ '--score-round-count': config.totalRounds }" class="score-table w-full text-left border-collapse table-fixed">
            <colgroup>
              <col class="score-player-track" />
              <col v-if="settings.totalColumnPlacement === 'rightOfPlayers'" class="score-total-track" />
              <col v-for="r in rounds" :key="r.roundNumber" />
              <col v-if="settings.totalColumnPlacement === 'end'" class="score-total-track" />
            </colgroup>
            <thead>
              <tr class="bg-slate-900/60 border-b border-slate-700/60 text-[10px] font-black tracking-widest text-slate-400 uppercase">
                <!-- Frozen Left Name Header Column -->
                <th class="score-player-column sticky left-0 bg-slate-800 z-20 p-3 w-48 shadow-[2px_0_5px_rgba(0,0,0,0.3)]">
                  {{ config.reportingMode === 'individual_inputs' ? 'PLAYERS' : 'TEAMS' }}
                </th>

                <!-- Totals Placement Route A: Placed right next to player identifiers -->
                <th v-if="settings.totalColumnPlacement === 'rightOfPlayers'" :aria-sort="totalsSortDirection" class="sticky-total-left p-3 text-center w-20 font-black text-amber-400 border-r border-slate-700/40">
                  <button type="button" :aria-label="totalsSortAction" class="totals-sort-button" @click="cycleTotalsSort">
                    TOTALS <span aria-hidden="true">{{ totalsSortDirection === 'ascending' ? '↑' : totalsSortDirection === 'descending' ? '↓' : '↕' }}</span>
                  </button>
                </th>

                <!-- Sequential Rounds Index Map Loop -->
                <th
                  v-for="r in rounds"
                  :key="r.roundNumber"
                  :ref="element => setRoundHeaderRef(element, r.roundNumber)"
                  :class="[
                    'score-round-column p-3 text-center border-r border-slate-700/30 text-xs font-black select-none',
                    currentRoundIndex === r.roundNumber ? 'bg-teal-950 text-teal-400' : 'text-slate-400'
                  ]"
                >
                  R{{ r.roundNumber }}
                </th>

                <!-- Totals Placement Route B: Far Right Margin Edge -->
                <th v-if="settings.totalColumnPlacement === 'end'" :aria-sort="totalsSortDirection" class="sticky-total-right p-3 text-center w-24 font-black text-amber-400">
                  <button type="button" :aria-label="totalsSortAction" class="totals-sort-button" @click="cycleTotalsSort">
                    TOTALS <span aria-hidden="true">{{ totalsSortDirection === 'ascending' ? '↑' : totalsSortDirection === 'descending' ? '↓' : '↕' }}</span>
                  </button>
                </th>
              </tr>
            </thead>

            <tbody class="divide-y divide-slate-700/40">
              <tr v-for="row in tableRows" :key="row.key" class="border-b border-slate-700/40 h-14 bg-slate-800/40">

                                <!-- Frozen Left Name/Team Value Cell Block -->
                <td class="score-player-column sticky left-0 z-10 p-3 border-r border-slate-700/40 w-48 min-w-[192px] max-w-[192px]">

                  <!-- Blue Left-Edge Vertical Marker Strip -->
                  <div
                    v-if="!props.readOnly && starterTrackingByRound[currentRoundIndex] === row.seatIndex"
                    class="absolute left-0 top-1 bottom-1 w-1 bg-gradient-to-b from-blue-400 to-indigo-500 rounded-r shadow shadow-blue-500/50"
                  ></div>

                  <button
                    v-if="hasIndividualPlayers"
                    type="button"
                    class="block w-full min-w-0 pl-1 text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400"
                    :aria-label="`${props.readOnly ? 'View' : 'Update'} player ${row.displayName}`"
                    @pointerenter="showPlayerNameTooltip($event, row.displayName)"
                    @pointerleave="hidePlayerNameTooltip"
                    @focus="showPlayerNameTooltip($event, row.displayName)"
                    @blur="hidePlayerNameTooltip"
                    @click="hidePlayerNameTooltip(); selectedSeatIndex = row.seatIndex; isPlayerDetailsVisible = true"
                  >
                    <span class="player-name-full hidden md:block font-black text-sm text-slate-100 truncate tracking-wide">
                      {{ row.displayName }}
                    </span>
                    <span class="player-name-compact block md:hidden font-black text-sm text-slate-100 truncate tracking-wide">
                      {{ row.compactDisplayName }}
                    </span>
                  </button>
                  <div v-else class="flex items-center justify-between space-x-2 min-w-0 pl-1">
                    <span class="player-name-full hidden md:block font-black text-sm text-slate-100 truncate tracking-wide">
                      {{ row.displayName }}
                    </span>
                    <span class="player-name-compact block md:hidden font-black text-sm text-slate-100 truncate tracking-wide">
                      {{ row.compactDisplayName }}
                    </span>
                  </div>

                  <!-- ⏱️ The Pulsing Round Starter Capsule Token -->
                  <button
                    v-if="!props.readOnly && hasIndividualPlayers && completedRounds === 0 && starterTrackingByRound[currentRoundIndex] === row.seatIndex"
                    type="button"
                    data-starter-control
                    data-starter-indicator
                    :aria-label="`Change round 1 starting player; ${row.displayName} starts this round`"
                    class="relative mt-1 inline-flex min-h-9 min-w-11 animate-pulse items-center justify-center rounded border border-blue-500/30 bg-blue-950/40 px-2 text-[9px] font-black uppercase tracking-widest text-blue-400 hover:border-blue-400 hover:text-blue-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 before:absolute before:-inset-1"
                    @click="isStartingPlayerModalVisible = true"
                  >
                    START
                  </button>
                  <span
                    v-else-if="!props.readOnly && starterTrackingByRound[currentRoundIndex] === row.seatIndex"
                    data-starter-indicator
                    :aria-label="`${row.displayName} starts this round`"
                    class="text-[9px] font-black text-blue-400 uppercase tracking-widest bg-blue-950/40 px-1.5 py-0.5 rounded border border-blue-500/20 mr-1 animate-pulse flex-shrink-0"
                  >
                    START
                  </span>
                </td>

                <!-- Totals Rendering Route A Inside Grid Layout -->
                <td v-if="settings.totalColumnPlacement === 'rightOfPlayers'" class="sticky-total-left p-3 text-center font-black text-lg text-amber-400 border-r border-slate-700/40">
                  {{ row.totalScore }}
                </td>

                <!-- Input Entry Cell Loop Fields -->
                <td
                  v-for="r in rounds"
                  :key="r.roundNumber"
                  :class="[
                    'score-round-column p-2 relative border-r border-slate-700/30 transition-colors',
                    currentRoundIndex === r.roundNumber ? 'bg-teal-950/20 ring-1 ring-teal-500/30 ring-inset' : 'bg-slate-950/20 opacity-30'
                  ]"
                >
                  <!-- FIX: Only lock out future rounds that haven't been reached yet -->
                  <input
                    type="number"
                    pattern="[0-9]*"
                    inputmode="numeric"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    :data-round="r.roundNumber"
                    :value="r.scores[row.key]"
                    @input="handleInputUpdate(r.roundNumber, row.key, $event)"
                    placeholder="—"
                    :disabled="props.readOnly || r.roundNumber > currentRoundIndex"
                    :class="[
                      'w-full bg-transparent text-center font-bold text-sm text-white focus:outline-none placeholder-slate-700 select-all',
                      props.readOnly || r.roundNumber > currentRoundIndex ? 'cursor-not-allowed text-slate-600' : ''
                    ]"
                  />

                </td>

                <!-- Totals Rendering Route B Inside Grid Layout -->
                <td v-if="settings.totalColumnPlacement === 'end'" class="sticky-total-right p-3 text-center font-black text-lg text-amber-400">
                  {{ row.totalScore }}
                </td>
              </tr>
            </tbody>
          </table>

        <div v-if="canAddLatePlayer" class="score-add-player border-t border-slate-700/50 pl-1">
          <button
            type="button"
            class="my-[3px] min-h-11 rounded-lg px-1 text-[10px] font-bold uppercase tracking-wide text-slate-400 transition-colors hover:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400"
            @click="isAddPlayerModalVisible = true"
          >
            + Add Player
          </button>
        </div>
        </div>

         <!-- Dynamic Error Validation Feedback Banner Panel -->
        <div v-if="activeErrors.length > 0" role="alert" class="score-errors bg-rose-950/40 border-t border-rose-500/20 px-4 py-3 space-y-1 animate-fade-in">
          <div v-for="err in activeErrors" :key="err" class="flex items-center space-x-2 text-rose-400 text-xs font-black uppercase tracking-wide">
            <span>⚠️</span>
            <span>{{ err }}</span>
          </div>
        </div>

        <!-- Footer Score Controls Toolbar -->
        <div class="score-footer bg-slate-900/80 px-4 py-4 border-t border-slate-700/50 flex flex-wrap items-center justify-between gap-3">
          <p class="score-round-counter text-xs text-slate-400 font-medium">
            <template v-if="props.readOnly">
              {{ completedRounds < config.totalRounds ? 'Ended Early' : 'Completed game' }}
            </template>
            <template v-else>
              <span class="text-white font-bold">Round {{ currentRoundIndex }}</span> of {{ config.totalRounds }}
            </template>
          </p>

          <div v-if="!props.readOnly" class="score-footer-actions flex flex-wrap items-stretch justify-start gap-2">
            <button
              v-if="!isLastRound"
              type="button"
              @click="isFirstRound ? emit('quit') : requestEndGame()"
              :class="isFirstRound
                ? 'rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-200 shadow-lg transition-all hover:border-slate-500 hover:bg-slate-700 active:scale-95 cursor-pointer'
                : 'rounded-xl border border-rose-500/50 bg-rose-950/40 px-4 py-3 text-xs font-black uppercase tracking-wider text-rose-300 shadow-lg transition-all hover:border-rose-400 hover:bg-rose-900/60 active:scale-95 cursor-pointer'"
            >
              {{ isFirstRound ? 'Cancel Game' : 'End Game' }}
            </button>
            <button
              type="button"
              @click="completedRounds === 0 ? emit('back-to-setup') : emit('quit')"
              class="rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-200 shadow-lg transition-all hover:border-slate-500 hover:bg-slate-700 active:scale-95 cursor-pointer"
            >
              {{ completedRounds === 0 ? 'Back to Setup' : 'Pause Game' }}
            </button>
            <button
              v-if="!isLastRound"
              @click="advanceToNextRound"
              type="button"
              class="bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-black text-xs py-3 px-6 rounded-xl shadow-lg active:scale-95 transition-all uppercase tracking-wider cursor-pointer"
            >
              Next Round ➔
            </button>
            <button
              v-else
              type="button"
              @click="showFinalScores"
              class="rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              See Final Scores
            </button>
          </div>
          <button
            v-else
            type="button"
            @click="emit('quit')"
            class="rounded-xl bg-slate-700 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg transition-all hover:bg-slate-600 active:scale-95 cursor-pointer"
          >
            Back to Sessions
          </button>
        </div>
      </div>

      </main>
    </template>

  </div>
</template>

<style scoped>
.score-pad {
  --score-player-width: 12rem;
  --score-total-width: 5rem;
  --score-round-width: 4rem;
}

.score-totals-end {
  --score-total-width: 6rem;
}

.score-pad-grid,
.score-board-main,
.score-board-card {
  min-height: 0;
}

.score-board-main {
  max-width: 100rem;
}

.score-scroller {
  flex: 1;
  min-height: 3.5rem;
  overflow: auto;
  border-radius: 1rem 1rem 0 0;
  scroll-padding-top: 5rem;
  scroll-padding-left: var(--score-player-width);
}

.score-pad:not(.score-totals-end) .score-scroller {
  scroll-padding-left: calc(var(--score-player-width) + var(--score-total-width));
}

.score-totals-end .score-scroller {
  scroll-padding-right: var(--score-total-width);
}

.score-scroller:focus-visible {
  outline: 2px solid #2dd4bf;
  outline-offset: -2px;
}

.score-table input:focus-visible {
  outline: 2px solid #2dd4bf;
  outline-offset: 2px;
  border-radius: 0.25rem;
}

.score-table {
  min-width: max(600px, calc(var(--score-player-width) + var(--score-total-width) + var(--score-round-width) * var(--score-round-count)));
}

.score-player-column {
  width: var(--score-player-width) !important;
  min-width: var(--score-player-width) !important;
  max-width: var(--score-player-width) !important;
}

.score-round-column {
  width: var(--score-round-width);
}

.score-table thead th {
  position: sticky;
  top: 0;
  z-index: 30;
  background-color: #1e293b;
}

.score-table thead th.bg-teal-950 {
  background-color: #022f2e;
}

.score-table thead th.score-player-column,
.score-table thead th.sticky-total-left,
.score-table thead th.sticky-total-right {
  z-index: 35 !important;
}

.score-add-player {
  position: sticky;
  left: 0;
  width: var(--score-player-width);
}

.score-quickfill {
  flex-shrink: 0;
  max-height: 25%;
  overflow-y: auto;
}

.score-footer,
.score-errors {
  flex-shrink: 0;
}

.score-footer {
  padding-bottom: max(1rem, env(safe-area-inset-bottom));
  border-radius: 0 0 1rem 1rem;
}

.score-footer button {
  min-height: 44px;
}

.score-footer button,
.quick-fill-player-button {
  transition-property: color, background-color, border-color, box-shadow, transform;
}

.score-footer button:focus-visible {
  outline: 2px solid #2dd4bf;
  outline-offset: 2px;
}

@media (min-width: 1280px) {
  .score-pad {
    --score-round-width: 4.75rem;
  }
}

.player-name-tooltip {
  max-width: min(20rem, calc(100vw - 1rem));
  overflow-wrap: anywhere;
}

/* Force native box-sizing layers to prevent subpixel layout shift bleeding */
table {
  border-collapse: collapse !important;
  border-spacing: 0 !important;
}
th, td {
  box-sizing: border-box;
}

tbody tr {
  height: 3.5rem;
}

/* Frozen Left Side Column: Anchors player identity cells on mobile swipes */
td.sticky, th.sticky {
  background-color: #1e293b !important;
  position: sticky !important;
  left: 0 !important;
  z-index: 20;
  display: table-cell !important;
  vertical-align: middle;
}

.totals-sort-button {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 0.25rem;
  width: 100%;
  min-height: 44px;
  font-size: 9px;
  letter-spacing: normal;
  cursor: pointer;
}

.totals-sort-button:focus-visible {
  outline: 2px solid #2dd4bf;
  outline-offset: 2px;
  border-radius: 0.25rem;
}

/* Totals Position A: Frozen directly to the right margin edge of player names */
.sticky-total-left {
  position: sticky !important;
  left: calc(var(--score-player-width) - 1px) !important; /* Overlap the player-column border to avoid a scroll seam */
  z-index: 25 !important;
  background-color: #1e293b !important;
  box-shadow: 2px 0 5px rgba(0, 0, 0, 0.3);
  width: var(--score-total-width) !important;
  min-width: var(--score-total-width) !important;
  max-width: var(--score-total-width) !important;
}

/* Totals Position B: Frozen to the absolute far right edge of the table margin */
.sticky-total-right {
  position: sticky !important;
  right: 0 !important;
  z-index: 20 !important;
  background-color: #1e293b !important;
  box-shadow: -2px 0 5px rgba(0, 0, 0, 0.3);
  width: var(--score-total-width) !important;
  min-width: var(--score-total-width) !important;
  max-width: var(--score-total-width) !important;
}

/* Clean standard phone hardware up and down spin buttons from blocking inputs */
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type=number] {
  appearance: textfield;
  -moz-appearance: textfield;
}

@media (orientation: landscape) and (max-height: 520px) and (max-width: 1279px) {
  .score-pad {
    --score-player-width: 8rem;
    --score-total-width: 3.5rem;
    --score-round-width: 2.75rem;
  }

  .score-totals-end {
    --score-total-width: 3.75rem;
  }

  .score-quickfill {
    padding: 0.35rem 0.75rem;
    max-height: 18%;
  }

  .score-quickfill > div > div:first-child {
    margin-bottom: 0.25rem;
  }

  .score-quickfill button {
    padding: 0.35rem 0.6rem;
  }

  .score-board-main {
    padding: 0.5rem;
  }

  .score-round-column {
    padding: 0.25rem !important;
  }

  tbody tr {
    height: 2.6rem;
  }

  .sticky-total-left {
    padding: 0.25rem !important;
  }

  .sticky-total-right {
    padding: 0.25rem !important;
  }

  .score-table input[type='number'] {
    font-size: 0.75rem;
  }
}

@media (min-width: 768px) {
  .score-pad {
    --score-player-width: 9rem;
    --score-total-width: 6.6rem;
  }

  .score-player-track {
    width: var(--score-player-width);
  }

  .score-total-track {
    width: var(--score-total-width);
  }

  .score-round-column {
    width: auto;
  }

  .score-board-main,
  .score-board-main *,
  .score-table input[type='number'],
  .score-quickfill,
  .score-quickfill *,
  .score-starter-notice,
  .score-starter-notice * {
    font-size: var(--text-app-body);
  }

  .score-table thead *,
  .score-add-player button {
    font-size: var(--text-app-label);
  }

  .score-quickfill-rule,
  .score-quickfill-rule *,
  .score-quickfill .quick-fill-name,
  .score-round-counter,
  .score-round-counter *,
  .score-footer button,
  .score-footer button * {
    font-size: var(--text-app-caption);
  }

  .score-add-player button {
    max-width: 100%;
  }
}

@media (min-width: 1024px) {
  .score-quickfill > div > div:last-child {
    overflow-x: auto;
  }

  .quick-fill-player-button {
    width: max-content;
    max-width: none;
    text-align: left;
  }

  .quick-fill-name-full {
    white-space: nowrap;
  }
}

@media (orientation: landscape) and (max-height: 520px) and (min-width: 768px) and (max-width: 1279px) {
  .score-pad {
    --score-player-width: 6rem;
    --score-round-width: 4rem;
  }

  .score-quickfill > div {
    display: flex;
    align-items: center;
    gap: 1rem;
    width: 100%;
  }

  .score-quickfill > div > div:first-child {
    flex-shrink: 0;
    margin-bottom: 0;
  }

  .score-quickfill > div > div:last-child {
    flex: 1;
    min-width: 0;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 0;
  }

  .score-footer {
    padding-top: 0.625rem;
    padding-bottom: max(0.625rem, env(safe-area-inset-bottom));
  }
}

@media (min-width: 768px) and (pointer: coarse) and (hover: none) {
  .score-pad {
    --score-round-width: 4.75rem;
  }

  .score-table .player-name-full,
  .score-table .player-name-compact,
  .score-table input[type='number'],
  .score-table tbody .sticky-total-left,
  .score-table tbody .sticky-total-right {
    font-size: 1.25rem;
  }

  .score-quickfill .quick-fill-name {
    font-size: 1rem;
  }

  .player-name-tooltip {
    font-size: 1.125rem;
  }
}

@media (max-width: 767px) {
  .score-pad {
    --score-player-width: 6rem;
  }
}

@media (max-width: 640px) {
  .score-footer {
    flex-direction: column;
    align-items: stretch;
  }

  .score-footer > p,
  .score-footer-actions,
  .score-footer > button {
    width: 100%;
  }

  .score-footer-actions {
    flex-wrap: nowrap;
    align-items: stretch;
  }

  .score-footer-actions > button {
    flex: 1;
    min-width: 0;
    padding-left: 0.375rem;
    padding-right: 0.375rem;
    overflow-wrap: anywhere;
    letter-spacing: normal;
  }
}

</style>
