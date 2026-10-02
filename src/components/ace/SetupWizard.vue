<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from 'vue'

export type WinCondition = 'lowest_wins' | 'highest_wins'
export type ReportingMode = 'individual_inputs' | 'shared_team_input'
export type GroupingStyle = 'single_person_scoring' | 'alternating_seats' | 'block_seats'

export interface ACEConfig {
  mode: 'swipe' | 'adaptive'
  winCondition: WinCondition
  reportingMode: ReportingMode
  groupingStyle: GroupingStyle
  totalRounds: number
  totalGroups?: number
  maxPlayers?: number | null
  useQuickFill: boolean
  quickFillAmount: number
}

interface GroupEntry {
  id: string
  name: string
  players: string[]
}

type PresetLockedSetting = 'scoringFramework' | 'pointCapture' | 'seatingArrangement' | 'winCondition' | 'roundCount'

interface AcePresetDefinition {
  defaults: {
    scoringType: 'individual' | 'group'
    pointCapture: ReportingMode
    seatingArrangement: 'alternating' | 'block'
    winCondition: WinCondition
    totalRounds: number
    maxPlayers: number | null
    useQuickFill: boolean
    quickFillAmount: number
  }
  hiddenSettings: PresetLockedSetting[]
}

const acePresets: Partial<Record<'swipe' | 'adaptive', AcePresetDefinition>> = {
  swipe: {
    defaults: {
      scoringType: 'individual',
      pointCapture: 'individual_inputs',
      seatingArrangement: 'alternating',
      winCondition: 'lowest_wins',
      totalRounds: 12,
      maxPlayers: 8,
      useQuickFill: true,
      quickFillAmount: -10
    },
    hiddenSettings: ['scoringFramework', 'pointCapture', 'seatingArrangement', 'winCondition', 'roundCount']
  }
}

const props = defineProps<{
  mode: 'swipe' | 'adaptive'
}>()

const selectedPreset = computed(() => acePresets[props.mode])
const isSettingHidden = (setting: PresetLockedSetting) => selectedPreset.value?.hiddenSettings.includes(setting) ?? false
const effectiveMaxPlayers = computed(() => selectedPreset.value?.defaults.maxPlayers ?? maxPlayers.value)

const emit = defineEmits<{
  (e: 'complete', payload: { config: ACEConfig; playerNames: string[]; structuredGroups?: GroupEntry[] }): void
  (e: 'cancel'): void
}>()

const scoringType = ref<'individual' | 'group'>('individual')
const pointCapture = ref<ReportingMode>('individual_inputs')
const seatingArrangement = ref<'alternating' | 'block'>('alternating')
const winCondition = ref<WinCondition>('lowest_wins')
const totalRounds = ref<number>(12)
const useQuickFill = ref<boolean>(true)
const quickFillAmount = ref<number>(-10)
const groupCount = ref<number>(2)
const maxPlayers = ref<number | null>(null)
const groupValidationMessage = ref('')
const maxPlayersValidationMessage = ref('')
const roundsValidationMessage = ref('')
const playerValidationMessage = ref('')

const capitalizeName = (value: string) => value.replace(/(^|\s|-)[a-z]/g, match => match.toUpperCase())

const capitalizeFlatPlayer = (index: number) => {
  const name = flatPlayers.value[index]
  if (name !== undefined) flatPlayers.value[index] = capitalizeName(name)
}

const capitalizeGroupName = (groupIndex: number) => {
  const group = groupEntries.value[groupIndex]
  if (group) group.name = capitalizeName(group.name)
}

const capitalizeGroupedPlayer = (groupIndex: number, playerIndex: number) => {
  const group = groupEntries.value[groupIndex]
  if (group?.players[playerIndex] !== undefined) group.players[playerIndex] = capitalizeName(group.players[playerIndex])
}

