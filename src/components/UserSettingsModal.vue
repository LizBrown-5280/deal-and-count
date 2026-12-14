<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { GameSettings } from '@/types/settings'
import { newestReleaseNotes, releaseNotes } from '@/content/releaseNotes'
import { useReleaseNotesStore } from '@/stores/releaseNotes'

const releaseNotesStore = useReleaseNotesStore()

const settings = defineModel<GameSettings>({ required: true })

const props = defineProps<{
  isOpen: boolean
  gameName: string
}>()

defineEmits<{ (e: 'close'): void }>()

const showReleaseNotes = ref(false)
const notesButton = ref<HTMLButtonElement | null>(null)
const backButton = ref<HTMLButtonElement | null>(null)
const sortedNotes = newestReleaseNotes(releaseNotes)

watch(() => props.isOpen, isOpen => {
  if (!isOpen) showReleaseNotes.value = false
})

const openNotes = async () => {
  showReleaseNotes.value = true
  releaseNotesStore.markRead()
  await nextTick()
  backButton.value?.focus()
}

const closeNotes = async () => {
  showReleaseNotes.value = false
  await nextTick()
  notesButton.value?.focus()
}
</script>

<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
    <div v-show="!showReleaseNotes" class="w-full max-w-md bg-slate-800 border border-slate-700/60 rounded-2xl p-6 shadow-2xl animate-slide-up">

      <!-- Header Area: Explicitly states the specific game context -->
      <div class="flex justify-between items-center mb-6 pb-3 border-b border-slate-700/40">
        <div>
          <h2 class="text-app-section-heading font-black text-white tracking-wide uppercase">
            {{ gameName }} Settings
          </h2>
          <p class="text-app-caption text-slate-400 font-bold uppercase tracking-widest mt-0.5">Local preferences</p>
        </div>
        <button @click="$emit('close')" class="text-slate-400 hover:text-white text-app-control font-bold uppercase tracking-wider">Close</button>
      </div>

      <div class="space-y-6 text-slate-200">
        <div class="space-y-2">
          <label class="block text-app-label font-black tracking-wider text-slate-400 uppercase">Keep History For</label>
          <select
            v-model.number="settings.historyRetentionDays"
            autocomplete="off"
            class="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-app-control text-white font-bold focus:outline-none focus:border-blue-500 appearance-none cursor-pointer"
          >
            <option :value="30">30 Days</option>
            <option :value="60">60 Days</option>
            <option :value="90">90 Days</option>
          </select>
        </div>

        <div class="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-slate-700/30">
          <div>
            <label class="block text-app-label font-bold text-slate-200 cursor-pointer" for="tips-toggle">Show Scoring Tips</label>
            <p class="text-app-supporting text-slate-400">Display hints during score inputs</p>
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

        <div class="space-y-3">
          <span class="block text-app-label font-black tracking-wider text-slate-400 uppercase">Totals Column Placement</span>
          <div class="grid grid-cols-2 gap-3">
            <label class="flex items-center space-x-3 bg-slate-900/30 border border-slate-700/60 p-3 rounded-xl cursor-pointer select-none active:bg-slate-700/20">
              <input type="radio" value="end" v-model="settings.totalColumnPlacement" autocomplete="off" class="w-4 h-4 accent-blue-500" />
              <span class="font-bold text-app-label text-slate-200">At End</span>
            </label>
            <label class="flex items-center space-x-3 bg-slate-900/30 border border-slate-700/60 p-3 rounded-xl cursor-pointer select-none active:bg-slate-700/20">
              <input type="radio" value="rightOfPlayers" v-model="settings.totalColumnPlacement" autocomplete="off" class="w-4 h-4 accent-blue-500" />
              <span class="font-bold text-app-label text-slate-200">Right of Players</span>
            </label>
          </div>
        </div>

        <div class="flex justify-between items-center pt-4 border-t border-slate-700/40 text-app-caption font-bold text-slate-500 uppercase tracking-widest">
          <span>Software Version</span>
          <span class="font-mono text-slate-400">{{ settings.version }}</span>
        </div>

        <button ref="notesButton" type="button" :aria-description="releaseNotesStore.hasUnreadNotes ? 'Unread release notes' : undefined" class="relative text-app-control font-bold text-blue-300 underline hover:text-blue-200" @click="openNotes">
          Release Notes
          <span v-if="releaseNotesStore.hasUnreadNotes" aria-hidden="true" data-unread-release-notes class="absolute -right-3 top-0 h-2 w-2 rounded-full bg-yellow-400 ring-1 ring-slate-900"></span>
        </button>

        <button
          @click="$emit('close')"
          class="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-black text-app-control py-3.5 rounded-xl shadow-lg active:scale-98 transition-all tracking-wider mt-2 border border-blue-400/20"
        >
          DONE
        </button>
      </div>
    </div>
    <section
      v-if="showReleaseNotes"
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-notes-title"
      class="w-full max-w-lg max-h-[85dvh] overflow-y-auto rounded-2xl border border-slate-700/60 bg-slate-800 p-6 text-slate-100 shadow-2xl"
      @keydown.esc.stop="closeNotes"
      @keydown.tab.prevent="backButton?.focus()"
    >
      <div class="flex items-center justify-between gap-4 border-b border-slate-700/40 pb-4">
        <h2 id="release-notes-title" class="text-app-page-title font-black text-white">Release Notes</h2>
        <button ref="backButton" type="button" class="font-bold text-blue-300 hover:text-blue-200" @click="closeNotes">Back</button>
      </div>
      <p v-if="!sortedNotes.length" class="mt-5 text-app-body text-slate-400">No release notes are available yet.</p>
      <p v-if="releaseNotesStore.storageError" role="alert" class="mt-4 text-app-body text-rose-300">{{ releaseNotesStore.storageError }}</p>
      <article v-for="note in sortedNotes" :key="note.version" class="mt-6">
        <h3 class="text-app-section-heading font-black text-slate-400">Version {{ note.version }}<span v-if="note.draft" class="ml-2 text-app-caption text-amber-300">DRAFT</span></h3>
        <p class="mt-1 text-app-caption text-slate-400">{{ note.date || 'Release date to be announced' }}</p>
        <ul class="mt-4 space-y-4">
          <li v-for="change in note.changes" :key="change.title">
            <strong class="text-app-label text-blue-400">{{ change.title }}</strong>
            <p class="mt-1 text-app-body leading-relaxed text-slate-300">{{ change.description }}</p>
          </li>
        </ul>
      </article>
    </section>
  </div>
</template>
