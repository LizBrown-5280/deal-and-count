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
import { createEmptyCanastaSession, type CanastaHandId, type CanastaHandInputs, type CanastaSetup, type CanastaTeamId } from '@/types/canasta'

const canastaSettingsStore = useCanastaSettingsStore()
const { settings } = storeToRefs(canastaSettingsStore)

const isSettingsOpen = ref(false)
const isDeleteConfirmationVisible = ref(false)
const page = ref<'sessions' | 'setup' | 'scorepad'>('sessions')
const canastaSetup = ref<CanastaSetup | null>(null)
const editingSetup = ref(false)
const hasAdvanced = ref(false)
const isBackToSetupConfirmationVisible = ref(false)
const errorMessage = ref('')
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
  hasAdvanced?: boolean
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
    isResumable: !savedPage.readOnly && !savedPage.completed,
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
    hasAdvanced: hasAdvanced.value,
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
  editingSetup.value = false
  hasAdvanced.value = false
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
  hasAdvanced.value = savedPage.hasAdvanced ?? true
  editingSetup.value = false
  page.value = 'scorepad'
}

const openSavedPageById = (id: string) => {
  const savedPage = savedPages.value.find(pageSnapshot => pageSnapshot.id === Number(id))
  if (savedPage) openSavedPage(savedPage)
}

const handleSetupComplete = (payload: NonNullable<typeof canastaSetup.value>) => {
  const previous = {
    setup: canastaSetup.value,
    session: canastaSession.value,
    sessionId: activeSessionId.value,
    activeRound: activeRound.value,
    isReadOnly: isReadOnly.value,
    isCompleted: isCompleted.value,
    hasAdvanced: hasAdvanced.value,
    pages: JSON.parse(JSON.stringify(savedPages.value)) as SavedCanastaPage[]
  }
  try {
    canastaSetup.value = payload
    const createdAt = editingSetup.value ? canastaSession.value.createdAt : Date.now()
    if (!editingSetup.value) activeSessionId.value = createdAt
    isReadOnly.value = false
    isCompleted.value = false
    hasAdvanced.value = false
    canastaSession.value = createEmptyCanastaSession(payload.sessionType, createdAt)
    activeRound.value = 1
    saveActivePage()
    editingSetup.value = false
    page.value = 'scorepad'
  } catch (error) {
    canastaSetup.value = previous.setup
    canastaSession.value = previous.session
    activeSessionId.value = previous.sessionId
    activeRound.value = previous.activeRound
    isReadOnly.value = previous.isReadOnly
    isCompleted.value = previous.isCompleted
    hasAdvanced.value = previous.hasAdvanced
    savedPages.value = previous.pages
    if (!(error instanceof DOMException) && !(error instanceof SyntaxError)) throw error
    errorMessage.value = 'We could not save the score page. Please try again.'
  }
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
  if (round > 1) hasAdvanced.value = true
  try {
    saveActivePage()
  } catch (error) {
    if (!(error instanceof DOMException) && !(error instanceof SyntaxError)) throw error
    errorMessage.value = 'We could not save round progress. Avoid refreshing until storage is available.'
  }
}

const returnToSetup = () => {
  if (!canastaSetup.value || isReadOnly.value || hasAdvanced.value) return
  const previousSession = canastaSession.value
  const previousPages = JSON.parse(JSON.stringify(savedPages.value)) as SavedCanastaPage[]
  try {
    canastaSession.value = createEmptyCanastaSession(canastaSetup.value.sessionType, previousSession.createdAt)
    saveActivePage()
    editingSetup.value = true
    page.value = 'setup'
  } catch (error) {
    if (!(error instanceof DOMException) && !(error instanceof SyntaxError)) throw error
    canastaSession.value = previousSession
    savedPages.value = previousPages
    errorMessage.value = 'We could not save the score page. Please try again before returning to setup.'
  }
}

const requestBackToSetup = () => {
  if (!canastaSetup.value || hasAdvanced.value || isReadOnly.value) return
  const empty = createEmptyCanastaSession(canastaSetup.value.sessionType)
  if (JSON.stringify(canastaSession.value.handState) !== JSON.stringify(empty.handState)) {
    isBackToSetupConfirmationVisible.value = true
  } else {
    returnToSetup()
  }
}

const cancelSetup = () => {
  if (editingSetup.value) {
    editingSetup.value = false
    page.value = 'scorepad'
  } else {
    page.value = 'sessions'
  }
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
      :model-value="Boolean(errorMessage)"
      title="Something went wrong"
      :message="errorMessage"
      notice
      confirm-label="OK"
      @choice="errorMessage = ''"
    />
    <ConfirmationModal
      v-model="isBackToSetupConfirmationVisible"
      title="Return to setup?"
      message="Scores entered for this round will be cleared."
      confirm-label="Back to Setup"
      @choice="choice => { if (choice === 'confirm') returnToSetup() }"
    />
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
      :initial-setup="editingSetup ? canastaSetup : null"
      @complete="handleSetupComplete"
      @cancel="cancelSetup"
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
      :can-return-to-setup="!hasAdvanced"
      @update:hand-state="updateHandState"
      @update:active-round="updateActiveRound"
      @complete="completeActivePage"
      @back-to-setup="requestBackToSetup"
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