const flatPlayers = ref<string[]>(['', ''])
const flatPlayerInputs = ref<HTMLInputElement[]>([])
const startScoringButton = ref<HTMLButtonElement | null>(null)
const groupEntries = ref<GroupEntry[]>([
  { id: 'g1', name: 'Group 1', players: ['', ''] },
  { id: 'g2', name: 'Group 2', players: ['', ''] }
])

const addGroupSlot = () => {
  const nextId = `g_${Date.now()}_${groupEntries.value.length}`
  groupEntries.value.push({ id: nextId, name: `Group ${groupEntries.value.length + 1}`, players: ['', ''] })
}
const resizeGroups = (count: number) => {
  while (groupEntries.value.length < count) addGroupSlot()
  while (groupEntries.value.length > count) groupEntries.value.pop()
}

const updateGroupCount = (event: Event) => {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isInteger(value) || value < 2) {
    groupValidationMessage.value = 'A team game needs at least two groups.'
    groupCount.value = Math.max(2, groupCount.value)
    return
  }
  groupValidationMessage.value = ''
  groupCount.value = value
  resizeGroups(value)
}

const countEnteredPlayers = () => {
  if (useNestedGroupInputs.value) {
    return groupEntries.value.reduce((count, group) => count + group.players.filter(name => name.trim()).length, 0)
  }
  return flatPlayers.value.filter(name => name.trim()).length
}

const countPlayerInputSlots = () => {
  if (useNestedGroupInputs.value) {
    return groupEntries.value.reduce((count, group) => count + group.players.length, 0)
  }
  return flatPlayers.value.length
}

const canAddPlayer = () => {
  if (effectiveMaxPlayers.value !== null && countPlayerInputSlots() >= effectiveMaxPlayers.value) {
    playerValidationMessage.value = 'Max players added'
    return false
  }
  playerValidationMessage.value = ''
  return true
}

const updateMaxPlayers = (event: Event) => {
  const rawValue = (event.target as HTMLInputElement).value
  const parsed = rawValue === '' ? null : Number(rawValue)
  if (parsed !== null && (!Number.isInteger(parsed) || parsed < 2)) {
    maxPlayersValidationMessage.value = 'Maximum players must be at least two, or leave it empty for no limit.'
    maxPlayers.value = null
    return
  }
  maxPlayers.value = parsed
  maxPlayersValidationMessage.value = ''
  playerValidationMessage.value = ''
}

const handleMaxPlayersBlur = () => {
  if (effectiveMaxPlayers.value !== null && countPlayerInputSlots() > effectiveMaxPlayers.value) {
    playerValidationMessage.value = 'Max players added'
  }
}

const setRounds = (event: Event) => {
  const input = event.target as HTMLInputElement
  const parsed = Number(input.value)
  if (!Number.isInteger(parsed) || parsed < 1) {
    roundsValidationMessage.value = 'Enter at least one round.'
    input.value = String(totalRounds.value)
    return
  }
  totalRounds.value = parsed
  roundsValidationMessage.value = ''
}

const addPlayerToGroup = (gIdx: number) => {
  if (!canAddPlayer()) return
  const targetGroup = groupEntries.value[gIdx]
  if (targetGroup && targetGroup.players) {
    targetGroup.players.push('')
  }
}

const removePlayerFromGroup = (gIdx: number, pIdx: number) => {
  const targetGroup = groupEntries.value[gIdx]
  if (targetGroup && targetGroup.players && targetGroup.players.length > 1) {
    targetGroup.players.splice(pIdx, 1)
    playerValidationMessage.value = ''
  }
}

const setFlatPlayerInputRef = (element: unknown, index: number) => {
  if (element instanceof HTMLInputElement) flatPlayerInputs.value[index] = element
}

const addFlatPlayer = (): boolean => {
  if (!canAddPlayer()) return false
  flatPlayers.value.push('')
  return true
}

const addFlatPlayerAndFocus = () => {
  if (addFlatPlayer()) void nextTick(() => flatPlayerInputs.value[flatPlayers.value.length - 1]?.focus())
}

