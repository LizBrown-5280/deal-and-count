<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameSessionStore } from '@/stores/gameSession'


import SessionsPanel from '@/components/SessionsPanel.vue'
import SetupWizardPanel from '@/components/ace/SetupWizard.vue'
import GameHeader from '@/components/GameHeader.vue'
import UserSettingsModal from '@/components/UserSettingsModal.vue'
import AceScorePad from '@/components/ace/ScorePad.vue'
import ConfirmationModal from '@/components/ConfirmationModal.vue'
import type { ACEConfig, SetupValues } from '@/stores/gameSession'
import { useSwipeSettingsStore } from '@/stores/swipeSettings'

const settingsStore = useSwipeSettingsStore()
const route = useRoute()
const router = useRouter()
const sessionStore = useGameSessionStore()

interface SetupGroup {
  id: string
  name: string
  players: string[]
}

const isSettingsModalOpen = ref(false)
const isDeleteConfirmationVisible = ref(false)
const isBackToSetupConfirmationVisible = ref(false)
const setupToEdit = ref<SetupValues | null>(null)
const noticeMessage = ref<string | null>(null)
const displayedNotice = computed(() => noticeMessage.value || sessionStore.errorMessage)

const currentStep = ref<'sessions' | 'setup' | 'scorepad'>('sessions')

const pad = computed<'swipe' | 'adaptive'>(() => {
  const selectedPad = route.query.pad || route.query.mode
  return selectedPad === 'adaptive' ? 'adaptive' : 'swipe'
})

onMounted(() => {
  sessionStore.loadPersistedSession(pad.value, { pauseOnRestore: true })
  currentStep.value = 'sessions'
  window.addEventListener('pagehide', handlePageHide)
})

const handlePageHide = () => {
  if (currentStep.value === 'scorepad') {
    sessionStore.pauseCurrentSession()
  }
}

onBeforeUnmount(() => {
  window.removeEventListener('pagehide', handlePageHide)
  handlePageHide()
})

const handleResumeSession = (sessionId: string) => {
  sessionStore.loadSessionById(sessionId, pad.value)

  currentStep.value = 'scorepad'
}



const handleStartNewSession = () => {
  sessionStore.pauseCurrentSession()
  setupToEdit.value = null
  currentStep.value = 'setup'
}

const handleQuitSession = () => {
  if (!sessionStore.isCompleted) {
    if (sessionStore.completedRounds === 0) sessionStore.discardCurrentSession()
    else sessionStore.pauseCurrentSession()
  }
  currentStep.value = 'sessions'
}

const handleFinishSession = () => {
  currentStep.value = 'sessions'
}

const handleDeleteAllSessions = () => {
  isDeleteConfirmationVisible.value = true
}

const handleDeleteConfirmation = (choice: 'confirm' | 'cancel') => {
  if (choice !== 'confirm') return

  sessionStore.deleteAllSessions(pad.value)
  console.log('🗑️ ACE Database: Local disk arrays purged successfully.')
}

const showNotice = (message: string) => {
  noticeMessage.value = message
}

const closeNotice = () => {
  noticeMessage.value = null
  sessionStore.clearError()
}

const handleSetupComplete = (payload: { config: ACEConfig; playerNames: string[]; structuredGroups?: SetupGroup[]; assignedTeamIds?: Array<number | null> }) => {
  try {
    sessionStore.initializeSession(payload.config, payload.playerNames, payload.structuredGroups, setupToEdit.value !== null, payload.assignedTeamIds)
    setupToEdit.value = null
    currentStep.value = 'scorepad'
  } catch (error) {
    if (!(error instanceof DOMException) && !(error instanceof SyntaxError)) throw error
    showNotice('We could not save the score page. Please try again.')
  }
}

const returnToSetup = () => {
  try {
    const setup = sessionStore.getSetupValues()
    sessionStore.clearScoresForSetup()
    setupToEdit.value = setup
    currentStep.value = 'setup'
    if (sessionStore.config.reportingMode === 'shared_team_input' &&
        sessionStore.players.some(player => player.teamMembers === undefined || player.teamMembersIncomplete)) {
      showNotice('This older score page did not save team member names. Please enter them again in setup.')
    }
  } catch (error) {
    if (!(error instanceof DOMException) && !(error instanceof SyntaxError)) throw error
    showNotice('We could not save the score page. Please try again before returning to setup.')
  }
}

