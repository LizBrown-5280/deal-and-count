<script setup lang="ts">
import { ref } from 'vue'
import GameHeader from '@/components/GameHeader.vue'
import GameSettingsModal from '@/components/GameSettingsModal.vue'
import SessionsPanel from '@/components/SessionsPanel.vue'

// Local visibility states for tracking toggles
const showSettings = ref(false)
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased">
    <!-- 1. Interlocking Shared Global Header Module -->
    <GameHeader
      title="Swipe"
      subtitle="Every point counts!"
      @toggleSettings="showSettings = true"
    />

    <!-- Main Workspace Area -->
    <main class="flex-1 w-full max-w-md md:max-w-xl mx-auto px-4 py-6 flex flex-col justify-between">

      <!-- 2. Unique Game Content Card (Where your main tables / inputs go) -->
      <div class="w-full bg-slate-800/40 border border-slate-700/40 rounded-2xl p-6 shadow-xl min-h-[300px] flex items-center justify-center">
        <div class="text-center">
          <p class="text-sm font-bold text-slate-400 uppercase tracking-widest">Active Scorepad Area</p>
          <h3 class="text-xl font-black text-slate-200 mt-1">Ready for Component Extraction</h3>
        </div>
      </div>

      <!-- 3. Interlocking Shared Historical Activity Module -->
      <SessionsPanel />
    </main>

    <!-- 4. Shared Settings Modal Overlay Canvas -->
    <GameSettingsModal :isOpen="showSettings" @close="showSettings = false">
      <div class="space-y-3">
        <label class="block text-xs font-black tracking-wider text-slate-400 uppercase">Target Score Threshold</label>
        <input type="number" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white font-bold focus:outline-none focus:border-blue-500" value="500" />
      </div>
    </GameSettingsModal>
  </div>
</template>

<style scoped>
div {
  -webkit-tap-highlight-color: transparent;
}
</style>
