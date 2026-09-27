<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useCanastaSettingsStore } from '@/stores/canastaSettings'
import GameHeader from '@/components/GameHeader.vue'
import SessionsPanel from '@/components/SessionsPanel.vue'
import GameSettingsModal from '@/components/GameSettingsModal.vue'

// Initialize the isolated Canasta Pinia store instance
const canastaSettingsStore = useCanastaSettingsStore()
const { settings } = storeToRefs(canastaSettingsStore)

// Local visibility flag for managing overlay state
const isSettingsOpen = ref(false)

// Pull any previously cached settings from local disk on startup
onMounted(() => {
  if (typeof canastaSettingsStore.initializeSettings === 'function') {
    canastaSettingsStore.initializeSettings()
  }
})
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased">
    <!-- Listens for the emit event from the gear button to toggle the flag -->
    <GameHeader
      title="Canasta"
      subtitle="MASTER THE MELDS"
      @toggleSettings="isSettingsOpen = true"
    />

    <main class="flex-1 w-full max-w-md md:max-w-xl mx-auto px-4 py-6 flex flex-col justify-between">
      <div class="w-full bg-slate-800/40 border border-slate-700/40 rounded-2xl p-6 shadow-xl min-h-[300px] flex items-center justify-center">
        <h3 class="text-sm font-bold text-slate-400 uppercase tracking-widest">Active Canasta Scorepad Area</h3>
      </div>
      <SessionsPanel />
    </main>

    <!-- Two-way v-model synchronizes your store settings directly into the modal forms -->
    <GameSettingsModal
      :isOpen="isSettingsOpen"
      game-name="Canasta"
      v-model="settings"
      @close="isSettingsOpen = false"
    />
  </div>
</template>
