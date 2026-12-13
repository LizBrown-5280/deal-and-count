import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { appVersion } from '@/constants/version'
import { releaseNotes } from '@/content/releaseNotes'

export const useReleaseNotesStore = defineStore('releaseNotes', () => {
  const storageKey = `dc_release_notes_read:${appVersion}`
  const isRead = ref(false)
  const storageError = ref('')
  const hasPublishedNotes = computed(() =>
    releaseNotes.some(note => note.version === appVersion && !note.draft && note.date)
  )

  try {
    isRead.value = localStorage.getItem(storageKey) === 'true'
  } catch (error) {
    console.error('Unable to load the release notes read state.', error)
    storageError.value = 'Could not load your release notes read status. The unread dot may reappear.'
  }

  const hasUnreadNotes = computed(() => hasPublishedNotes.value && !isRead.value)

  const markUnread = () => {
    if (!hasPublishedNotes.value) return
    isRead.value = false
    try {
      localStorage.removeItem(storageKey)
      storageError.value = ''
    } catch (error) {
      console.error('Unable to reset the release notes read state.', error)
      storageError.value = 'Could not reset your release notes read status. The unread dot may not remain after reloading.'
    }
  }

  const markRead = () => {
    if (!hasPublishedNotes.value) return
    try {
      localStorage.setItem(storageKey, 'true')
      isRead.value = true
      storageError.value = ''
    } catch (error) {
      console.error('Unable to save the release notes read state.', error)
      storageError.value = 'Could not save your release notes read status. The unread dot will remain until it can be saved.'
    }
  }

  return { hasUnreadNotes, storageError, markRead, markUnread }
})
