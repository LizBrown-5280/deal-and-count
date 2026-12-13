<script setup lang="ts">
import { computed, ref, toRaw } from 'vue'
import { createEmptyCanastaSession, type CanastaHandInputs, type CanastaTeamId } from '@/types/canasta'
import TeamScoringSection from './TeamScoringSection.vue'
import TotalsOnlyColumn from './TotalsOnlyColumn.vue'
import TotalsLayout from './TotalsLayout.vue'
import { CANASTA_ROUNDS } from '@/services/canasta/roundConstants'
import { scoreCanastaHand } from '@/services/canasta/scoring'
import ConfirmationModal from '@/components/ConfirmationModal.vue'
import FinalWinnerPanel from '@/components/FinalWinnerPanel.vue'
import FinalLeaderBoard from '@/components/FinalLeaderBoard.vue'
import { useReleaseNotesStore } from '@/stores/releaseNotes'

const releaseNotesStore = useReleaseNotesStore()

// Prop configuration to dictate which sheet variant view to paint
const props = defineProps<{
  scoringMode: 'both_teams_totals' | 'one_team_full_one_totals' | 'both_teams_full'
  weTeamName: string
  themTeamName: string
  starterPlayerName?: string
  seatingPlayers?: Array<{ id: number; name: string; team: 'teamWe' | 'teamThey' }>
  readOnly?: boolean
  completed?: boolean
  handState?: ReturnType<typeof createEmptyCanastaSession>['handState']
  activeRound?: number
  canReturnToSetup?: boolean
}>()

const emit = defineEmits<{
  (e: 'exit'): void
  (e: 'settings'): void
  (e: 'finished'): void
  (e: 'complete'): void
  (e: 'back-to-setup'): void
  (e: 'update:handState', value: ReturnType<typeof createEmptyCanastaSession>['handState']): void
  (e: 'update:activeRound', value: number): void
}>()

const activeHandIndex = ref(props.activeRound || 1)
const availableRounds = CANASTA_ROUNDS
const activeTabMode = ref<'hands' | 'totals'>('hands')
const isEndGameConfirmationVisible = ref(false)
const isWinnerOverlayVisible = ref(false)
const isLeaderBoardVisible = ref(false)
const session = ref(createEmptyCanastaSession('bothTeams'))
const handState = computed(() => props.handState || session.value.handState)

const activeHandId = computed(() => `hand${activeHandIndex.value}` as 'hand1' | 'hand2' | 'hand3' | 'hand4')
const activeHand = computed(() => handState.value[activeHandId.value])

const totalsByTeam = computed(() => {
  const buildTeamTotals = (teamId: CanastaTeamId) => {
    const roundTotals = CANASTA_ROUNDS.map(round => scoreCanastaHand(handState.value[round.id][teamId]).total)
    return {
      hand1: roundTotals[0] || 0,
      hand2: roundTotals[1] || 0,
      hand3: roundTotals[2] || 0,
      hand4: roundTotals[3] || 0,
      grandTotal: roundTotals.reduce((sum, value) => sum + value, 0),
    }
  }

  return { teamWe: buildTeamTotals('teamWe'), teamThey: buildTeamTotals('teamThey') }
})

const leaderStatusMessage = computed(() => {
  const difference = totalsByTeam.value.teamWe.grandTotal - totalsByTeam.value.teamThey.grandTotal
  if (difference === 0) return 'Scores are tied • Enter round values to see the leader'
  return difference > 0
    ? `${props.weTeamName || 'We'} lead by ${difference.toLocaleString('en-US')} points`
    : `${props.themTeamName || 'Them'} lead by ${Math.abs(difference).toLocaleString('en-US')} points`
})

const standings = computed(() => [
  { displayName: props.weTeamName || 'We', totalScore: totalsByTeam.value.teamWe.grandTotal },
  { displayName: props.themTeamName || 'Them', totalScore: totalsByTeam.value.teamThey.grandTotal },
].sort((first, second) => second.totalScore - first.totalScore))

const teamStandings = computed(() => [
  { displayName: props.seatingPlayers?.length ? 'Team We' : props.weTeamName || 'We', totalScore: totalsByTeam.value.teamWe.grandTotal, members: props.seatingPlayers?.filter(player => player.team === 'teamWe').map(player => player.name) ?? [] },
  { displayName: props.seatingPlayers?.length ? 'Team Them' : props.themTeamName || 'Them', totalScore: totalsByTeam.value.teamThey.grandTotal, members: props.seatingPlayers?.filter(player => player.team === 'teamThey').map(player => player.name) ?? [] },
].sort((first, second) => second.totalScore - first.totalScore))

