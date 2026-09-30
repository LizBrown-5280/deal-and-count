<script setup lang="ts">
interface WinnerEntry {
  displayName: string
  totalScore: number
}

defineProps<{
  winner: WinnerEntry
  secondPlace?: WinnerEntry
}>()

const emit = defineEmits<{
  (e: 'finish'): void
}>()
</script>

<template>
  <section class="flex-1 flex flex-col items-center justify-center px-5 py-10 text-center">
    <div class="w-full max-w-md bg-slate-800/90 border border-amber-400/30 rounded-2xl p-6 shadow-2xl">
      <p class="text-xs font-black tracking-[0.25em] text-amber-400 uppercase">Game Results</p>
      <h2 class="mt-3 text-3xl font-black text-white">Final Standings</h2>

      <div class="mt-8 space-y-3 text-left">
        <div class="rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-4">
          <p class="text-[10px] font-black tracking-widest text-amber-300 uppercase">Winner</p>
          <div class="mt-1 flex items-center justify-between gap-3">
            <span class="truncate text-lg font-black text-white">{{ winner.displayName }}</span>
            <span class="flex-shrink-0 text-lg font-black text-amber-300">{{ winner.totalScore }} pts</span>
          </div>
        </div>

        <div v-if="secondPlace" class="rounded-xl border border-slate-600 bg-slate-900/60 px-4 py-4">
          <p class="text-[10px] font-black tracking-widest text-slate-400 uppercase">Second place</p>
          <div class="mt-1 flex items-center justify-between gap-3">
            <span class="truncate text-lg font-black text-white">{{ secondPlace.displayName }}</span>
            <span class="flex-shrink-0 text-lg font-black text-slate-300">{{ secondPlace.totalScore }} pts</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="mt-8 w-full rounded-xl bg-teal-500 px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg transition-all hover:bg-teal-400 active:scale-95"
        @click="emit('finish')"
      >
        Return to Sessions
      </button>
    </div>
  </section>
</template>