const handleFlatPlayerKeydown = (event: KeyboardEvent, index: number) => {
  if (index !== flatPlayers.value.length - 1 || event.key !== 'Enter') return

  const input = event.currentTarget as HTMLInputElement
  if (!input.value.trim()) {
    event.preventDefault()
    input.blur()
    removeFlatPlayer(index)
    void nextTick(() => startScoringButton.value?.focus())
    return
  }

  event.preventDefault()
  if (addFlatPlayer()) {
    void nextTick(() => flatPlayerInputs.value[index + 1]?.focus())
  }
}

const removeFlatPlayer = (index: number) => {
  flatPlayers.value.splice(index, 1)
  playerValidationMessage.value = ''
  void nextTick(() => startScoringButton.value?.focus())
}

const removeEmptyFlatPlayers = () => {
  flatPlayers.value = flatPlayers.value.filter(name => name.trim())
  playerValidationMessage.value = ''
  void nextTick(() => startScoringButton.value?.focus())
}

const handleFlatPlayerRemoveKeydown = (event: KeyboardEvent, index: number) => {
  if (event.key !== 'Tab' && event.key !== 'Enter') return

  if (flatPlayers.value[index]?.trim()) return

  event.preventDefault()
  removeEmptyFlatPlayers()
}

onMounted(() => {
  if (selectedPreset.value) {
    scoringType.value = selectedPreset.value.defaults.scoringType
    pointCapture.value = selectedPreset.value.defaults.pointCapture
    seatingArrangement.value = selectedPreset.value.defaults.seatingArrangement
    winCondition.value = selectedPreset.value.defaults.winCondition
    totalRounds.value = selectedPreset.value.defaults.totalRounds
    useQuickFill.value = selectedPreset.value.defaults.useQuickFill
    quickFillAmount.value = selectedPreset.value.defaults.quickFillAmount
    maxPlayers.value = selectedPreset.value.defaults.maxPlayers
  } else {
    scoringType.value = 'individual'
    winCondition.value = 'highest_wins'
    totalRounds.value = 8
    useQuickFill.value = false
  }
})

const showPointCaptureQuestion = computed(() => scoringType.value === 'group')
const showSeatingQuestion = computed(() => scoringType.value === 'group' && pointCapture.value === 'individual_inputs')
const useNestedGroupInputs = computed(() => {
  if (scoringType.value !== 'group') return false

  if (pointCapture.value === 'shared_team_input') {
    return true // Single Group Input always uses block cards
  }

  return seatingArrangement.value === 'block' // Individually captured respects the toggle
})


const isFormValid = computed(() => {
  if (!Number.isInteger(totalRounds.value) || totalRounds.value < 1) return false
  const playerCount = countEnteredPlayers()
  if (playerCount < 2 || (effectiveMaxPlayers.value !== null && countPlayerInputSlots() > effectiveMaxPlayers.value)) return false
  if (useNestedGroupInputs.value) {
    const validGroups = groupEntries.value.filter(g => g.players.some(p => p.trim() !== ''))
    return validGroups.length >= 2
  }
  return true
})

const selectScoringType = (type: 'individual' | 'group') => {
  groupValidationMessage.value = ''
  scoringType.value = type
}

