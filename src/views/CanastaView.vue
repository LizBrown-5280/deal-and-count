<script setup lang="ts">
import { computed, ref, onMounted, toRaw } from 'vue'
import { storeToRefs } from 'pinia'
import { useCanastaSettingsStore } from '@/stores/canastaSettings'
import UserSettingsModal from '@/components/UserSettingsModal.vue'
import GameHeader from '@/components/GameHeader.vue'
import SessionsPanel, { type SessionPanelEntry } from '@/components/SessionsPanel.vue'
import ConfirmationModal from '@/components/ConfirmationModal.vue'
import ScorePad from '@/components/canasta/ScorePad.vue'
import SetupWizard from '@/components/canasta/SetupWizard.vue'
import { createEmptyCanastaSession, type CanastaHandId, type CanastaHandInputs, type CanastaTeamId } from '@/types/canasta'

const canastaSettingsStore = useCanastaSettingsStore()
const { settings } = storeToRefs(canastaSettingsStore)

const isSettingsOpen = ref(false)
const isDeleteConfirmationVisible = ref(false)
const page = ref<'sessions' | 'setup' | 'scorepad'>('sessions')
const canastaSetup = ref<{
  sessionType: 'myTeamOnly' | 'bothTeams' | 'totalScoresOnly'
  players: Array<{ id: number; name: string; team: 'teamWe' | 'teamThey' }>
  starterPlayerId: number
} | null>(null)
const canastaSession = ref(createEmptyCanastaSession('bothTeams'))
const activeRound = ref(1)
const activeSessionId = ref<number | null>(null)
const isReadOnly = ref(false)
const isCompleted = ref(false)

interface SavedCanastaPage {
  id: number
  createdAt: number
  updatedAt: number
  setup: NonNullable<typeof canastaSetup.value>
  handState: typeof canastaSession.value.handState
  activeRound: number
  readOnly: boolean
  completed?: boolean
}

const savedPages = ref<SavedCanastaPage[]>([])
const orderedPages = computed(() => [...savedPages.value].sort((first, second) => second.updatedAt - first.updatedAt))
const sessionPanelRows = computed<SessionPanelEntry[]>(() => orderedPages.value.map(savedPage => {
  const teamNames = ['teamWe', 'teamThey'].map(teamId => savedPage.setup.players
    .filter(player => player.team === teamId)
    .map(player => player.name)
    .join(' & '))
  const date = new Date(savedPage.createdAt)
  const dateLabel = `${date.toLocaleDateString('en-US', { year: '2-digit', month: '2-digit', day: '2-digit' })} @ ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`
  const status = savedPage.completed ? 'Completed' : savedPage.readOnly ? 'Archived' : 'In Progress'

  return {
    id: String(savedPage.id),
    date: dateLabel,
    gameMode: savedPage.setup.sessionType === 'bothTeams' ? 'BOTH TEAMS' : savedPage.setup.sessionType === 'myTeamOnly' ? 'MY TEAM' : 'TOTALS ONLY',
    status,
    summary: `${teamNames[0]} vs ${teamNames[1]} · Round ${savedPage.activeRound}`,
  }
}))

const persistPages = () => localStorage.setItem('canasta_pages', JSON.stringify(savedPages.value))

const saveActivePage = () => {
  if (!activeSessionId.value || !canastaSetup.value || isReadOnly.value) return
  const pageSnapshot: SavedCanastaPage = {
    id: activeSessionId.value,
    createdAt: canastaSession.value.createdAt,
    updatedAt: Date.now(),
    setup: canastaSetup.value,
    handState: canastaSession.value.handState,
    activeRound: activeRound.value,
    readOnly: isReadOnly.value || isCompleted.value,
    completed: isCompleted.value,
  }
  const existingIndex = savedPages.value.findIndex(savedPage => savedPage.id === pageSnapshot.id)
  if (existingIndex === -1) savedPages.value.unshift(pageSnapshot)
  else savedPages.value[existingIndex] = pageSnapshot
  canastaSession.value.updatedAt = pageSnapshot.updatedAt
  persistPages()
}

const startNewPage = () => {
  if (activeSessionId.value && canastaSetup.value && !isReadOnly.value) {
    const index = savedPages.value.findIndex(savedPage => savedPage.id === activeSessionId.value)
    if (index >= 0) savedPages.value[index] = { ...savedPages.value[index]!, readOnly: true, updatedAt: Date.now() }
    persistPages()
  }
  canastaSetup.value = null
  activeSessionId.value = null
  isReadOnly.value = false
  isCompleted.value = false
  page.value = 'setup'
}

