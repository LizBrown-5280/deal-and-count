<script setup lang="ts">
import { nextLeaderboardMessage } from '@/content/leaderboardMessages'

const { thankYou, farewell } = nextLeaderboardMessage()

interface LeaderboardEntry {
  displayName: string
  totalScore: number
  members?: string[]
}

withDefaults(defineProps<{
  entries: LeaderboardEntry[]
  teamMode?: boolean
}>(), { teamMode: false })

const emit = defineEmits<{
  (event: 'finish'): void
}>()
</script>

<template>
  <section class="flex-1 flex flex-col items-center justify-center px-5 py-10 text-center select-none animate-fade-in overflow-hidden">
    <div class="w-full max-w-md bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl relative overflow-hidden backdrop-blur-md h-[480px] flex flex-col justify-between">
      <div class="absolute top-0 inset-x-0 h-12 bg-gradient-to-b from-slate-900 via-slate-900/40 to-transparent z-20 pointer-events-none" />
      <div class="absolute bottom-24 inset-x-0 h-12 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent z-20 pointer-events-none" />

      <div class="relative z-30 border-b border-slate-800/60 pb-3">
        <p class="text-app-caption font-black tracking-[0.35em] text-amber-400/80 uppercase">Deal &amp; Count Productions</p>
        <h2 class="mt-1 text-app-page-title font-black text-white tracking-wide">Cast &amp; Standing Tallies</h2>
      </div>

      <div class="flex-1 relative overflow-hidden my-2 max-h-[300px]">
        <div class="absolute inset-x-0 space-y-8 animate-marquee-roll py-4">
          <div class="text-center space-y-1">
            <p class="text-app-caption font-bold text-slate-500 uppercase tracking-widest">Special Thanks To Our Players</p>
            <div class="h-[1px] w-12 bg-slate-800 mx-auto mt-2" />
          </div>

          <div
            v-for="(entry, index) in entries"
            :key="`${entry.displayName}-${index}`"
            class="text-center space-y-1 group"
          >
            <p v-if="!teamMode" class="text-app-caption font-black tracking-widest text-amber-400/60 uppercase flex items-center justify-center space-x-1">
              <span v-if="index === entries.length - 1">✍️</span>
              <span>{{ index === entries.length - 1 ? 'Scorekeeper' : `Seat ${index + 1}` }}</span>
            </p>
            <h3 class="text-app-page-title font-black text-white tracking-wide group-hover:text-amber-200 transition-colors duration-200 uppercase">
              {{ entry.displayName }}
            </h3>
            <p v-if="teamMode && entry.members?.length" class="text-app-body font-bold text-slate-300">{{ entry.members.join(' · ') }}</p>
            <p v-else-if="teamMode" class="text-app-supporting text-slate-500">Team members not recorded for this game.</p>
            <p class="font-mono text-app-body font-bold text-slate-400 tracking-wider">
              Logged a grand tally of <span class="text-amber-300 font-black">{{ entry.totalScore }}</span> points
            </p>
          </div>

          <div class="text-center pt-4 pb-12 space-y-2">
            <p class="text-app-body font-black italic text-slate-400">&ldquo;{{ thankYou }}&rdquo;</p>
            <p class="text-app-caption font-bold text-slate-600 uppercase tracking-widest">{{ farewell }}</p>
          </div>
        </div>
      </div>

      <div class="relative z-30 pt-3 border-t border-slate-800/60 bg-slate-900/40">
        <button
          type="button"
          class="w-full rounded-xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 hover:border-slate-700 text-app-control font-black uppercase tracking-widest text-slate-400 shadow-xl transition-all duration-200 active:scale-97 cursor-pointer hover:text-white py-4"
          @click="emit('finish')"
        >
          CLOSE TALLY BOOK ➔
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.animate-fade-in {
  opacity: 0;
  animation: fadeIn 0.4s ease-out forwards;
}

.animate-marquee-roll {
  animation: marqueeRoll 22s linear infinite;
}

@keyframes fadeIn {
  to { opacity: 1; }
}

@keyframes marqueeRoll {
  0% { transform: translateY(280px); }
  100% { transform: translateY(-100%); }
}

.animate-marquee-roll:hover {
  animation-play-state: paused;
}
</style>
