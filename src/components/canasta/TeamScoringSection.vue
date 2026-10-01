<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { CanastaHandInputs } from '@/types/canasta'
import { scoreCanastaHand } from '@/services/canasta/scoring'
import CanastaTooltipModal from './CanastaTooltipModal.vue'
import type { CanastaTooltipKey } from '@/content/canastaTooltips'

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
const wentOutFirst = ref(false)
const allRequirementsMet = ref(false)

// Canasta Counts Tally Slots
const count7s = ref<number | null>(null)
const count5s = ref<number | null>(null)
const countWilds = ref<number | null>(null)
const countCleans = ref<number | null>(null)
const countDirties = ref<number | null>(null)

const red3sCount = ref<number | null>(null)
const fastClean10Books = ref<number | null>(null)
const fastClean5Books = ref<number | null>(null)
const fastCleanABooks = ref<number | null>(null)
const cardCount = ref<number | null>(null)
const penaltyCount = ref<number | null>(null)
const activeTooltip = ref<CanastaTooltipKey | null>(null)

const tooltipTitles: Record<CanastaTooltipKey, string> = {
  bigCount: 'Big Count',
  wentOutFirst: 'Went Out First',
  allRequirementsMet: 'All Requirements Met',
  canastaCounts: 'Canasta Counts',
  redThrees: 'Red 3s',
  cardCount: 'Card Count',
  fastCount: 'Fast Count',
  remainingCount: 'Remaining Cards',
  penaltyCount: 'Penalty Count',
  cardsNotPlayed: 'Cards Not Played',
}

const syncFromModel = (inputs: CanastaHandInputs) => {
  wentOutFirst.value = inputs.wentOut
  allRequirementsMet.value = inputs.allRequirements
  count7s.value = inputs.requirement7s
  count5s.value = inputs.requirement5s
  countWilds.value = inputs.requirementWilds
  countCleans.value = inputs.requirementCleans
  countDirties.value = inputs.requirementDirtys
  red3sCount.value = inputs.red3s
  fastClean10Books.value = inputs.fastClean10Books
  fastClean5Books.value = inputs.fastClean5Books
  fastCleanABooks.value = inputs.fastCleanABooks
  cardCount.value = inputs.cardCount
  penaltyCount.value = inputs.penaltyCount
}

const emitModel = () => emit('update:modelValue', {
  ...props.modelValue,
  wentOut: wentOutFirst.value,
  allRequirements: allRequirementsMet.value,
  requirement7s: count7s.value || 0,
  requirement5s: count5s.value || 0,
  requirementWilds: countWilds.value || 0,
  requirementCleans: countCleans.value || 0,
  requirementDirtys: countDirties.value || 0,
  red3s: red3sCount.value || 0,
  fastClean10Books: fastClean10Books.value || 0,
  fastClean5Books: fastClean5Books.value || 0,
  fastCleanABooks: fastCleanABooks.value || 0,
  cardCount: cardCount.value || 0,
  penaltyCount: penaltyCount.value || 0,
})

syncFromModel(props.modelValue)
watch(() => props.modelValue, syncFromModel, { deep: true })
watch([wentOutFirst, allRequirementsMet, count7s, count5s, countWilds, countCleans, countDirties, red3sCount, fastClean10Books, fastClean5Books, fastCleanABooks, cardCount, penaltyCount], emitModel)

const totals = computed(() => scoreCanastaHand(props.modelValue))
</script>

