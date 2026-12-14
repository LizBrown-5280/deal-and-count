<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { PlayerSeat } from '@/stores/gameSession'

const props = defineProps<{
  modelValue: boolean
  players: PlayerSeat[]
  firstStarterSeatIndex: number | null
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'save', seatIndex: number): void
  (event: 'closed'): void
}>()

const selectedSeatIndex = ref<number | null>(null)
const selectElement = ref<HTMLSelectElement | null>(null)
const dialogElement = ref<HTMLElement | null>(null)
const errorMessage = ref('')

watch(() => props.modelValue, async isOpen => {
  if (!isOpen) return
  selectedSeatIndex.value = props.firstStarterSeatIndex
  errorMessage.value = ''
  await nextTick()
  selectElement.value?.focus()
})

const close = () => {
  emit('update:modelValue', false)
  emit('closed')
}

const save = () => {
  if (selectedSeatIndex.value === null || !props.players.some(player => player.seatIndex === selectedSeatIndex.value)) {
    errorMessage.value = 'Choose a starting player.'
    return
  }
  emit('save', selectedSeatIndex.value)
  close()
}

const handleTab = (event: KeyboardEvent) => {
  const controls = dialogElement.value?.querySelectorAll<HTMLElement>('button, select')
  if (!controls?.length) return
  const first = controls[0]
  const last = controls[controls.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-sm"
      role="presentation"
      @click.self="close"
    >
      <section
        ref="dialogElement"
        class="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-800 p-6 text-slate-100 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="starting-player-title"
        @keydown.esc.stop="close"
        @keydown.tab="handleTab"
      >
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-app-caption font-black uppercase tracking-widest text-teal-400">Score page update</p>
            <h2 id="starting-player-title" class="mt-1 text-app-section-heading font-black text-white">Starting Player</h2>
          </div>
          <button type="button" class="text-slate-400 hover:text-white" aria-label="Close starting player dialog" @click="close">✕</button>
        </div>
        <p class="mt-3 text-app-supporting leading-relaxed text-slate-400">Choose who started round 1. The starting player rotates each round.</p>
        <label class="mt-5 block space-y-1.5">
          <span class="text-app-label font-black uppercase tracking-wider text-slate-400">Round 1 starting player</span>
          <select ref="selectElement" v-model="selectedSeatIndex" autocomplete="off" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-app-control font-bold text-white outline-none focus:border-teal-500">
            <option :value="null">Choose a player</option>
            <option v-for="player in players" :key="player.seatIndex" :value="player.seatIndex">{{ player.playerName }}</option>
          </select>
        </label>
        <p v-if="errorMessage" class="mt-3 text-app-supporting font-bold text-rose-400" role="alert">{{ errorMessage }}</p>
        <div class="mt-6 flex justify-end gap-3">
          <button type="button" class="rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-app-control font-black uppercase tracking-wider text-slate-200 hover:bg-slate-700" @click="close">Cancel</button>
          <button type="button" class="rounded-xl bg-teal-500 px-4 py-3 text-app-control font-black uppercase tracking-wider text-white hover:bg-teal-400" @click="save">Save</button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