const openSavedPage = (savedPage: SavedCanastaPage) => {
  canastaSetup.value = savedPage.setup
  canastaSession.value = createEmptyCanastaSession(savedPage.setup.sessionType, savedPage.createdAt)
  canastaSession.value.handState = structuredClone(toRaw(savedPage.handState))
  canastaSession.value.updatedAt = savedPage.updatedAt
  activeRound.value = savedPage.activeRound
  activeSessionId.value = savedPage.id
  isReadOnly.value = savedPage.readOnly
  isCompleted.value = savedPage.completed ?? false
  page.value = 'scorepad'
}

const openSavedPageById = (id: string) => {
  const savedPage = savedPages.value.find(pageSnapshot => pageSnapshot.id === Number(id))
  if (savedPage) openSavedPage(savedPage)
}

const handleSetupComplete = (payload: NonNullable<typeof canastaSetup.value>) => {
  canastaSetup.value = payload
  activeSessionId.value = Date.now()
  isReadOnly.value = false
  isCompleted.value = false
  canastaSession.value = createEmptyCanastaSession(payload.sessionType, activeSessionId.value)
  activeRound.value = 1
  page.value = 'scorepad'
  saveActivePage()
}

const updateHandState = (handState: Record<CanastaHandId, Record<CanastaTeamId, CanastaHandInputs>>) => {
  if (isReadOnly.value) return
  canastaSession.value.handState = handState
  canastaSession.value.updatedAt = Date.now()
  saveActivePage()
}

const updateActiveRound = (round: number) => {
  if (isReadOnly.value) return
  activeRound.value = round
  saveActivePage()
}

const completeActivePage = () => {
  if (!activeSessionId.value || isReadOnly.value) return
  isCompleted.value = true
  saveActivePage()
  isReadOnly.value = true
}

const handleDeleteAllPages = (choice: 'confirm' | 'cancel') => {
  if (choice !== 'confirm') return
  savedPages.value = []
  activeSessionId.value = null
  canastaSetup.value = null
  isReadOnly.value = false
  isCompleted.value = false
  persistPages()
}

onMounted(() => {
  if (typeof canastaSettingsStore.initializeSettings === 'function') {
    canastaSettingsStore.initializeSettings()
  }

  try {
    savedPages.value = JSON.parse(localStorage.getItem('canasta_pages') || '[]') as SavedCanastaPage[]
  } catch {
    savedPages.value = []
  }
})
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased">
    <ConfirmationModal
      v-model="isDeleteConfirmationVisible"
      title="Delete Canasta score pages?"
      message="All saved Canasta score pages will be permanently deleted from this device."
      confirm-label="Delete All"
      @choice="handleDeleteAllPages"
    />
    <GameHeader
      v-if="page === 'sessions'"
      title="Canasta Scoring"
      subtitle="EVERY POINT COUNTS"
      pad-id="canasta"
      @toggle-settings="isSettingsOpen = true"
    />
    <main v-if="page === 'sessions'" class="flex flex-1 flex-col justify-center py-8">
      <div class="mx-auto w-full max-w-md px-4">
        <SessionsPanel
          :history-retention-days="settings.historyRetentionDays"
          :sessions="sessionPanelRows"
          description="Start a new scoring page, resume your active page, or review past Canasta games."
          @start-new="startNewPage"
          @load-session="openSavedPageById"
          @delete-all="isDeleteConfirmationVisible = true"
        />
      </div>
    </main>
    <SetupWizard
      v-else-if="page === 'setup'"
      @complete="handleSetupComplete"
      @cancel="page = 'sessions'"
    />
    <ScorePad
      v-else-if="page === 'scorepad' && canastaSetup"
      :scoring-mode="canastaSetup.sessionType === 'bothTeams' ? 'both_teams_full' : canastaSetup.sessionType === 'myTeamOnly' ? 'one_team_full_one_totals' : 'both_teams_totals'"
      :we-team-name="canastaSetup.players.filter(player => player.team === 'teamWe').map(player => player.name).join(' & ')"
      :them-team-name="canastaSetup.players.filter(player => player.team === 'teamThey').map(player => player.name).join(' & ')"
      :starter-player-name="canastaSetup.players.find(player => player.id === canastaSetup?.starterPlayerId)?.name"
      :seating-players="canastaSetup.players"
      :hand-state="canastaSession.handState"
      :active-round="activeRound"
      :read-only="isReadOnly"
      :completed="isCompleted"
      @update:hand-state="updateHandState"
      @update:active-round="updateActiveRound"
      @complete="completeActivePage"
      @exit="page = 'sessions'"
      @finished="page = 'sessions'"
      @settings="isSettingsOpen = true"
    />

    <UserSettingsModal
      :isOpen="isSettingsOpen"
      game-name="Canasta"
      v-model="settings"
      @close="isSettingsOpen = false"
    />
  </div>
</template>
