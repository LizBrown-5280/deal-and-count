<script setup lang="ts">
import { computed } from 'vue'

import { useGameSessionStore } from '@/stores/gameSession'
import { gameModeLabel, getSessionStatus, sessionStatusLabel, type GameMode, type SessionStatus } from '@/types/gameSession'


export interface SessionPanelEntry {
  id: string
  date: string
  gameMode: string
  status: string
  summary: string
  isResumable: boolean
}

const props = withDefaults(defineProps<{
  mode?: GameMode
  historyRetentionDays: number
  sessions?: SessionPanelEntry[]
  description?: string
  showDeleteAll?: boolean
}>(), {
  historyRetentionDays: 90,
  description: 'Start a new scoring page, resume your active page, or review past card matches.',
  showDeleteAll: true,
})

interface SessionHistoryEntry {
  id: string
  startedAt?: number
  isActive?: boolean
  isCompleted?: boolean
  status?: SessionStatus
  completedCleanly?: boolean
  completedRounds?: number
  rounds?: Array<{ scores: Record<string, number | null> }>
  finalScores?: Record<string, number>
  config?: { mode?: GameMode; winCondition?: 'lowest_wins' | 'highest_wins' }
  players?: Array<{ seatIndex: number; playerName: string }>
}

const emit = defineEmits<{
  (e: 'startNew'): void
  (e: 'loadSession', id: string): void
  (e: 'deleteAll'): void
  (e: 'error', message: string): void
}>()

const sessionStore = props.sessions ? null : props.mode ? useGameSessionStore() : null

const storedSessions = computed(() => {
  if (props.sessions) return props.sessions
  if (!props.mode || !sessionStore) return []

  try {
    void sessionStore.completedRounds
    void sessionStore.isActive
    const targetKey = `${props.mode}_game_history`
    const rawHistory = localStorage.getItem(targetKey)
    const historyList = (rawHistory ? JSON.parse(rawHistory) : []) as SessionHistoryEntry[]

    let newestPausedId: string | null = null
    historyList
      .slice()
      .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))
      .forEach((game) => {
        const isPaused = !game.isActive && !game.isCompleted && game.status !== 'not_completed'
        if (isPaused && newestPausedId === null) newestPausedId = game.id
        else if (isPaused) game.status = 'not_completed'
      })

    if (rawHistory) {
      localStorage.setItem(targetKey, JSON.stringify(historyList))
    }

    historyList.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))

    return historyList.map((game) => {
      let dateLabel = 'Recent Match'
      if (game.startedAt) {
        const gameDate = new Date(game.startedAt)
        const dateStr = gameDate.toLocaleDateString('en-US', { year: '2-digit', month: '2-digit', day: '2-digit' })
        const timeStr = gameDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
        dateLabel = `${dateStr} @ ${timeStr}`
      }

      const roundsPlayed = game.rounds?.filter((round) =>
        Object.values(round.scores).some(val => val !== null && val !== undefined)
      ).length || 0

      const scoreEntries = Object.entries(game.finalScores || {}) as [string, number][]
      let summaryText = `Played ${roundsPlayed} rounds`

      if (scoreEntries.length > 0) {
        const isLowestWins = game.config?.winCondition === 'lowest_wins'
        scoreEntries.sort((a, b) => isLowestWins ? a[1] - b[1] : b[1] - a[1])

        const leaderEntry = scoreEntries[0]
        if (leaderEntry) {
          const topSeatIndex = leaderEntry[0]
          const topScore = leaderEntry[1]
          const topPlayer = game.players?.find(player => player.seatIndex.toString() === topSeatIndex)

          if (topPlayer) {
            summaryText = `${topPlayer.playerName} ${game.completedCleanly ? 'won' : 'leading'} • ${topScore} ${Math.abs(topScore) === 1 ? 'pt' : 'pts'}`
          }
        }
      }

      return {
        id: game.id,
        date: dateLabel,
        gameMode: game.config?.mode ? gameModeLabel[game.config.mode as GameMode] : 'ACE',
        status: sessionStatusLabel[game.status === 'not_completed' ? 'not_completed' : getSessionStatus({
          isActive: game.isActive ?? false,
          isCompleted: game.isCompleted ?? false,
          completedRounds: game.completedRounds ?? roundsPlayed,
          startedAt: game.startedAt,
          status: game.status
        })],
        summary: summaryText,
        isResumable: !game.isCompleted
      }
    })
  } catch {
    emit('error', 'We could not load the saved score pages.')
    return []
  }
})