const handleSubmit = () => {
  playerValidationMessage.value = ''
  groupValidationMessage.value = ''
  roundsValidationMessage.value = ''
  if (effectiveMaxPlayers.value !== null && countPlayerInputSlots() > effectiveMaxPlayers.value) {
    playerValidationMessage.value = 'Max players added'
    return
  }

  if (!isFormValid.value) {
    const playerCount = countEnteredPlayers()
    if (useNestedGroupInputs.value && groupEntries.value.filter(group => group.players.some(name => name.trim())).length < 2) {
      playerValidationMessage.value = 'Add players to at least two groups.'
      return
    }
    if (scoringType.value === 'group' && groupCount.value < 2) {
      groupValidationMessage.value = 'A team game needs at least two groups.'
      return
    }
    if (playerCount < 2) {
      playerValidationMessage.value = 'Add at least two players.'
      return
    }
    roundsValidationMessage.value = 'Enter at least one round.'
    return
  }

  maxPlayersValidationMessage.value = ''

  flatPlayers.value = flatPlayers.value
    .map(name => capitalizeName(name.trim()))
    .filter(Boolean)
  groupEntries.value.forEach(group => {
    group.players = group.players
      .map(name => capitalizeName(name.trim()))
      .filter(Boolean)
  })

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
    totalGroups: scoringType.value === 'group' ? groupCount.value : undefined,
    maxPlayers: maxPlayers.value,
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
  <div class="w-full bg-slate-800/90 border border-slate-700/50 rounded-2xl p-5 shadow-xl max-w-md mx-auto select-none">

    <div class="flex items-center justify-between mb-4 border-b border-slate-700/40 pb-2">
      <h3 class="text-xs font-black text-slate-300 uppercase tracking-wider">Score Page Setup</h3>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-5">

      <!-- QUESTION 1: Scoring Type Framework -->
      <div v-if="!isSettingHidden('scoringFramework')" class="space-y-1.5">
        <label class="block text-xs font-black text-slate-400 uppercase tracking-wider">Scoring Framework</label>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            @click="selectScoringType('individual')"
            :class="['py-2 rounded-xl text-xs font-bold border transition-colors', scoringType === 'individual' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-500']"
          >
            INDIVIDUAL SCORING
          </button>
          <button
            type="button"
            @click="selectScoringType('group')"
            :class="['py-2 rounded-xl text-xs font-bold border transition-colors', scoringType === 'group' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-500']"
          >
            GROUP SCORING
          </button>
        </div>
      </div>

      <!-- 👥 NESTED GROUP SETTINGS CONTAINER (Styled as a Fieldset with Legend Border) -->
      <fieldset
        v-if="scoringType === 'group' && (showPointCaptureQuestion || showSeatingQuestion)"
        class="bg-slate-900/40 border border-slate-700/60 rounded-xl px-3.5 pb-4 pt-1 space-y-4 animate-fade-in"
      >
        <legend class="px-1.5 text-xs font-black text-slate-400 uppercase tracking-wider flex items-center space-x-1">
          <span>Group Rule Fine-Tuning</span>
        </legend>

        <!-- QUESTION 2: Point Capture Method (Conditional Group Trigger) -->
        <div v-if="showPointCaptureQuestion && !isSettingHidden('pointCapture')" class="space-y-1.5 pt-1">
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

        <label class="block w-full space-y-1.5">
          <span class="block text-xs font-black text-slate-400 uppercase tracking-wider">Number of Groups</span>
          <input
            :value="groupCount"
            type="number"
            min="2"
            step="1"
            inputmode="numeric"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            spellcheck="false"
            @change="updateGroupCount"
            class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-purple-500"
          />
          <p v-if="groupValidationMessage" class="text-xs font-bold text-rose-400" role="alert">{{ groupValidationMessage }}</p>
        </label>

        <!-- QUESTION 3: Seating Configuration (Conditional Arrangement Trigger) -->
        <div v-if="showSeatingQuestion && !isSettingHidden('seatingArrangement')" class="space-y-1.5 pt-1">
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
      </fieldset>

            <!-- 🎮 NEW SECTION: ROUNDS & MAX PLAYERS CONTAINER (Styled as a Fieldset with Legend Border) -->
      <fieldset v-if="!isSettingHidden('roundCount') || !selectedPreset" class="rounded-xl border border-slate-700/60 bg-slate-900/30 px-3.5 pb-4 pt-1">
        <legend class="px-1.5 text-xs font-black text-slate-400 uppercase tracking-wider flex items-center space-x-1">
          <span>Rounds & MaxPlayers</span>
        </legend>

        <div class="grid grid-cols-2 gap-3 mt-1">
          <label v-if="!isSettingHidden('roundCount')" class="space-y-1.5">
            <span class="block text-xs font-black text-slate-400 uppercase tracking-wider">Rounds</span>
            <input
              :value="totalRounds"
              type="number"
              min="1"
              step="1"
              inputmode="numeric"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              @change="setRounds"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-purple-500"
            />
            <p v-if="roundsValidationMessage" class="text-xs font-bold text-rose-400" role="alert">{{ roundsValidationMessage }}</p>
          </label>
          <label v-if="!selectedPreset" class="space-y-1.5">
            <span class="block text-xs font-black text-slate-400 uppercase tracking-wider">
              Max Players <span class="text-[10px] font-medium normal-case tracking-normal text-slate-500">(Optional)</span>
            </span>
            <input
              :value="maxPlayers ?? ''"
              type="number"
              min="2"
              step="1"
              inputmode="numeric"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              @change="updateMaxPlayers"
              @blur="handleMaxPlayersBlur"
              placeholder="No limit"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-purple-500 placeholder-slate-600"
            />
            <p v-if="maxPlayersValidationMessage" class="text-xs font-bold text-rose-400" role="alert">{{ maxPlayersValidationMessage }}</p>
          </label>
        </div>
      </fieldset>

      <!-- Win Condition Core Target Option Panel Card -->
      <fieldset v-if="!isSettingHidden('winCondition')" class="w-full rounded-xl border border-slate-700/60 bg-slate-900/30 px-3.5 py-2.5">
        <legend class="px-1.5 text-xs font-black text-slate-400 uppercase tracking-wider">Winning Score</legend>
        <div class="flex flex-col">
          <label class="flex items-center gap-2 py-1 text-xs font-bold text-slate-200 cursor-pointer">
            <input v-model="winCondition" type="radio" value="highest_wins" class="accent-purple-500" />
            Highest
          </label>
          <label class="flex items-center gap-2 py-1 text-xs font-bold text-slate-200 cursor-pointer">
            <input v-model="winCondition" type="radio" value="lowest_wins" class="accent-purple-500" />
            Lowest
          </label>
        </div>
      </fieldset>

      <!-- Swipe Winner Quick Fill Option Panel -->
      <fieldset v-if="props.mode === 'swipe'" class="rounded-xl border border-teal-500/20 bg-slate-900/50 px-3.5 pb-3 pt-1 text-xs space-y-2.5">
        <legend class="px-1.5 text-xs font-black text-slate-400 uppercase tracking-wider">Winner Quickfill Value</legend>
        <div class="grid grid-cols-2 gap-3">
          <button type="button" @click="quickFillAmount = 0" :class="['py-2 rounded-xl text-xs font-black border tracking-wider transition-all', quickFillAmount === 0 ? 'bg-gradient-to-br from-teal-500 to-emerald-600 border-teal-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-400']">0 PTS</button>
          <button type="button" @click="quickFillAmount = -10" :class="['py-2 rounded-xl text-xs font-black border tracking-wider transition-all', quickFillAmount === -10 ? 'bg-gradient-to-br from-teal-500 to-emerald-600 border-teal-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-400']">-10 PTS</button>
        </div>
      </fieldset>

      <!-- PLAYER ENTRY MATRIX LAYER -->
      <fieldset class="rounded-xl border border-slate-700/60 bg-slate-900/30 px-3.5 pb-4 pt-1 space-y-3.5">
        <legend class="px-1.5 text-xs font-black text-slate-400 uppercase tracking-wider">
          Players <span v-if="effectiveMaxPlayers !== null" class="text-[10px] font-medium normal-case tracking-normal text-slate-500">(max {{ effectiveMaxPlayers }})</span>
        </legend>

        <!-- VARIANT 1: Nested Team Group Cards Box Layout -->
        <div v-if="useNestedGroupInputs" class="space-y-4">
          <div class="flex justify-between items-center pl-0.5">
            <span class="text-xs font-black text-slate-400 uppercase tracking-wider">Group Assignments</span>
          </div>

          <div
            v-for="(group, gIdx) in groupEntries"
            :key="group.id"
            class="bg-slate-900/50 border border-purple-500/10 rounded-xl p-3.5 space-y-3 transition-colors shadow-inner"
          >
            <div class="flex justify-between items-center border-b border-slate-700/40 pb-1.5">
              <div class="flex items-center space-x-1.5 w-full">
                <span class="text-xs text-purple-400/80">📋</span>
                <input v-model="group.name" type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" @blur="capitalizeGroupName(gIdx)" class="bg-transparent text-xs font-black text-purple-400 uppercase tracking-wide focus:outline-none w-full border-b border-transparent focus:border-purple-500/40" />
              </div>
            </div>

            <div v-for="(_, pIdx) in group.players" :key="pIdx" class="flex items-center space-x-2">
              <input v-model="group.players[pIdx]" type="text" enterkeyhint="next" placeholder="Player Name" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" @blur="capitalizeGroupedPlayer(gIdx, pIdx)" class="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none placeholder-slate-600 font-bold" />
              <button v-if="group.players.length > 1" type="button" @click="removePlayerFromGroup(gIdx, pIdx)" class="text-slate-500 hover:text-rose-400 text-xs px-1">✕</button>
            </div>

            <div class="pt-0.5">
              <button type="button" @click="addPlayerToGroup(gIdx)" class="text-[10px] text-slate-400 hover:text-slate-300 font-bold uppercase tracking-widest pt-1">+ Add Player to Group</button>
            </div>
          </div>
        </div>

        <div v-else class="space-y-2.5">
          <div class="flex justify-between items-center px-0.5">
            <span class="text-xs font-black text-slate-400 uppercase tracking-wider">Seating Order (Clockwise)</span>
          </div>
          <div v-for="(_, index) in flatPlayers" :key="index" class="flex items-center space-x-2">
            <span class="text-xs font-mono text-slate-500 font-bold w-16 shrink-0 whitespace-nowrap pl-1">Player {{ index + 1 }}</span>
            <input v-model="flatPlayers[index]" :ref="element => setFlatPlayerInputRef(element, index)" type="text" enterkeyhint="next" placeholder="Player Name" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" @blur="capitalizeFlatPlayer(index)" @keydown="handleFlatPlayerKeydown($event, index)" class="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none placeholder-slate-600" />
            <button type="button" @keydown="handleFlatPlayerRemoveKeydown($event, index)" @click="removeFlatPlayer(index)" class="text-slate-500 hover:text-rose-400 text-xs px-1">✕</button>
          </div>
          <button type="button" @click="addFlatPlayerAndFocus" class="text-xs text-blue-400 font-extrabold hover:text-blue-300 uppercase tracking-wide cursor-pointer">+ Add Player</button>
        </div>
        <p v-if="playerValidationMessage" class="text-xs font-bold text-rose-400" role="alert">
          {{ playerValidationMessage }}
        </p>
      </fieldset>

      <div class="pt-3 flex flex-col gap-2">
        <button
          ref="startScoringButton"
          type="submit"
          :class="['w-full font-black text-xs py-4 rounded-xl shadow-lg transition-all tracking-wider uppercase border', isFormValid ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-blue-400/20 text-white cursor-pointer active:scale-98 shadow-blue-950/40' : 'bg-slate-800 border-slate-700 text-slate-500']"
        >
          START SCORING ➔
        </button>
        <button type="button" @click="emit('cancel')" class="w-full text-xs font-bold text-slate-500 hover:text-slate-400 transition-colors uppercase tracking-wider py-1.5">Cancel</button>
      </div>

    </form>
  </div>
</template>