const winner = computed(() => standings.value[0])

const confirmEndGame = (choice: 'confirm' | 'cancel') => {
  if (choice !== 'confirm') return
  emit('complete')
  isLeaderBoardVisible.value = true
}

const showFinalStandings = () => {
  isWinnerOverlayVisible.value = false
  isLeaderBoardVisible.value = true
}

const updateTeamInputs = (teamId: CanastaTeamId, value: CanastaHandInputs) => {
  const nextHandState = structuredClone(toRaw(handState.value))
  nextHandState[activeHandId.value][teamId] = value
  session.value.handState = nextHandState
  emit('update:handState', nextHandState)
}

const selectRound = (roundIndex: number) => {
  activeHandIndex.value = roundIndex
  activeTabMode.value = 'hands'
  emit('update:activeRound', roundIndex)
}
</script>

<template>
  <div class="min-h-screen w-full bg-slate-950 text-slate-100 px-4 py-6 flex flex-col items-center select-none overflow-y-auto">
    <FinalWinnerPanel
      v-if="isWinnerOverlayVisible && winner"
      :winner-name="winner.displayName"
      :winner-score="winner.totalScore"
      @finished="showFinalStandings"
    />
    <ConfirmationModal
      v-model="isEndGameConfirmationVisible"
      title="End this Canasta game?"
      message="This score page will be marked complete and can no longer be edited."
      confirm-label="End Game"
      @choice="confirmEndGame"
    />
    <FinalLeaderBoard
      v-if="isLeaderBoardVisible"
      :entries="teamStandings"
      team-mode
      @finish="emit('finished')"
    />

    <!-- 🎴 CORE CONTAINER BRANDING CARD HEADER -->
    <header class="w-full max-w-4xl bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-2xl backdrop-blur-md mb-5 relative overflow-hidden">
      <div class="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-purple-500/20 to-transparent" />

      <div class="flex items-center justify-between">
        <div class="space-y-0.5 text-left">
          <p class="text-[10px] font-black tracking-[0.25em] text-purple-400 uppercase">Score Tracker</p>
          <div class="flex items-center space-x-2">
            <h2 class="text-2xl font-black tracking-wide text-white">Canasta Pad</h2>
            <span class="text-xs">🃏</span>
          </div>
          <p class="text-xs font-medium text-slate-500 italic mt-0.5">Scoring has never been simpler!</p>
        </div>

        <!-- System Utility Quick-Action Buttons -->
        <div class="flex items-center space-x-2.5">
          <button v-if="props.completed" @click="isLeaderBoardVisible = true" type="button" class="p-2 bg-slate-950 border border-slate-800/80 rounded-xl text-amber-400 hover:text-amber-300 transition-colors shadow cursor-pointer" aria-label="View final standings">
            🏆
          </button>
          <button @click="emit('exit')" type="button" class="p-2 bg-slate-950 border border-slate-800/80 rounded-xl text-slate-400 hover:text-slate-200 transition-colors shadow cursor-pointer">
            🏠
          </button>
          <button @click="emit('settings')" type="button" aria-label="Game Settings" :aria-description="releaseNotesStore.hasUnreadNotes ? 'Unread release notes' : undefined" class="p-2 bg-slate-950 border border-slate-800/80 rounded-xl text-slate-400 hover:text-slate-200 transition-colors shadow cursor-pointer">
            <span aria-hidden="true" class="relative inline-flex">
              ⚙️
              <span v-if="releaseNotesStore.hasUnreadNotes" data-unread-release-notes class="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-yellow-400 ring-1 ring-slate-900"></span>
            </span>
          </button>
        </div>
      </div>

      <!-- Live Sheet Operational Configuration Info Badge String -->
      <div class="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-bold text-slate-500">
        <div class="flex items-center space-x-1.5">
          <span>📋</span>
          <span class="uppercase tracking-wide">
            Active Mode:
            <span class="text-purple-400">
              {{ props.scoringMode === 'both_teams_full' ? 'Both Teams Full Scoring' : props.scoringMode === 'both_teams_totals' ? 'Both Teams Totals Only' : 'Mixed Column Tally' }}
            </span>
          </span>
        </div>
      </div>
    </header>
    <!-- 📅 SEQUENTIAL TAB SEPARATOR NAVIGATION GRID BAR -->
    <div class="w-full max-w-4xl bg-slate-900/40 border border-slate-800/60 p-2 rounded-xl mb-5 flex flex-col sm:flex-row gap-2 items-center justify-between shadow-lg">
      <div class="flex items-center space-x-2">
        <span class="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1.5">Hands Tally</span>
        <div class="flex bg-slate-950 border border-slate-800 p-1 rounded-lg space-x-1">
          <button
            v-for="round in availableRounds"
            :key="round.id"
            type="button"
            @click="selectRound(availableRounds.indexOf(round) + 1)"
            :class="['px-3 py-1 text-xs font-black rounded-md font-mono transition-all', activeHandIndex === availableRounds.indexOf(round) + 1 && activeTabMode === 'hands' ? 'bg-purple-600 text-white shadow' : 'text-slate-500 hover:text-slate-300']"
          >
            {{ round.label }}
          </button>
        </div>
      </div>

      <p v-if="activeTabMode === 'hands'" class="mt-3 text-center text-xs font-black uppercase tracking-wider text-amber-400">
        <span class="block">{{ availableRounds[activeHandIndex - 1]?.openingMeldPoints }} points to go down</span>
        <span v-if="props.starterPlayerName" class="block mt-1 text-slate-500">Starter: {{ props.starterPlayerName }}</span>
      </p>

      <button
        type="button"
        @click="activeTabMode = 'totals'"
        :class="['px-4 py-1.5 text-xs font-black tracking-wider uppercase rounded-lg border transition-all shadow-inner', activeTabMode === 'totals' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 border-blue-500/20 text-white' : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200']"
      >
        Cumulative Totals Ledger
      </button>
    </div>

    <!-- 🎰 THE CORE INTERACTIVE RESPONSIVE SCORING DECK MATRIX -->
    <main class="w-full max-w-4xl">
      <div v-if="activeTabMode === 'hands'" class="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">

        <!-- SIDE A: WE COLUMN ALLOCATION ROUTER -->
        <div>
          <TeamScoringSection
            v-if="props.scoringMode === 'both_teams_full'"
            teamLabel="We"
            :teamName="props.weTeamName"
            :model-value="activeHand.teamWe"
            :read-only="props.readOnly"
            @update:model-value="updateTeamInputs('teamWe', $event)"
          />
          <TotalsOnlyColumn
            v-else
            teamLabel="We"
            :teamName="props.weTeamName"
            :model-value="activeHand.teamWe"
            :read-only="props.readOnly"
            @update:model-value="updateTeamInputs('teamWe', $event)"
          />
        </div>

        <!-- SIDE B: THEM COLUMN ALLOCATION ROUTER -->
        <div>
          <TeamScoringSection
            v-if="props.scoringMode === 'both_teams_full' || props.scoringMode === 'one_team_full_one_totals'"
            teamLabel="Them"
            :teamName="props.themTeamName"
            :model-value="activeHand.teamThey"
            :read-only="props.readOnly"
            @update:model-value="updateTeamInputs('teamThey', $event)"
          />
          <TotalsOnlyColumn
            v-else
            teamLabel="Them"
            :teamName="props.themTeamName"
            :model-value="activeHand.teamThey"
            :read-only="props.readOnly"
            @update:model-value="updateTeamInputs('teamThey', $event)"
          />
        </div>

      </div>

      <TotalsLayout
        v-else
        :we-team-name="props.weTeamName"
        :them-team-name="props.themTeamName"
        :we-scores="totalsByTeam.teamWe"
        :them-scores="totalsByTeam.teamThey"
        :leader-status-message="leaderStatusMessage"
      />
    </main>

    <footer v-if="!props.readOnly" class="mt-6 w-full max-w-4xl flex flex-wrap justify-end gap-2">
      <button type="button" class="rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-200 shadow transition-colors hover:border-slate-500 hover:bg-slate-700" @click="props.canReturnToSetup ? emit('back-to-setup') : emit('exit')">
        {{ props.canReturnToSetup ? 'Back to Setup' : 'Pause Game' }}
      </button>
      <button type="button" class="rounded-xl border border-rose-500/50 bg-rose-950/40 px-5 py-3 text-xs font-black uppercase tracking-wider text-rose-300 shadow transition-colors hover:border-rose-400 hover:bg-rose-900/60" @click="isEndGameConfirmationVisible = true">
        End Game
      </button>
    </footer>

  </div>
</template>
