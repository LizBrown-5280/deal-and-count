<script setup lang="ts">
import { useFavoriteScorePadsStore } from '@/stores/favoriteScorePads'
import type { FavoriteScorePadId } from '@/stores/favoriteScorePads'
import { useReleaseNotesStore } from '@/stores/releaseNotes'

defineProps<{
  title: string
  subtitle: string
  padId: FavoriteScorePadId
}>()

defineEmits<{
  (e: 'toggleSettings'): void
}>()

const favoriteStore = useFavoriteScorePadsStore()
const releaseNotesStore = useReleaseNotesStore()
</script>

<template>
  <header class="w-full bg-slate-800/60 border-b border-slate-700/50 px-4 py-4 backdrop-blur-md sticky top-0 z-30">
    <div class="max-w-4xl mx-auto flex items-center justify-between">
      <router-link to="/" class="text-slate-400 hover:text-slate-200 text-app-supporting font-bold flex items-center space-x-1 select-none">
        <span>🏠 Pads</span>
      </router-link>

      <div class="text-center flex-1 mx-4">
        <div class="flex items-center justify-center gap-2">
          <h1 class="text-app-page-title font-black tracking-wide text-purple-400 uppercase">{{ title }}</h1>
          <button
            type="button"
            class="w-8 h-8 flex items-center justify-center text-2xl leading-none text-rose-300 hover:text-rose-200 active:scale-95 transition-all"
            :aria-label="favoriteStore.isFavorite(padId) ? `Remove ${title} from favorite score pads` : `Add ${title} to favorite score pads`"
            :aria-pressed="favoriteStore.isFavorite(padId)"
            :title="favoriteStore.isFavorite(padId) ? 'Remove from favorite score pads' : 'Add to favorite score pads'"
            @click="favoriteStore.toggleFavorite(padId)"
          >
            <span aria-hidden="true">{{ favoriteStore.isFavorite(padId) ? '♥' : '♡' }}</span>
          </button>
        </div>
        <p class="text-app-caption font-black tracking-widest text-blue-400 uppercase mt-0.5">{{ subtitle }}</p>
      </div>

      <button
        @click="$emit('toggleSettings')"
        class="w-9 h-9 rounded-xl bg-slate-700/40 border border-slate-600/40 flex items-center justify-center text-slate-300 hover:text-white active:scale-95 transition-all"
        aria-label="Game Settings"
        :aria-description="releaseNotesStore.hasUnreadNotes ? 'Unread release notes' : undefined"
      >
        <span aria-hidden="true" class="relative inline-flex">
          ⚙️
          <span v-if="releaseNotesStore.hasUnreadNotes" data-unread-release-notes class="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-yellow-400 ring-1 ring-slate-900"></span>
        </span>
      </button>
    </div>
  </header>
</template>