const sessionGroups = computed(() => [
  { title: 'Current Game(s)', sessions: storedSessions.value.filter(session => session.isResumable) },
  { title: 'Historic Games', sessions: storedSessions.value.filter(session => !session.isResumable) },
].filter(group => group.sessions.length > 0))


</script>

<template>
  <div class="w-full space-y-6 mt-6">
    <!-- Main Sessions Box -->
    <div class="bg-slate-800/90 border border-slate-700/60 rounded-2xl p-5 shadow-xl">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-app-section-heading font-black tracking-wider text-slate-300 uppercase">Scoring Pages</h2>
        <span class="text-app-caption font-bold text-slate-500 uppercase tracking-widest">Archived ({{ props.historyRetentionDays }} days)</span>
      </div>

      <p class="text-slate-400 text-app-body leading-relaxed mb-5">
        {{ props.description }}
      </p>

      <!-- 1. Flashy New Session Button Action -->
      <button
        @click="emit('startNew')"
        class="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white font-black text-app-control py-3.5 px-4 rounded-xl shadow-lg active:scale-98 transition-all tracking-wider mb-6 flex items-center justify-center space-x-2 border border-blue-400/20"
      >
        <span>➕</span>
        <span>START NEW SCORING PAGE</span>
      </button>

      <!-- Divider line -->
      <div class="border-t border-slate-700/40 my-4"></div>

      <div class="space-y-4">
        <section v-for="group in sessionGroups" :key="group.title" class="rounded-xl border border-slate-400/70 p-3">
          <h3 class="mb-3 text-app-section-heading font-black uppercase tracking-wider text-slate-300">{{ group.title }}</h3>
          <div class="space-y-3 max-h-[240px] overflow-y-auto pr-1">
            <div
              v-for="session in group.sessions"
              :key="session.id"
              @click="emit('loadSession', session.id)"
              class="w-full bg-slate-900/50 border border-slate-700/40 rounded-xl p-3.5 flex items-center justify-between cursor-pointer hover:border-slate-500/60 active:scale-99 transition-all group"
            >
              <div class="flex-1 min-w-0 pr-3">
                <div class="flex items-center space-x-2">
                  <span class="text-app-supporting font-black text-slate-200">{{ session.date }}</span>
                  <span class="text-app-caption bg-slate-800 px-1.5 py-0.5 rounded font-bold text-slate-400 uppercase tracking-wider">
                    {{ session.gameMode }}
                  </span>
                </div>
                <p class="text-slate-400 text-app-supporting mt-1 truncate font-medium">
                  {{ session.summary }}
                </p>
              </div>

              <div class="flex items-center space-x-2 flex-shrink-0">
                <span
                  :class="[
                    'text-app-label font-black tracking-wider uppercase',
                    session.status === 'In Progress' ? 'text-amber-400' : session.status === 'Paused' ? 'text-sky-400' : session.status === 'Completed' ? 'text-emerald-400' : session.status === 'Archived' ? 'text-slate-400' : 'text-rose-500 font-extrabold'
                  ]"
                >
                  {{ session.status }}
                </span>
                <span class="text-slate-600 group-hover:text-slate-400 text-xs transition-colors">➔</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- 3. Safe Destructive Action Row -->
    <div v-if="props.showDeleteAll" class="text-center px-4">
      <button
        @click="emit('deleteAll')"
        class="flex w-full flex-col items-center justify-center text-slate-500 hover:text-rose-400 transition-colors group active:scale-95"
      >
        <span class="text-app-control font-black tracking-wider uppercase group-hover:text-rose-400">DELETE ALL STORED PAGES</span>
        <span class="text-app-caption text-slate-600 font-bold mt-0.5 uppercase tracking-widest">
          {{ storedSessions.length }} pages currently on local disk
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
/* Custom slim track styles for mobile scrolling zones */
::-webkit-scrollbar {
  width: 4px;
}
::-webkit-scrollbar-thumb {
  background: #334155;
  border-radius: 2px;
}
div {
  -webkit-tap-highlight-color: transparent;
}
</style>
