<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'

export type WinCondition = 'lowest_wins' | 'highest_wins'
export type ReportingMode = 'individual_inputs' | 'shared_team_input'
export type GroupingStyle = 'single_person_scoring' | 'alternating_seats' | 'block_seats'

export interface ACEConfig {
  mode: 'swipe' | 'adaptive'
  winCondition: WinCondition
  reportingMode: ReportingMode
  groupingStyle: GroupingStyle
  totalRounds: number
  useQuickFill: boolean
  quickFillAmount: number
}

interface GroupEntry {
  id: string
  name: string
  players: string[]
}

const props = defineProps<{
  mode: 'swipe' | 'adaptive'
}>()

const emit = defineEmits<{
  (e: 'complete', payload: { config: ACEConfig; playerNames: string[]; structuredGroups?: GroupEntry[] }): void
  (e: 'cancel'): void
}>()

// Core Form State Rules
const scoringType = ref<'individual' | 'group'>('individual')
const pointCapture = ref<ReportingMode>('individual_inputs')
const seatingArrangement = ref<'alternating' | 'block'>('alternating')
const winCondition = ref<WinCondition>('lowest_wins')
const totalRounds = ref<number>(12)
const useQuickFill = ref<boolean>(true)
const quickFillAmount = ref<number>(-10)

// Seating List Tracks
const flatPlayers = ref<string[]>(['', '', ''])
const groupEntries = ref<GroupEntry[]>([
  { id: 'g1', name: 'Group 1', players: ['', ''] },
  { id: 'g2', name: 'Group 2', players: ['', ''] }
])

// Flat Player Modifiers
const addPlayerSlot = () => flatPlayers.value.push('')
const removePlayerSlot = (idx: number) => {
  if (flatPlayers.value.length > 2) flatPlayers.value.splice(idx, 1)
}

// Nested Group Modifiers
const addGroupSlot = () => {
  const nextId = `g_${Date.now()}`
  groupEntries.value.push({ id: nextId, name: `Group ${groupEntries.value.length + 1}`, players: ['', ''] })
}
const removeGroupSlot = (idx: number) => {
  if (groupEntries.value.length > 2) groupEntries.value.splice(idx, 1)
}
const addPlayerToGroup = (gIdx: number) => {
  const targetGroup = groupEntries.value[gIdx]
  // FIX: Guard against undefined lookups cleanly
  if (targetGroup && targetGroup.players) {
    targetGroup.players.push('')
  }
}

const removePlayerFromGroup = (gIdx: number, pIdx: number) => {
  const targetGroup = groupEntries.value[gIdx]
  // FIX: Guard both the group container and ensure we leave at least one player box
  if (targetGroup && targetGroup.players && targetGroup.players.length > 1) {
    targetGroup.players.splice(pIdx, 1)
  }
}

// Initialize Preset Rules
onMounted(() => {
  if (props.mode === 'swipe') {
    scoringType.value = 'individual'
    pointCapture.value = 'individual_inputs'
    winCondition.value = 'lowest_wins'
    totalRounds.value = 12
    useQuickFill.value = true
    quickFillAmount.value = -10
  } else {
    // ACE Free Mode Baseline Defaults
    scoringType.value = 'individual'
    winCondition.value = 'highest_wins'
    totalRounds.value = 8
    useQuickFill.value = false
  }
})

// Progressive Disclosure Visibility Helpers
const showPointCaptureQuestion = computed(() => scoringType.value === 'group')
const showSeatingQuestion = computed(() => scoringType.value === 'group' && pointCapture.value === 'individual_inputs')
// FIX: Nested group cards now unlock immediately for ALL group scoring matches!
// FIX: Only use nested group blocks if they explicitly choose Group + Individually Captured + Block Seating, OR if they choose Single Group Input (which defaults directly to block grouping).
const useNestedGroupInputs = computed(() => {
  if (scoringType.value !== 'group') return false

  if (pointCapture.value === 'shared_team_input') {
    return true // Single Group Input always uses block cards
  }

  return seatingArrangement.value === 'block' // Individually captured respects the toggle
})


// Registry Validation Engine
const isFormValid = computed(() => {
  if (useNestedGroupInputs.value) {
    const validGroups = groupEntries.value.filter(g => g.players.some(p => p.trim() !== ''))
    return validGroups.length >= 2
  }
  return flatPlayers.value.filter(name => name.trim() !== '').length >= 2
})

const validationMessage = ref('')

const selectScoringType = (type: 'individual' | 'group') => {
  if (props.mode === 'swipe') {
    validationMessage.value = 'Swipe uses individual scoring.'
    return
  }

  validationMessage.value = ''
  scoringType.value = type
}

