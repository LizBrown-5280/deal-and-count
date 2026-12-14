<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from 'vue'
import { getAcePreset, type PresetLockedSetting } from './acePresets'
import type { SetupValues } from '@/stores/gameSession'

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
  allowDropIns?: boolean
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
  initialSetup?: SetupValues | null
}>()

const selectedPreset = computed(() => getAcePreset(props.mode))
const isSettingHidden = (setting: PresetLockedSetting) => selectedPreset.value?.hiddenSettings.includes(setting) ?? false
const effectiveMaxPlayers = computed(() => selectedPreset.value?.defaults.maxPlayers ?? maxPlayers.value)

const emit = defineEmits<{
  (e: 'complete', payload: { config: ACEConfig; playerNames: string[]; structuredGroups?: GroupEntry[]; assignedTeamIds?: Array<number | null> }): void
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
const allowDropIns = ref(true)
const groupValidationMessage = ref('')
const maxPlayersValidationMessage = ref('')
const roundsValidationMessage = ref('')
const playerValidationMessage = ref('')

const capitalizeName = (value: string) => value.replace(/(^|\s|-)[a-z]/g, match => match.toUpperCase())

const capitalizeFlatPlayer = (index: number) => {
  const name = flatPlayers.value[index]
  if (name !== undefined) flatPlayers.value[index] = capitalizeName(name)
}

const capitalizeGroupedPlayer = (groupIndex: number, playerIndex: number) => {
  const group = groupEntries.value[groupIndex]
  if (group?.players[playerIndex] !== undefined) group.players[playerIndex] = capitalizeName(group.players[playerIndex])
}

const flatPlayers = ref<string[]>(['', ''])
const flatTeamIds = ref<Array<number | null>>([null, null])
const flatPlayerInputs = ref<HTMLInputElement[]>([])
const startScoringButton = ref<HTMLButtonElement | null>(null)
const groupEntries = ref<GroupEntry[]>([
  { id: 'g1', name: 'Team 1', players: ['', ''] },
  { id: 'g2', name: 'Team 2', players: ['', ''] }
])
const teamNameDrafts = ref<Record<string, string>>({})
const teamNameErrors = ref<Record<string, string>>({})
const teamNameInputs = new Map<string, HTMLInputElement>()
const editTeamButtons = new Map<string, HTMLButtonElement>()

const setTeamNameInput = (element: unknown, id: string) => {
  if (element instanceof HTMLInputElement) teamNameInputs.set(id, element)
  else teamNameInputs.delete(id)
}

const setEditTeamButton = (element: unknown, id: string) => {
  if (element instanceof HTMLButtonElement) editTeamButtons.set(id, element)
  else editTeamButtons.delete(id)
}

const startEditingTeamName = async (group: GroupEntry) => {
  teamNameDrafts.value[group.id] = group.name
  await nextTick()
  teamNameInputs.get(group.id)?.focus()
}

const closeTeamNameEditor = async (group: GroupEntry) => {
  delete teamNameDrafts.value[group.id]
  delete teamNameErrors.value[group.id]
  if (playerValidationMessage.value === 'Save or cancel the team name edits before starting.' ||
      playerValidationMessage.value === 'Return to Team Assignments to save or cancel the team name edits.') {
    playerValidationMessage.value = ''
  }
  await nextTick()
  editTeamButtons.get(group.id)?.focus()
}

const saveTeamName = (group: GroupEntry) => {
  const name = teamNameDrafts.value[group.id]?.trim()
  if (!name) {
    teamNameErrors.value[group.id] = 'Enter a team name.'
    return
  }
  group.name = capitalizeName(name)
  void closeTeamNameEditor(group)
}

const addGroupSlot = () => {
  const nextId = `g_${Date.now()}_${groupEntries.value.length}`
  groupEntries.value.push({ id: nextId, name: `Team ${groupEntries.value.length + 1}`, players: ['', ''] })
}
const resizeGroups = (count: number) => {
  while (groupEntries.value.length < count) addGroupSlot()
  while (groupEntries.value.length > count) {
    const removed = groupEntries.value.pop()
    if (removed) {
      delete teamNameDrafts.value[removed.id]
      delete teamNameErrors.value[removed.id]
    }
  }
}

const updateGroupCount = (event: Event) => {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isInteger(value) || value < 2) {
    groupValidationMessage.value = 'A team game needs at least two teams.'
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

const canAddNamedPlayers = computed(() => {
  return effectiveMaxPlayers.value === null || countEnteredPlayers() < effectiveMaxPlayers.value
})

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
  flatTeamIds.value.push(null)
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
  flatTeamIds.value.splice(index, 1)
  playerValidationMessage.value = ''
  void nextTick(() => startScoringButton.value?.focus())
}

const removeEmptyFlatPlayers = () => {
  const retained = flatPlayers.value.map((name, index) => ({ name, teamId: flatTeamIds.value[index] ?? null }))
    .filter(player => player.name.trim())
  flatPlayers.value = retained.map(player => player.name)
  flatTeamIds.value = retained.map(player => player.teamId)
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
  if (props.initialSetup) {
    const { config, playerNames, structuredGroups } = props.initialSetup
    scoringType.value = config.groupingStyle === 'single_person_scoring' && config.reportingMode === 'individual_inputs'
      ? 'individual' : 'group'
    pointCapture.value = config.reportingMode
    seatingArrangement.value = config.groupingStyle === 'block_seats' ? 'block' : 'alternating'
    winCondition.value = config.winCondition
    totalRounds.value = config.totalRounds
    useQuickFill.value = config.useQuickFill
    quickFillAmount.value = config.quickFillAmount
    maxPlayers.value = config.maxPlayers ?? null
    allowDropIns.value = config.allowDropIns !== false
    flatPlayers.value = [...playerNames]
    flatTeamIds.value = playerNames.map((_, index) => props.initialSetup?.assignedTeamIds?.[index] ?? null)
    if (structuredGroups) {
      groupCount.value = Math.max(config.totalGroups ?? 0, structuredGroups.length)
      groupEntries.value = structuredGroups.map((group, index) => ({
        id: `g${index + 1}`,
        name: group.name,
        players: [...group.players]
      }))
    } else {
      groupCount.value = config.totalGroups ?? 2
      resizeGroups(groupCount.value)
    }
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

const hasRestoredAlternatingTeams = computed(() =>
  scoringType.value === 'group' && pointCapture.value === 'individual_inputs' &&
  seatingArrangement.value === 'alternating' && Boolean(props.initialSetup?.assignedTeamIds) &&
  groupCount.value === (props.initialSetup?.config.totalGroups ?? 2)
)

const hasMultipleAssignedTeams = () => {
  const teams = flatPlayers.value.map((name, index) => ({ name, teamId: flatTeamIds.value[index] }))
    .filter(player => player.name.trim())
    .map((player, index) => player.teamId != null && player.teamId >= 1 && player.teamId <= groupCount.value
      ? player.teamId : (index % groupCount.value) + 1)
  return new Set(teams).size >= 2
}

const isFormValid = computed(() => {
  if (!Number.isInteger(totalRounds.value) || totalRounds.value < 1) return false
  const playerCount = countEnteredPlayers()
  if (playerCount < 2 || (effectiveMaxPlayers.value !== null && countPlayerInputSlots() > effectiveMaxPlayers.value)) return false
  if (useNestedGroupInputs.value) {
    const validGroups = groupEntries.value.filter(g => g.players.some(p => p.trim() !== ''))
    return validGroups.length >= 2
  }
  if (hasRestoredAlternatingTeams.value && !hasMultipleAssignedTeams()) return false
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
  if (Object.keys(teamNameDrafts.value).length > 0) {
    playerValidationMessage.value = useNestedGroupInputs.value
      ? 'Save or cancel the team name edits before starting.'
      : 'Return to Team Assignments to save or cancel the team name edits.'
    return
  }
  if (effectiveMaxPlayers.value !== null && countPlayerInputSlots() > effectiveMaxPlayers.value) {
    playerValidationMessage.value = 'Max players added'
    return
  }

  if (!isFormValid.value) {
    const playerCount = countEnteredPlayers()
    if (useNestedGroupInputs.value && groupEntries.value.filter(group => group.players.some(name => name.trim())).length < 2) {
      playerValidationMessage.value = 'Add players to at least two teams.'
      return
    }
    if (hasRestoredAlternatingTeams.value && !hasMultipleAssignedTeams()) {
      playerValidationMessage.value = 'Add players to at least two teams.'
      return
    }
    if (scoringType.value === 'group' && groupCount.value < 2) {
      groupValidationMessage.value = 'A team game needs at least two teams.'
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

  const retained = flatPlayers.value.map((name, index) => ({
    name: capitalizeName(name.trim()),
    teamId: flatTeamIds.value[index] ?? null
  })).filter(player => player.name)
  flatPlayers.value = retained.map(player => player.name)
  flatTeamIds.value = retained.map(player => player.teamId)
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
    allowDropIns: allowDropIns.value,
    useQuickFill: useQuickFill.value,
    quickFillAmount: quickFillAmount.value
  }

  emit('complete', {
    config: finalConfig,
    playerNames: finalNames,
    structuredGroups: useNestedGroupInputs.value ? groupEntries.value : undefined,
    assignedTeamIds: hasRestoredAlternatingTeams.value ? [...flatTeamIds.value] : undefined
  })
}
</script>

<template>
  <div class="w-full bg-slate-800/90 border border-slate-700/50 rounded-2xl p-5 shadow-xl max-w-md mx-auto select-none">

    <div class="flex items-center justify-between mb-4 border-b border-slate-700/40 pb-2">
      <h3 class="text-app-section-heading font-black text-slate-300 uppercase tracking-wider">Score Page Setup</h3>
    </div>

    <form autocomplete="off" @submit.prevent="handleSubmit" class="space-y-5">

      <!-- QUESTION 1: Scoring Type Framework -->
      <div v-if="!isSettingHidden('scoringFramework')" class="space-y-1.5">
        <label class="block text-app-label font-black text-slate-400 uppercase tracking-wider">Scoring Framework</label>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            @click="selectScoringType('individual')"
            :class="['py-2 rounded-xl text-app-control font-bold border transition-colors', scoringType === 'individual' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-500']"
          >
            INDIVIDUAL SCORING
          </button>
          <button
            type="button"
            @click="selectScoringType('group')"
            :class="['py-2 rounded-xl text-app-control font-bold border transition-colors', scoringType === 'group' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-500']"
          >
            TEAM SCORING
          </button>
        </div>
      </div>

      <!-- 👥 NESTED GROUP SETTINGS CONTAINER (Styled as a Fieldset with Legend Border) -->
      <fieldset
        v-if="scoringType === 'group' && (showPointCaptureQuestion || showSeatingQuestion)"
        class="bg-slate-900/40 border border-slate-700/60 rounded-xl px-3.5 pb-4 pt-1 space-y-4 animate-fade-in"
      >
        <legend class="px-1.5 text-app-label font-black text-slate-400 uppercase tracking-wider flex items-center space-x-1">
          <span>Team Rule Fine-Tuning</span>
        </legend>

        <!-- QUESTION 2: Point Capture Method (Conditional Group Trigger) -->
        <div v-if="showPointCaptureQuestion && !isSettingHidden('pointCapture')" class="space-y-1.5 pt-1">
          <label class="block text-app-label font-black text-slate-400 uppercase tracking-wider">Point Capture Strategy</label>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              @click="pointCapture = 'individual_inputs'"
              :class="['py-2 rounded-xl text-app-control font-bold border transition-colors', pointCapture === 'individual_inputs' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-400']"
            >
              INDIVIDUALLY CAPTURED
            </button>
            <button
              type="button"
              @click="pointCapture = 'shared_team_input'"
              :class="['py-2 rounded-xl text-app-control font-bold border transition-colors', pointCapture === 'shared_team_input' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-400']"
            >
              SINGLE TEAM INPUT
            </button>
          </div>
        </div>

        <label class="block w-full space-y-1.5">
          <span class="block text-app-label font-black text-slate-400 uppercase tracking-wider">Number of Teams</span>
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
            class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-app-control font-bold text-white focus:outline-none focus:border-purple-500"
          />
          <p v-if="groupValidationMessage" class="text-app-supporting font-bold text-rose-400" role="alert">{{ groupValidationMessage }}</p>
        </label>

        <!-- QUESTION 3: Seating Configuration (Conditional Arrangement Trigger) -->
        <div v-if="showSeatingQuestion && !isSettingHidden('seatingArrangement')" class="space-y-1.5 pt-1">
          <label class="block text-app-label font-black text-slate-400 uppercase tracking-wider">Seating Arrangement</label>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              @click="seatingArrangement = 'alternating'"
              :class="['py-2 rounded-xl text-app-control font-bold border transition-colors', seatingArrangement === 'alternating' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-400']"
            >
              ALTERNATING SEATS
            </button>
            <button
              type="button"
              @click="seatingArrangement = 'block'"
              :class="['py-2 rounded-xl text-app-control font-bold border transition-colors', seatingArrangement === 'block' ? 'bg-purple-600 border-purple-400 text-white font-black' : 'bg-slate-900 border-slate-700 text-slate-400']"
            >
              SITTING TOGETHER (BLOCK)
            </button>
          </div>
        </div>
      </fieldset>

            <!-- 🎮 NEW SECTION: ROUNDS & MAX PLAYERS CONTAINER (Styled as a Fieldset with Legend Border) -->
      <fieldset class="rounded-xl border border-slate-700/60 bg-slate-900/30 px-3.5 pb-4 pt-1">
        <legend class="px-1.5 text-app-label font-black text-slate-400 uppercase tracking-wider flex items-center space-x-1">
          <span>{{ selectedPreset && isSettingHidden('roundCount') ? 'Game Options' : 'Rounds & MaxPlayers' }}</span>
        </legend>

        <div v-if="!isSettingHidden('roundCount') || !selectedPreset" class="grid grid-cols-2 gap-3 mt-1">
          <label v-if="!isSettingHidden('roundCount')" class="space-y-1.5">
            <span class="block text-app-label font-black text-slate-400 uppercase tracking-wider">Rounds</span>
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
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-app-control font-bold text-white focus:outline-none focus:border-purple-500"
            />
            <p v-if="roundsValidationMessage" class="text-app-supporting font-bold text-rose-400" role="alert">{{ roundsValidationMessage }}</p>
          </label>
          <label v-if="!selectedPreset" class="space-y-1.5">
            <span class="block text-app-label font-black text-slate-400 uppercase tracking-wider">
              Max Players <span class="text-app-caption font-medium normal-case tracking-normal text-slate-500">(Optional)</span>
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
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-app-control font-bold text-white focus:outline-none focus:border-purple-500 placeholder-slate-600"
            />
            <p v-if="maxPlayersValidationMessage" class="text-app-supporting font-bold text-rose-400" role="alert">{{ maxPlayersValidationMessage }}</p>
          </label>
        </div>
        <label class="mt-3 flex items-start gap-2 text-app-label font-bold text-slate-200">
          <input v-model="allowDropIns" type="checkbox" aria-label="Allow Drop-Ins" aria-describedby="drop-ins-tip" class="mt-0.5 h-4 w-4 accent-purple-500" />
          <span>
            <span class="block">Allow Drop-Ins</span>
            <span id="drop-ins-tip" class="mt-1 block text-app-supporting font-normal text-slate-400">Allow players to join after the game starts.</span>
          </span>
        </label>
        <p v-if="scoringType === 'group' && pointCapture === 'individual_inputs' && seatingArrangement === 'alternating' && allowDropIns" class="mt-2 text-app-supporting text-slate-400">
          Choose a team and seat for each drop-in; seating may no longer alternate.
        </p>
      </fieldset>

      <!-- Win Condition Core Target Option Panel Card -->
      <fieldset v-if="!isSettingHidden('winCondition')" class="w-full rounded-xl border border-slate-700/60 bg-slate-900/30 px-3.5 py-2.5">
        <legend class="px-1.5 text-app-label font-black text-slate-400 uppercase tracking-wider">Winning Score</legend>
        <div class="flex flex-col">
          <label class="flex items-center gap-2 py-1 text-app-label font-bold text-slate-200 cursor-pointer">
            <input v-model="winCondition" type="radio" value="highest_wins" class="accent-purple-500" />
            Highest
          </label>
          <label class="flex items-center gap-2 py-1 text-app-label font-bold text-slate-200 cursor-pointer">
            <input v-model="winCondition" type="radio" value="lowest_wins" class="accent-purple-500" />
            Lowest
          </label>
        </div>
      </fieldset>

      <!-- Swipe Winner Quick Fill Option Panel -->
      <fieldset v-if="props.mode === 'swipe'" class="rounded-xl border border-teal-500/20 bg-slate-900/50 px-3.5 pb-3 pt-1 space-y-2.5">
        <legend class="px-1.5 text-app-label font-black text-slate-400 uppercase tracking-wider">Winner Quickfill Value</legend>
        <div class="grid grid-cols-2 gap-3">
          <button type="button" @click="quickFillAmount = 0" :class="['py-2 rounded-xl text-app-control font-black border tracking-wider transition-all', quickFillAmount === 0 ? 'bg-gradient-to-br from-teal-500 to-emerald-600 border-teal-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-400']">0 PTS</button>
          <button type="button" @click="quickFillAmount = -10" :class="['py-2 rounded-xl text-app-control font-black border tracking-wider transition-all', quickFillAmount === -10 ? 'bg-gradient-to-br from-teal-500 to-emerald-600 border-teal-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-400']">-10 PTS</button>
        </div>
      </fieldset>

      <!-- PLAYER ENTRY MATRIX LAYER -->
      <fieldset class="rounded-xl border border-slate-700/60 bg-slate-900/30 px-3.5 pb-4 pt-1 space-y-3.5">
        <legend class="px-1.5 text-app-label font-black text-slate-400 uppercase tracking-wider">
          Players <span v-if="effectiveMaxPlayers !== null" class="text-app-caption font-medium normal-case tracking-normal text-slate-500">(max {{ effectiveMaxPlayers }})</span>
        </legend>

        <!-- VARIANT 1: Nested Team Group Cards Box Layout -->
        <div v-if="useNestedGroupInputs" class="space-y-4">
          <div class="flex justify-between items-center pl-0.5">
            <span class="text-app-label font-black text-slate-400 uppercase tracking-wider">Team Assignments</span>
          </div>

          <div
            v-for="(group, gIdx) in groupEntries"
            :key="group.id"
            class="bg-slate-900/50 border border-purple-500/10 rounded-xl p-3.5 space-y-3 transition-colors shadow-inner"
          >
            <div class="flex justify-between items-center border-b border-slate-700/40 pb-1.5">
              <div class="flex items-center space-x-1.5 w-full">
                <span class="text-xs text-purple-400/80">📋</span>
                <template v-if="teamNameDrafts[group.id] !== undefined">
                  <input
                    v-model="teamNameDrafts[group.id]"
                    :ref="element => setTeamNameInput(element, group.id)"
                    :aria-label="`Team name for ${group.name}`"
                    :aria-invalid="Boolean(teamNameErrors[group.id])"
                    :aria-describedby="teamNameErrors[group.id] ? `team-name-error-${group.id}` : undefined"
                    type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false"
                    class="min-w-0 flex-1 rounded border border-purple-500 bg-slate-800 px-2 py-1 text-app-control font-black text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                    @input="delete teamNameErrors[group.id]"
                    @keydown.enter.prevent="saveTeamName(group)"
                    @keydown.esc.prevent.stop="closeTeamNameEditor(group)"
                  />
                  <button type="button" :aria-label="`Save name for ${group.name}`" class="px-1 text-app-control font-bold text-teal-300 hover:text-teal-200" @click="saveTeamName(group)">Save</button>
                  <button type="button" :aria-label="`Cancel editing ${group.name}`" class="px-1 text-app-control font-bold text-slate-400 hover:text-white" @click="closeTeamNameEditor(group)">Cancel</button>
                </template>
                <template v-else>
                  <span class="min-w-0 flex-1 truncate text-app-label font-black uppercase tracking-wide text-purple-400" :title="group.name">{{ group.name }}</span>
                  <button
                    :ref="element => setEditTeamButton(element, group.id)"
                    type="button" :aria-label="`Edit ${group.name} name`" :title="`Edit ${group.name} name`"
                    class="shrink-0 rounded p-1 text-purple-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-400"
                    @click="startEditingTeamName(group)"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-4 w-4"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>
                  </button>
                </template>
              </div>
            </div>
            <p v-if="teamNameErrors[group.id]" :id="`team-name-error-${group.id}`" role="alert" class="text-app-supporting font-bold text-rose-400">{{ teamNameErrors[group.id] }}</p>

            <div v-for="(_, pIdx) in group.players" :key="pIdx" class="flex items-center space-x-2">
              <input v-model="group.players[pIdx]" type="text" enterkeyhint="next" placeholder="Player Name" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" @blur="capitalizeGroupedPlayer(gIdx, pIdx)" class="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-app-control text-white focus:outline-none placeholder-slate-600 font-bold" />
              <button v-if="group.players.length > 1" type="button" @click="removePlayerFromGroup(gIdx, pIdx)" class="text-slate-500 hover:text-rose-400 text-xs px-1">✕</button>
            </div>

            <div class="pt-0.5">
              <button v-if="canAddNamedPlayers" type="button" @click="addPlayerToGroup(gIdx)" class="text-app-control text-slate-400 hover:text-slate-300 font-bold uppercase tracking-widest pt-1">+ Add Player to Team</button>
            </div>
          </div>
        </div>

        <div v-else class="space-y-2.5">
          <div class="flex justify-between items-center px-0.5">
            <span class="text-app-label font-black text-slate-400 uppercase tracking-wider">Seating Order (Clockwise)</span>
          </div>
          <div v-for="(_, index) in flatPlayers" :key="index" class="flex flex-wrap items-center gap-2">
            <span class="text-app-label font-mono text-slate-500 font-bold min-w-[10ch] shrink-0 whitespace-nowrap pl-1">Player {{ index + 1 }}</span>
            <input v-model="flatPlayers[index]" :ref="element => setFlatPlayerInputRef(element, index)" type="text" enterkeyhint="next" placeholder="Player Name" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" @blur="capitalizeFlatPlayer(index)" @keydown="handleFlatPlayerKeydown($event, index)" class="min-w-0 flex-[1_1_6rem] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-app-control font-bold text-white focus:outline-none placeholder-slate-600" />
            <button type="button" @keydown="handleFlatPlayerRemoveKeydown($event, index)" @click="removeFlatPlayer(index)" class="shrink-0 text-slate-500 hover:text-rose-400 text-xs px-1">✕</button>
          </div>
          <button v-if="canAddNamedPlayers" type="button" @click="addFlatPlayerAndFocus" class="text-app-control text-blue-400 font-extrabold hover:text-blue-300 uppercase tracking-wide cursor-pointer">+ Add Player</button>
        </div>
        <p v-if="playerValidationMessage" class="text-app-supporting font-bold text-rose-400" role="alert">
          {{ playerValidationMessage }}
        </p>
      </fieldset>

      <div class="pt-3 flex flex-col gap-2">
        <button
          ref="startScoringButton"
          type="submit"
          :class="['w-full font-black text-app-control py-4 rounded-xl shadow-lg transition-all tracking-wider uppercase border', isFormValid ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-blue-400/20 text-white cursor-pointer active:scale-98 shadow-blue-950/40' : 'bg-slate-800 border-slate-700 text-slate-500']"
        >
          START SCORING ➔
        </button>
        <button type="button" @click="emit('cancel')" class="w-full text-app-control font-bold text-slate-500 hover:text-slate-400 transition-colors uppercase tracking-wider py-1.5">Cancel</button>
      </div>

    </form>
  </div>
</template>
