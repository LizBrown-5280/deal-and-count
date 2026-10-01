<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import type { CanastaHandInputs } from '@/types/canasta'

const props = defineProps<{
  teamLabel: string
  teamName: string
  modelValue: CanastaHandInputs
  readOnly?: boolean
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: CanastaHandInputs): void
}>()

// --- COMPONENT REVERSED STATE SLOTS FOR COPILOT TO BIND ---
// Simple flat inputs for entering pre-calculated lump sums directly
const bigCountSum = ref<number | null>(null)
const cardCountSum = ref<number | null>(null)
const penaltyCountSum = ref<number | null>(null)

const syncFromModel = (inputs: CanastaHandInputs) => {
  bigCountSum.value = inputs.manualBigCount
  cardCountSum.value = inputs.manualCardCount
  penaltyCountSum.value = inputs.manualPenaltyCount
}

const emitModel = () => emit('update:modelValue', {
  ...props.modelValue,
  manualBigCount: bigCountSum.value,
  manualCardCount: cardCountSum.value,
  manualPenaltyCount: penaltyCountSum.value,
})

syncFromModel(props.modelValue)
watch(() => props.modelValue, syncFromModel, { deep: true })
watch([bigCountSum, cardCountSum, penaltyCountSum], emitModel)

const grandTotal = computed(() => (bigCountSum.value || 0) + (cardCountSum.value || 0) - (penaltyCountSum.value || 0))
</script>

<template>
  <!-- Main Obsidian Glass Card Container for the Totals Only Column -->
  <fieldset :disabled="props.readOnly" class="w-full bg-slate-900/80 border border-slate-800/80 rounded-2xl p-4 shadow-xl backdrop-blur-md space-y-5 text-left transition-all duration-200 hover:border-slate-700/50">

    <!-- Team Identification Title Crest Row -->
    <div class="flex items-center justify-between border-b border-slate-800 pb-2">
      <div class="flex items-center space-x-2">
        <span class="text-xs font-black px-2 py-0.5 rounded bg-blue-600/20 text-blue-400 border border-blue-500/30 uppercase tracking-wider">
          {{ props.teamLabel }}
        </span>
        <h4 class="text-sm font-black text-slate-200 uppercase tracking-wide truncate max-w-[180px]">
          {{ props.teamName || 'Team Registry' }}
        </h4>
      </div>
      <span class="text-[10px] font-mono font-bold text-slate-500 tracking-widest uppercase">Totals Only Lane</span>
    </div>

    <!-- 📊 THE DIRECT ENTRY MATRIX LEDGER -->
    <div class="space-y-4">

      <!-- Big Count Direct Input Field Row -->
      <div class="flex items-center justify-between group">
        <div class="space-y-0.5">
          <span class="block text-xs font-bold text-slate-300 group-hover:text-white transition-colors">Big Count Total</span>
          <span class="block text-[10px] text-slate-500 uppercase tracking-wide">Enter calculated melds & bonuses</span>
        </div>
        <div class="relative">
          <input
            v-model="bigCountSum"
            type="number"
            placeholder="0"
            class="w-24 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-right text-sm font-bold font-mono text-amber-400 focus:outline-none focus:border-amber-500 transition-colors placeholder-slate-800"
          />
        </div>
      </div>

      <!-- Card Count Direct Input Field Row -->
      <div class="flex items-center justify-between group border-t border-slate-800/40 pt-3">
        <div class="space-y-0.5">
          <span class="block text-xs font-bold text-slate-300 group-hover:text-white transition-colors">Card Count Total</span>
          <span class="block text-[10px] text-slate-500 uppercase tracking-wide">Enter lump sum point card scores</span>
        </div>
        <div class="relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-600 font-mono">+</span>
          <input
            v-model="cardCountSum"
            type="number"
            placeholder="0"
            class="w-24 bg-slate-950 border border-slate-800 rounded-xl pl-6 pr-3 py-2 text-right text-sm font-bold font-mono text-white focus:outline-none focus:border-purple-500 transition-colors placeholder-slate-800"
          />
        </div>
      </div>
      <!-- Penalty Count Direct Input Field Row -->
      <div class="flex items-center justify-between group border-t border-slate-800/40 pt-3">
        <div class="space-y-0.5">
          <span class="block text-xs font-bold text-rose-400 group-hover:text-rose-300 transition-colors">Penalty Count Total</span>
          <span class="block text-[10px] text-slate-500 uppercase tracking-wide">Enter negative deduction scores</span>
        </div>
        <div class="relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-rose-700/60 font-mono">-</span>
          <input
            v-model="penaltyCountSum"
            type="number"
            placeholder="0"
            class="w-24 bg-slate-950 border border-rose-950/40 rounded-xl pl-6 pr-3 py-2 text-right text-sm font-bold font-mono text-rose-400 focus:outline-none focus:border-rose-500 transition-colors placeholder-rose-950/40"
          />
        </div>
      </div>

    </div>

    <!-- 📊 ACCUMULATION LIVE TOTALS SCOREBOARD DISPLAY -->
    <div class="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 mt-4 shadow-inner">
      <div class="flex items-center justify-between border-slate-800/80">
        <div class="space-y-0.5">
          <span class="text-xs font-black text-blue-400 uppercase tracking-widest">Grand Total</span>
          <span class="block text-[9px] font-bold text-slate-500 uppercase tracking-wider">Live Accumulation Tally</span>
        </div>
        <div class="bg-slate-950 px-4 py-1.5 rounded-xl border border-blue-500/20 shadow">
          <!-- Copilot can cleanly bind this calculation formula in the background -->
          <span class="font-mono text-base font-black text-blue-300">{{ grandTotal }}</span>
          <span class="text-[9px] font-black text-blue-500 ml-1 uppercase">PTS</span>
        </div>
      </div>
    </div>

  </fieldset>
</template>
