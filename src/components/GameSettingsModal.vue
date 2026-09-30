<script setup lang="ts">
import type { GameSettings } from '@/types/settings'

// Accept the active state values as a two-way v-model binding
const settings = defineModel<GameSettings>({ required: true })

// Add a required prop to receive the active game name string
defineProps<{
  isOpen: boolean
  gameName: string
}>()

defineEmits<{ (e: 'close'): void }>()
</script>

<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
    <div class="w-full max-w-md bg-slate-800 border border-slate-700/60 rounded-2xl p-6 shadow-2xl animate-slide-up">

      <!-- Header Area: Explicitly states the specific game context -->
      <div class="flex justify-between items-center mb-6 pb-3 border-b border-slate-700/40">
        <div>
          <h2 class="text-lg font-black text-white tracking-wide uppercase">
            {{ gameName }} Settings
          </h2>
          <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Local preferences</p>
        </div>
        <button @click="$emit('close')" class="text-slate-400 hover:text-white text-xs font-bold uppercase tracking-wider">Close</button>
      </div>

      <div class="space-y-6 text-sm text-slate-200">
        <!-- 1. History Retention Dropdown Option -->
        <div class="space-y-2">
          <label class="block text-xs font-black tracking-wider text-slate-400 uppercase">Keep History For</label>
          <select
            v-model.number="settings.historyRetentionDays"
            autocomplete="off"
            class="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-bold focus:outline-none focus:border-blue-500 appearance-none cursor-pointer"
          >
            <option :value="30">30 Days</option>
            <option :value="60">60 Days</option>
            <option :value="90">90 Days</option>
          </select>
        </div>

        <!-- 2. Scoring Tips Checkbox Option -->
        <div class="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-slate-700/30">
          <div>
            <label class="block font-bold text-slate-200 cursor-pointer" for="tips-toggle">Show Scoring Tips</label>
            <p class="text-[11px] text-slate-400">Display hints during score inputs</p>
          </div>
          <input
            id="tips-toggle"
            type="checkbox"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            spellcheck="false"
            v-model="settings.showScoringTips"
            class="w-5 h-5 accent-blue-500 rounded border-slate-700 bg-slate-900 cursor-pointer"
          />
        </div>

        <!-- 3. Total Column Radio Group Option -->
        <div class="space-y-3">
          <span class="block text-xs font-black tracking-wider text-slate-400 uppercase">Total Column Placement</span>
          <div class="grid grid-cols-2 gap-3">
            <label class="flex items-center space-x-3 bg-slate-900/30 border border-slate-700/60 p-3 rounded-xl cursor-pointer select-none active:bg-slate-700/20">
              <input type="radio" value="end" v-model="settings.totalColumnPlacement" autocomplete="off" class="w-4 h-4 accent-blue-500" />
              <span class="font-bold text-xs text-slate-200">At End</span>
            </label>
            <label class="flex items-center space-x-3 bg-slate-900/30 border border-slate-700/60 p-3 rounded-xl cursor-pointer select-none active:bg-slate-700/20">
              <input type="radio" value="rightOfPlayers" v-model="settings.totalColumnPlacement" autocomplete="off" class="w-4 h-4 accent-blue-500" />
              <span class="font-bold text-xs text-slate-200">Right of Players</span>
            </label>
          </div>
        </div>

        <!-- 4. Version Metrics Block -->
        <div class="flex justify-between items-center pt-4 border-t border-slate-700/40 text-xs font-bold text-slate-500 uppercase tracking-widest">
          <span>Software Version</span>
          <span class="font-mono text-slate-400">{{ settings.version }}</span>
        </div>

        <!-- Master Action Commit Button -->
        <button
          @click="$emit('close')"
          class="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-black text-sm py-3.5 rounded-xl shadow-lg active:scale-98 transition-all tracking-wider mt-2 border border-blue-400/20"
        >
          DONE
        </button>
      </div>
    </div>
  </div>
</template>