<template>
  <CanastaTooltipModal
    v-if="activeTooltip"
    :tooltip-key="activeTooltip"
    :title="tooltipTitles[activeTooltip]"
    @close="activeTooltip = null"
  />
  <!-- Main Obsidian Glass Card Container for the Team Column -->
  <div class="w-full bg-slate-900/80 border border-slate-800/80 rounded-2xl p-4 shadow-xl backdrop-blur-md space-y-5 text-left transition-all duration-200 hover:border-slate-700/50">

    <div class="flex items-center gap-2 border-b border-slate-800 pb-2">
      <span class="text-xs font-black px-2 py-0.5 rounded bg-purple-600/20 text-purple-400 border border-purple-500/30 uppercase tracking-wider">
        {{ props.teamLabel }}
      </span>
      <h4 class="text-sm font-black text-slate-200 uppercase tracking-wide truncate max-w-[180px]">
        {{ props.teamName || 'Team Registry' }}
      </h4>
    </div>

    <!-- 👑 SECTION A: BIG COUNT BONUS FIELDSET -->
    <fieldset :disabled="props.readOnly" class="rounded-xl border border-amber-400/30 bg-slate-950/20 px-3.5 pb-4 pt-1 space-y-4">
      <legend class="px-1.5 text-xs font-black text-amber-400 uppercase tracking-wider flex items-center space-x-1">
        <span>✨</span>
        <span>Big Count Bonuses</span>
        <button type="button" class="ml-1 text-amber-300/70 hover:text-amber-200" aria-label="Big Count help" @click="activeTooltip = 'bigCount'">ⓘ</button>
      </legend>

      <!-- Checkbox Utility Rows Box Stack -->
      <div class="space-y-2.5 pt-1">
        <div class="flex items-center justify-between group">
          <label class="flex items-center space-x-2.5 cursor-pointer">
            <input v-model="wentOutFirst" type="checkbox" class="accent-purple-500 h-4 w-4 rounded border-slate-700 bg-slate-900" />
            <span class="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">Went Out First</span>
          </label>
          <div class="flex items-center gap-2">
            <button type="button" class="text-[10px] text-slate-500 hover:text-slate-300" aria-label="Went Out First help" @click="activeTooltip = 'wentOutFirst'">ⓘ</button>
            <span class="font-mono text-[10px] font-extrabold text-slate-600 group-hover:text-slate-400">(200)</span>
          </div>
        </div>

        <div class="flex items-center justify-between group">
          <label class="flex items-center space-x-2.5 cursor-pointer">
            <input v-model="allRequirementsMet" type="checkbox" class="accent-purple-500 h-4 w-4 rounded border-slate-700 bg-slate-900" />
            <span class="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">All Requirements Met</span>
          </label>
          <div class="flex items-center gap-2">
            <button type="button" class="text-[10px] text-slate-500 hover:text-slate-300" aria-label="All Requirements Met help" @click="activeTooltip = 'allRequirementsMet'">ⓘ</button>
            <span class="font-mono text-[10px] font-extrabold text-slate-600 group-hover:text-slate-400">(0)</span>
          </div>
        </div>
      </div>

      <!-- Canasta Grid Tally Row Slots Container -->
      <div class="space-y-2">
        <span class="block text-[10px] font-black text-slate-500 uppercase tracking-wider pl-0.5">Canasta Melds Count <button type="button" class="text-slate-500 hover:text-slate-300" aria-label="Canasta Counts help" @click="activeTooltip = 'canastaCounts'">ⓘ</button></span>
        <div class="grid grid-cols-5 gap-1.5">
          <!-- 7s Slot -->
          <div class="text-center space-y-1">
            <label class="block text-[9px] font-bold text-slate-400 uppercase tracking-tight">7s</label>
            <input v-model="count7s" type="number" min="0" placeholder="0" class="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 text-center text-xs font-bold font-mono text-white focus:outline-none focus:border-purple-500 transition-colors placeholder-slate-800" />
          </div>
          <!-- 5s Slot -->
          <div class="text-center space-y-1">
            <label class="block text-[9px] font-bold text-slate-400 uppercase tracking-tight">5s</label>
            <input v-model="count5s" type="number" min="0" placeholder="0" class="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 text-center text-xs font-bold font-mono text-white focus:outline-none focus:border-purple-500 transition-colors placeholder-slate-800" />
          </div>
          <!-- Wilds Slot -->
          <div class="text-center space-y-1">
            <label class="block text-[9px] font-bold text-slate-400 uppercase tracking-tight">Wilds</label>
            <input v-model="countWilds" type="number" min="0" placeholder="0" class="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 text-center text-xs font-bold font-mono text-white focus:outline-none focus:border-purple-500 transition-colors placeholder-slate-800" />
          </div>
          <!-- Cleans Slot -->
          <div class="text-center space-y-1">
            <label class="block text-[9px] font-bold text-slate-400 uppercase tracking-tight">Cleans</label>
            <input v-model="countCleans" type="number" min="0" placeholder="0" class="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 text-center text-xs font-bold font-mono text-white focus:outline-none focus:border-purple-500 transition-colors placeholder-slate-800" />
          </div>
          <!-- Dirties Slot -->
          <div class="text-center space-y-1">
            <label class="block text-[9px] font-bold text-slate-400 uppercase tracking-tight">Dirties</label>
            <input v-model="countDirties" type="number" min="0" placeholder="0" class="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 text-center text-xs font-bold font-mono text-white focus:outline-none focus:border-purple-500 transition-colors placeholder-slate-800" />
          </div>
        </div>
      </div>

      <!-- Red 3s Row Layout Slider Block -->
      <div class="flex items-center justify-between border-t border-slate-800/60 pt-3 mt-1">
        <span class="text-[10px] font-black text-slate-400 uppercase tracking-wider pl-0.5">Red 3s Bonus Count <button type="button" class="text-slate-500 hover:text-slate-300" aria-label="Red 3s help" @click="activeTooltip = 'redThrees'">ⓘ</button></span>
        <input v-model="red3sCount" type="number" min="0" max="4" placeholder="0" class="w-16 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-center text-xs font-bold font-mono text-white focus:outline-none focus:border-purple-500 placeholder-slate-800" />
      </div>
    </fieldset>

        <!-- 🎴 SECTION B: CARD COUNT MELDS FIELDSET -->
    <fieldset :disabled="props.readOnly" class="rounded-xl border border-slate-700/60 bg-slate-950/20 px-3.5 pb-4 pt-1 space-y-4">
      <legend class="px-1.5 text-xs font-black text-slate-400 uppercase tracking-wider flex items-center space-x-1">
        <span>🎴</span>
        <span>Card Count Melds <button type="button" class="text-slate-500 hover:text-slate-300" aria-label="Card Count help" @click="activeTooltip = 'cardCount'">ⓘ</button></span>
      </legend>

      <!-- Fast Count Offset Grid Header Layout Labels -->
      <div class="space-y-2 pt-1">
        <div class="flex justify-between items-center pl-0.5 mb-1.5">
          <span class="text-[10px] font-black text-purple-400/80 uppercase tracking-wider">Fast Count Engine <button type="button" class="text-slate-500 hover:text-slate-300" aria-label="Fast Count help" @click="activeTooltip = 'fastCount'">ⓘ</button></span>
          <div class="flex space-x-4 font-mono text-[9px] font-bold text-slate-500 uppercase tracking-wider pr-4">
            <span class="w-10 text-center">10pt</span>
            <span class="w-10 text-center">5pt</span>
            <span class="w-10 text-center">As</span>
          </div>
        </div>

        <!-- Interactive Row Split Form Elements -->
        <div class="flex items-center justify-between group">
          <span class="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">Point Cards Matched</span>
          <div class="flex space-x-1.5 font-mono">
            <input v-model="fastClean10Books" type="number" min="0" placeholder="0" class="w-10 bg-slate-950 border border-slate-800 rounded-lg py-1 text-center text-xs font-bold text-white focus:outline-none focus:border-purple-500 placeholder-slate-800" />
            <input v-model="fastClean5Books" type="number" min="0" placeholder="0" class="w-10 bg-slate-950 border border-slate-800 rounded-lg py-1 text-center text-xs font-bold text-white focus:outline-none focus:border-purple-500 placeholder-slate-800" />
            <input v-model="fastCleanABooks" type="number" min="0" placeholder="0" class="w-10 bg-slate-950 border border-slate-800 rounded-lg py-1 text-center text-xs font-bold text-white focus:outline-none focus:border-purple-500 placeholder-slate-800" />
          </div>
        </div>
      </div>

      <!-- Remaining Card Subtraction Row Block -->
      <div class="flex items-center justify-between border-t border-slate-800/60 pt-3 mt-1 group">
          <span class="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">Remaining Cards Unplayed <button type="button" class="text-slate-500 hover:text-slate-300" aria-label="Remaining Cards help" @click="activeTooltip = 'remainingCount'">ⓘ</button></span>
        <input v-model="cardCount" type="number" min="0" placeholder="0" class="w-16 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-center text-xs font-bold font-mono text-white focus:outline-none focus:border-purple-500 placeholder-slate-800" />
      </div>
    </fieldset>

    <!-- ⚠️ SECTION C: PENALTY COUNT FIELDSET -->
    <fieldset :disabled="props.readOnly" class="rounded-xl border border-rose-500/30 bg-slate-950/20 px-3.5 pb-4 pt-1 space-y-3.5">
      <legend class="px-1.5 text-xs font-black text-rose-400 uppercase tracking-wider flex items-center space-x-1">
        <span>⚠️</span>
        <span>Penalty Deductions</span>
      </legend>

      <div class="flex items-center justify-between pt-1 group">
        <span class="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">Cards Not Played Penalty <button type="button" class="text-slate-500 hover:text-slate-300" aria-label="Cards Not Played help" @click="activeTooltip = 'cardsNotPlayed'">ⓘ</button> <button type="button" class="text-slate-500 hover:text-slate-300" aria-label="Penalty Count help" @click="activeTooltip = 'penaltyCount'">ⓘ</button></span>
        <input v-model="penaltyCount" type="number" min="0" placeholder="0" class="w-16 bg-slate-950 border border-rose-950/40 rounded-xl px-3 py-1.5 text-center text-xs font-bold font-mono text-rose-400 focus:outline-none focus:border-rose-500 placeholder-rose-950/60" />
      </div>
    </fieldset>

    <!-- 📊 SECTION D: GRAND ACCUMULATION LIVE TOTALS DOCK -->
    <div class="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 mt-2 space-y-2.5 shadow-inner">
      <div class="flex items-center justify-between text-xs font-bold">
        <span class="text-slate-500 uppercase tracking-wider">Big Count Total</span>
        <span class="font-mono text-slate-300">{{ totals.bigCount }} <span class="text-[10px] text-slate-600">PTS</span></span>
      </div>
      <div class="flex items-center justify-between text-xs font-bold">
        <span class="text-slate-500 uppercase tracking-wider">Card Count Total</span>
        <span class="font-mono text-slate-300">+ {{ totals.cardCount + totals.fastCount }} <span class="text-[10px] text-slate-600">PTS</span></span>
      </div>
      <div class="flex items-center justify-between text-xs font-bold">
        <span class="text-slate-500 uppercase tracking-wider">Penalty Count Total</span>
        <span class="font-mono text-rose-500/80">- {{ totals.penaltyCount }} <span class="text-[10px] text-rose-950">PTS</span></span>
      </div>

      <!-- High-contrast Interactive Tally Accent Scoreboard Ring Row -->
      <div class="flex items-center justify-between border-t border-slate-800/80 pt-2.5 mt-1">
        <span class="text-xs font-black text-purple-400 uppercase tracking-widest">Grand Total</span>
        <div class="bg-slate-950 px-3 py-1 rounded-lg border border-purple-500/20 shadow">
          <span class="font-mono text-base font-black text-purple-300">{{ totals.total }}</span>
          <span class="text-[9px] font-black text-purple-500 ml-1 uppercase">PTS</span>
        </div>
      </div>
    </div>

  </div>
</template>
