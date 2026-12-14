<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { releaseNotes } from '@/content/releaseNotes'
import { appVersion } from '@/constants/version'
import { useReleaseNotesStore } from '@/stores/releaseNotes'

const releaseNotesStore = useReleaseNotesStore()
const route = useRoute()
const TypographyDebugPanel = defineAsyncComponent(() => import('@/components/TypographyDebugPanel.vue'))
const showAnnouncement = ref(false)
const announcementSecondsRemaining = ref(10)
const storageError = ref(false)
let announcementTimer: ReturnType<typeof setInterval> | undefined

const dismissAnnouncement = () => {
  showAnnouncement.value = false
  clearInterval(announcementTimer)
  announcementTimer = undefined
}

onMounted(() => {
  if (!releaseNotes.some(note => note.version === appVersion && !note.draft && note.date)) return

  const storageKey = `dc_release_notes_seen:${appVersion}`
  try {
    if (localStorage.getItem(storageKey)) return
    localStorage.setItem(storageKey, 'true')
  } catch (error) {
    console.error('Unable to save the release notes announcement state.', error)
    storageError.value = true
  }
  releaseNotesStore.markUnread()
  showAnnouncement.value = true
  const expiresAt = Date.now() + announcementSecondsRemaining.value * 1000
  announcementTimer = setInterval(() => {
    announcementSecondsRemaining.value = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
    if (announcementSecondsRemaining.value === 0) {
      dismissAnnouncement()
    }
  }, 1000)
})

onBeforeUnmount(() => {
  if (announcementTimer) clearInterval(announcementTimer)
})
</script>

<template>
  <RouterView />
  <TypographyDebugPanel v-if="route.query.debug === 'typography'" />
  <div class="pointer-events-none fixed inset-x-4 top-4 z-40 mx-auto max-w-lg space-y-2">
    <div v-if="showAnnouncement" role="status" class="relative rounded-xl border-2 border-l-8 border-amber-400 bg-amber-950 px-4 py-3 text-app-body font-bold text-amber-50 shadow-2xl shadow-black/60">
      <button type="button" aria-label="Dismiss release announcement" class="pointer-events-auto absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg text-2xl text-amber-200 hover:bg-amber-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" @click="dismissAnnouncement">
        <span aria-hidden="true">&times;</span>
      </button>
      <p class="mb-1 pr-12 text-app-section-heading font-black uppercase tracking-widest text-amber-300">What's new</p>
      <p class="pr-12">Deal &amp; Count has updates! Open a game's Settings to read the release notes.</p>
      <span aria-hidden="true" data-announcement-countdown class="mt-1 block text-right text-app-caption font-medium tabular-nums text-amber-200">{{ announcementSecondsRemaining }}s</span>
    </div>
    <div v-if="storageError" role="alert" class="pointer-events-auto rounded-xl border border-rose-400/40 bg-slate-800 px-4 py-3 text-sm text-white shadow-xl">
      <p>Could not save your release notes notification preference. It may appear again next time.</p>
      <button type="button" class="mt-2 font-bold text-rose-300 underline" @click="storageError = false">Dismiss</button>
    </div>
  </div>
</template>