const handleSubmit = () => {
  if (!isFormValid.value) {
    validationMessage.value = useNestedGroupInputs.value
      ? 'Add at least two groups with players.'
      : 'Add at least two players.'
    return
  }

  validationMessage.value = ''

  let finalNames: string[] = []
  let style: GroupingStyle = 'single_person_scoring'

  if (scoringType.value === 'individual') {
    finalNames = flatPlayers.value.filter(n => n.trim() !== '')
    style = 'single_person_scoring'
  } else {
    style = seatingArrangement.value === 'block' ? 'block_seats' : 'alternating_seats'
    if (useNestedGroupInputs.value) {
      groupEntries.value.forEach(g => {
        g.players.forEach(p => { if (p.trim() !== '') finalNames.push(p.trim()) })
      })
    } else {
      finalNames = flatPlayers.value.filter(n => n.trim() !== '')
    }
  }

  const finalConfig: ACEConfig = {
    mode: props.mode,
    winCondition: winCondition.value,
    reportingMode: pointCapture.value,
    groupingStyle: style,
    totalRounds: totalRounds.value,
    useQuickFill: useQuickFill.value,
    quickFillAmount: quickFillAmount.value
  }

  emit('complete', {
    config: finalConfig,
    playerNames: finalNames,
    structuredGroups: useNestedGroupInputs.value ? groupEntries.value : undefined
  })
}
</script>