const requestBackToSetup = () => {
  if (sessionStore.hasScoresEntered) isBackToSetupConfirmationVisible.value = true
  else returnToSetup()
}

const handleSetupCancel = () => {
  if (setupToEdit.value) {
    setupToEdit.value = null
    currentStep.value = 'scorepad'
  } else {
    currentStep.value = 'sessions'
  }
}


const handleExitToMainMenu = () => {
  router.push({ name: 'home' })
}
</script>

<template>
  <div :class="{ 'ace-score-viewport': currentStep === 'scorepad' }" class="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased select-none">
    <ConfirmationModal
      :model-value="Boolean(displayedNotice)"
      title="Something went wrong"
      :message="displayedNotice || ''"
      notice
      confirm-label="OK"
      @choice="closeNotice"
    />
    <ConfirmationModal
      v-model="isDeleteConfirmationVisible"
      title="Delete stored sessions?"
      message="All stored sessions for this score pad will be permanently deleted."
      confirm-label="Delete All"
      @choice="handleDeleteConfirmation"
    />
    <ConfirmationModal
      v-model="isBackToSetupConfirmationVisible"
      title="Return to setup?"
      message="Scores entered for this round will be cleared."
      confirm-label="Back to Setup"
      @choice="choice => { if (choice === 'confirm') returnToSetup() }"
    />

        <!-- Unified Top Navigation Header Hook -->
    <GameHeader
      :title="pad === 'swipe' ? 'Swipe Scoring' : 'ACE Scoring'"
      subtitle="EVERY POINT COUNTS"
      :pad-id="pad === 'swipe' ? 'swipe' : 'ace-custom'"
      @toggleSettings="isSettingsModalOpen = true"
    />

     <!-- STEP 1: Main Sessions Junction Dashboard Overlay Grid -->
    <div v-if="currentStep === 'sessions'" class="flex-1 flex flex-col justify-center py-8 max-w-md mx-auto w-full px-4">
      <SessionsPanel
        :mode="pad"
        :history-retention-days="settingsStore.settings.historyRetentionDays"
        @loadSession="handleResumeSession"
        @startNew="handleStartNewSession"
        @deleteAll="handleDeleteAllSessions"
        @error="showNotice"
        @back="handleExitToMainMenu"
      />
    </div>


    <!-- STEP 2: Embedded Setup Parameters Form Wizard Box -->
    <div v-else-if="currentStep === 'setup'" class="flex-1 flex flex-col justify-center py-6 px-4">
      <SetupWizardPanel
        :mode="pad"
        :initial-setup="setupToEdit"
        @complete="handleSetupComplete"
        @cancel="handleSetupCancel"
      />
    </div>

    <!-- STEP 3: Hot Live High-Contrast Point Scoring Grid Ledger -->
    <div v-if="currentStep === 'scorepad'" class="min-h-0 flex-1 flex flex-col w-full">
      <AceScorePad
        :read-only="sessionStore.isCompleted"
        @quit="handleQuitSession"
        @back-to-setup="requestBackToSetup"
        @finish="handleFinishSession"
      />
    </div>

    <!-- Connected Dynamic Local Settings Modal Module -->
    <UserSettingsModal
      :isOpen="isSettingsModalOpen"
      game-name="Swipe"
      v-model="settingsStore.settings"
      @close="isSettingsModalOpen = false"
    />


  </div>
</template>

<style scoped>
.ace-score-viewport {
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  overflow: auto;
}

.ace-score-viewport > header {
  flex-shrink: 0;
  --text-app-page-title: 1.25rem;
  --text-app-caption: 0.625rem;
}

@media (min-width: 768px) and (pointer: coarse) and (hover: none) {
  .ace-score-viewport > header {
    --text-app-page-title: 1.375rem;
    --text-app-caption: 0.75rem;
    --text-2xl: 1.625rem;
    font-size: 1.125rem;
  }
}

/* Clear default phone touch delay styling highlights natively */
div {
  -webkit-tap-highlight-color: transparent;
}
</style>




