<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameSessionStore } from '@/stores/gameSession'


// Import all structural layout step panels
import SessionsPanel from '@/components/SessionsPanel.vue'
import SetupWizardPanel from '@/components/SetupWizardPanel.vue'
import GameHeader from '@/components/GameHeader.vue'
import GameSettingsModal from '@/components/GameSettingsModal.vue'
import AceScorePad from '@/components/AceScorePad.vue'
import ConfirmationModal from '@/components/ConfirmationModal.vue'
import type { ACEConfig } from '@/stores/gameSession'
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

// Settings Modal State
const isSettingsModalOpen = ref(false)
const isDeleteConfirmationVisible = ref(false)
const noticeMessage = ref<string | null>(null)
const displayedNotice = computed(() => noticeMessage.value || sessionStore.errorMessage)

// Top-level panel navigation steps coordinator state
// Steps: 'sessions' | 'setup' | 'scorepad'
const currentStep = ref<'sessions' | 'setup' | 'scorepad'>('sessions')

// Dynamically extract the game type straight from the active dashboard route path query
const mode = computed<'swipe' | 'adaptive'>(() => {
  return route.query.mode === 'adaptive' ? 'adaptive' : 'swipe'
})

/**
 * Evaluates the hot data state in local storage immediately on screen boot
 */
onMounted(() => {
  sessionStore.loadPersistedSession(mode.value)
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

/**
 * Fired when the user explicitly clicks a match row card on the Sessions panel timeline
 */
const handleResumeSession = (sessionId: string) => {
  // FIX: Call the load action directly off the sessionStore object instance wrapper
  sessionStore.loadSessionById(sessionId, mode.value)

  // Pivot the step view state panel straight back to the live active grid table matrix!
  currentStep.value = 'scorepad'
}



/**
 * Fired when the user explicitly clicks "+ START NEW SESSION" on the Sessions panel
 * This action safely triggers our archive-or-trash filter before wiping state clear
 */
const handleStartNewSession = () => {
  sessionStore.pauseCurrentSession()
  currentStep.value = 'setup'
}

const handleQuitSession = () => {
  if (!sessionStore.isCompleted) sessionStore.pauseCurrentSession()
  currentStep.value = 'sessions'
}

const handleFinishSession = () => {
  currentStep.value = 'sessions'
}

/**
 * Triggers a full disk purge of all active and archived card matches
 */
const handleDeleteAllSessions = () => {
  isDeleteConfirmationVisible.value = true
}

const handleDeleteConfirmation = (choice: 'confirm' | 'cancel') => {
  if (choice !== 'confirm') return

  sessionStore.deleteAllSessions(mode.value)
  console.log('🗑️ ACE Database: Local disk arrays purged successfully.')
}

const showNotice = (message: string) => {
  noticeMessage.value = message
}

const closeNotice = () => {
  noticeMessage.value = null
  sessionStore.clearError()
}

/**
 * Receives the clean configuration payload from the Setup Wizard Panel
 */
const handleSetupComplete = (payload: { config: ACEConfig; playerNames: string[]; structuredGroups?: SetupGroup[] }) => {
  // Fire initialization matrices straight into Pinia with grouping contexts intact!
  sessionStore.initializeSession(payload.config, payload.playerNames, payload.structuredGroups)
  currentStep.value = 'scorepad'
}



/**
 * Returns her safely to the dashboard home menu
 */
const handleExitToMainMenu = () => {
  router.push({ name: 'home' })
}
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased select-none">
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

        <!-- Unified Top Navigation Header Hook -->
    <GameHeader
      :title="mode === 'swipe' ? 'Swipe Scoring' : 'ACE Scoring'"
      subtitle="EVERY POINT COUNTS"
      :pad-id="mode === 'swipe' ? 'swipe' : 'ace-custom'"
      @toggleSettings="isSettingsModalOpen = true"
    />

     <!-- STEP 1: Main Sessions Junction Dashboard Overlay Grid -->
    <div v-if="currentStep === 'sessions'" class="flex-1 flex flex-col justify-center py-8 max-w-md mx-auto w-full px-4">
      <SessionsPanel
        :mode="mode"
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
        :mode="mode"
        @complete="handleSetupComplete"
        @cancel="currentStep = 'sessions'"
      />
    </div>

    <!-- STEP 3: Hot Live High-Contrast Point Scoring Grid Ledger -->
    <div v-if="currentStep === 'scorepad'" class="flex-1 flex flex-col w-full">
      <AceScorePad
        :read-only="sessionStore.isCompleted"
        @quit="handleQuitSession"
        @finish="handleFinishSession"
      />
    </div>

    <!-- Connected Dynamic Local Settings Modal Module -->
    <GameSettingsModal
      :isOpen="isSettingsModalOpen"
      game-name="Swipe"
      v-model="settingsStore.settings"
      @close="isSettingsModalOpen = false"
    />


  </div>
</template>

<style scoped>
/* Clear default phone touch delay styling highlights natively */
div {
  -webkit-tap-highlight-color: transparent;
}
</style>