<template>
  <div class="w-full bg-slate-800/90 border border-slate-700/50 rounded-2xl p-5 shadow-xl max-w-md mx-auto">

    <div class="flex items-center justify-between mb-4 border-b border-slate-700/40 pb-2">
      <h3 class="text-xs font-black text-slate-300 uppercase tracking-wider">ACE Score Pad Setup</h3>
      <span class="text-[10px] bg-purple-900/50 border border-purple-500/30 text-purple-300 px-2 py-0.5 rounded-full font-mono font-bold uppercase">
        {{ props.mode === 'swipe' ? 'SWIPE' : 'ACE' }}
      </span>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-5">

      <!-- QUESTION 1: Scoring Type Framework -->
      <div class="space-y-1.5">
        <label class="block text-xs font-black text-slate-400 uppercase tracking-wider">Scoring Framework</label>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            :aria-disabled="props.mode === 'swipe'"
            @click="selectScoringType('individual')"
            :class="['py-2 rounded-xl text-xs font-bold border transition-colors', scoringType === 'individual' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-500']"
          >
            INDIVIDUAL SCORING {{ props.mode === 'swipe' ? '🔒' : '' }}
          </button>
          <button
            type="button"
            :aria-disabled="props.mode === 'swipe'"
            @click="selectScoringType('group')"
            :class="['py-2 rounded-xl text-xs font-bold border transition-colors', scoringType === 'group' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-500']"
          >
            GROUP SCORING
          </button>
        </div>
      </div>

      <!-- QUESTION 2: Point Capture Method (Conditional Group Trigger) -->
      <div v-if="showPointCaptureQuestion" class="space-y-1.5 pt-1 animate-fade-in">
        <label class="block text-xs font-black text-slate-400 uppercase tracking-wider">Point Capture Strategy</label>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            @click="pointCapture = 'individual_inputs'"
            :class="['py-2 rounded-xl text-xs font-bold border transition-colors', pointCapture === 'individual_inputs' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-400']"
          >
            INDIVIDUALLY CAPTURED
          </button>
          <button
            type="button"
            @click="pointCapture = 'shared_team_input'"
            :class="['py-2 rounded-xl text-xs font-bold border transition-colors', pointCapture === 'shared_team_input' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-400']"
          >
            SINGLE GROUP INPUT
          </button>
        </div>
      </div>

      <!-- QUESTION 3: Seating Configuration (Conditional Arrangement Trigger) -->
      <div v-if="showSeatingQuestion" class="space-y-1.5 pt-1">
        <label class="block text-xs font-black text-slate-400 uppercase tracking-wider">Seating Arrangement</label>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            @click="seatingArrangement = 'alternating'"
            :class="['py-2 rounded-xl text-xs font-bold border transition-colors', seatingArrangement === 'alternating' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-400']"
          >
            ALTERNATING SEATS
          </button>
          <button
            type="button"
            @click="seatingArrangement = 'block'"
            :class="['py-2 rounded-xl text-xs font-bold border transition-colors', seatingArrangement === 'block' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-400']"
          >
            SITTING TOGETHER (BLOCK)
          </button>
        </div>
      </div>

      <!-- Swipe Winner Quick Fill Option Panel -->
      <div v-if="props.mode === 'swipe'" class="p-3 bg-slate-900/50 border border-teal-500/20 rounded-xl text-xs space-y-3">
        <span class="block text-slate-400 font-bold uppercase tracking-wider">Winner Quickfill Value</span>
        <div class="grid grid-cols-2 gap-3">
          <button type="button" @click="quickFillAmount = 0" :class="['py-2 rounded-xl text-xs font-black border tracking-wider transition-all', quickFillAmount === 0 ? 'bg-gradient-to-br from-teal-500 to-emerald-600 border-teal-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-400']">0 PTS</button>
          <button type="button" @click="quickFillAmount = -10" :class="['py-2 rounded-xl text-xs font-black border tracking-wider transition-all', quickFillAmount === -10 ? 'bg-gradient-to-br from-teal-500 to-emerald-600 border-teal-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-400']">-10 PTS</button>
        </div>
      </div>

      <!-- PLAYER ENTRY MATRIX LAYER -->
      <div class="pt-4 border-t border-slate-700/40 space-y-3">

        <!-- VARIANT 1: Nested Team Group Cards Box Layout -->
        <div v-if="useNestedGroupInputs" class="space-y-4">
          <div class="flex justify-between items-center">
            <span class="text-xs font-black text-slate-400 uppercase tracking-wider">Group Assignments</span>
            <button type="button" @click="addGroupSlot" class="text-xs text-blue-400 font-extrabold hover:text-blue-300 uppercase tracking-wide cursor-pointer">+ Add Group</button>
          </div>

          <div v-for="(group, gIdx) in groupEntries" :key="group.id" class="bg-slate-900/60 border border-slate-700 rounded-xl p-3 space-y-2">
            <div class="flex justify-between items-center">
              <input v-model="group.name" class="bg-transparent text-xs font-black text-purple-400 uppercase tracking-wide focus:outline-none w-2/3 border-b border-transparent focus:border-purple-500/40" />
              <button v-if="groupEntries.length > 2" type="button" @click="removeGroupSlot(gIdx)" class="text-[10px] text-rose-400 font-bold uppercase tracking-wider">Remove Group</button>
            </div>

            <div v-for="(_, pIdx) in group.players" :key="pIdx" class="flex items-center space-x-2">
              <input v-model="group.players[pIdx]" type="text" placeholder="Player Name" class="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none placeholder-slate-600 font-bold" />
              <button v-if="group.players.length > 1" type="button" @click="removePlayerFromGroup(gIdx, pIdx)" class="text-slate-500 hover:text-rose-400 text-xs px-1">✕</button>
            </div>
            <button type="button" @click="addPlayerToGroup(gIdx)" class="text-[10px] text-slate-400 hover:text-slate-300 font-bold uppercase tracking-widest pt-1">+ Add Player to Group</button>
          </div>
        </div>

        <!-- VARIANT 2: Traditional Sequential Clockwise Layout List -->
        <div v-else class="space-y-2">
          <div class="flex justify-between items-center">
            <span class="text-xs font-black text-slate-400 uppercase tracking-wider">Seating Order (Clockwise)</span>
            <button type="button" @click="addPlayerSlot" class="text-xs text-blue-400 font-extrabold hover:text-blue-300 uppercase tracking-wide cursor-pointer">+ Add Player</button>
          </div>
          <div v-for="(_, index) in flatPlayers" :key="index" class="flex items-center space-x-2">
            <span class="text-xs font-mono text-slate-500 font-bold w-12">Seat {{ index + 1 }}</span>
            <input v-model="flatPlayers[index]" type="text" placeholder="Player Name" class="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none placeholder-slate-600" />
            <button v-if="flatPlayers.length > 2" type="button" @click="removePlayerSlot(index)" class="text-slate-500 hover:text-rose-400 text-xs px-1">✕</button>
          </div>
        </div>
      </div>

      <!-- Action Footer Button Row -->
      <div class="pt-2 flex flex-col gap-2">
        <button
          type="submit"
          :class="['w-full font-black text-xs py-4 rounded-xl shadow-lg transition-all tracking-wider uppercase border', isFormValid ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-blue-400/20 text-white cursor-pointer active:scale-98 shadow-blue-950/40' : 'bg-slate-800 border-slate-700 text-slate-500 cursor-pointer']"
        >
          START SCORING ➔
        </button>
        <p v-if="validationMessage" class="text-xs font-bold text-rose-400" role="alert">
          {{ validationMessage }}
        </p>
        <button type="button" @click="emit('cancel')" class="w-full text-xs font-bold text-slate-500 hover:text-slate-400 transition-colors uppercase tracking-wider py-2">Cancel</button>
      </div>

    </form>
  </div>
</template>
