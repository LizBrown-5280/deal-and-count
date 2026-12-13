<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterView } from 'vue-router'
import { releaseNotes } from '@/content/releaseNotes'
import { appVersion } from '@/constants/version'

const showAnnouncement = ref(false)
const storageError = ref(false)
let announcementTimer: ReturnType<typeof setTimeout> | undefined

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
  showAnnouncement.value = true
  announcementTimer = setTimeout(() => { showAnnouncement.value = false }, 5000)
})

onBeforeUnmount(() => {
  if (announcementTimer) clearTimeout(announcementTimer)
})
</script>

<template>
  <RouterView />
  <div class="pointer-events-none fixed inset-x-4 top-4 z-40 mx-auto max-w-lg space-y-2">
    <div v-if="showAnnouncement" role="status" class="rounded-xl border border-blue-400/40 bg-slate-800 px-4 py-3 text-sm font-bold text-white shadow-xl">
      Deal &amp; Count has updates! Open a game's Settings to read the release notes.
    </div>
    <div v-if="storageError" role="alert" class="pointer-events-auto rounded-xl border border-rose-400/40 bg-slate-800 px-4 py-3 text-sm text-white shadow-xl">
      <p>Could not save your release notes notification preference. It may appear again next time.</p>
      <button type="button" class="mt-2 font-bold text-rose-300 underline" @click="storageError = false">Dismiss</button>
    </div>
  </div>
</template>
