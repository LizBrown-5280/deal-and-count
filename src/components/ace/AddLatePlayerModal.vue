<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ConfirmationModal from '@/components/ConfirmationModal.vue'
import type { PlayerPosition, PlayerUpdatePosition } from '@/stores/gameSession'

interface PlayerOption {
  seatIndex: number
  playerName: string
}

const props = withDefaults(defineProps<{
  modelValue: boolean
  players: PlayerOption[]
  isGroupMode: boolean
  allowGroupPosition?: boolean
  sharedTeamInput?: boolean
  groupNames?: string[]
  previousRoundCount?: number
  mode?: 'add' | 'update' | 'view'
  selectedPlayer?: PlayerOption | null
}>(), {
  mode: 'add',
  selectedPlayer: null,
  previousRoundCount: 0
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'add', payload: {
    playerName: string
    afterSeatIndex: PlayerPosition
    joinCurrentRound: boolean
    previousScoreMode: 'blank' | 'average'
    groupIndex: number | null
  }): void
  (event: 'update-player', payload: {
    seatIndex: number
    playerName: string
    position: PlayerUpdatePosition
  }): void
  (event: 'delete-player', seatIndex: number): void
}>()

const playerName = ref('')
const position = ref<PlayerUpdatePosition>(null)
const joinCurrentRound = ref(true)
const previousScoreMode = ref<'blank' | 'average'>('blank')
const groupIndex = ref<number | null>(null)
const errorMessage = ref('')
const isDeleteConfirmationVisible = ref(false)

const capitalizeName = (value: string) => value.replace(/(^|\s|-)[a-z]/g, match => match.toUpperCase())

const afterOptions = computed(() => props.players.filter(player =>
  props.mode === 'add' || player.seatIndex !== props.selectedPlayer?.seatIndex
))

watch(() => props.modelValue, isOpen => {
  if (!isOpen) return
  playerName.value = props.mode === 'add' ? '' : props.selectedPlayer?.playerName ?? ''
  position.value = props.mode === 'add' ? null : 'unchanged'
  joinCurrentRound.value = true
  previousScoreMode.value = 'blank'
  groupIndex.value = null
  errorMessage.value = ''
})

const close = () => {
  emit('update:modelValue', false)
  errorMessage.value = ''
}

const submit = () => {
  if (props.mode === 'view') return
  const trimmedName = playerName.value.trim()
  if (!trimmedName) {
    errorMessage.value = 'Enter a player name.'
    return
  }
  if (props.mode === 'update') {
    if (!props.selectedPlayer) {
      errorMessage.value = 'This player is no longer available.'
      return
    }
    emit('update-player', {
      seatIndex: props.selectedPlayer.seatIndex,
      playerName: trimmedName,
      position: position.value
    })
    close()
    return
  }
  if (props.isGroupMode && groupIndex.value === null) {
    errorMessage.value = 'Choose a team.'
    return
  }
  if (!props.isGroupMode && previousScoreMode.value === 'average' && props.previousRoundCount === 0) {
    errorMessage.value = 'Average scores are available after the first round.'
    return
  }

  emit('add', {
    playerName: trimmedName,
    afterSeatIndex: (props.isGroupMode && !props.allowGroupPosition) || position.value === 'unchanged' ? null : position.value,
    joinCurrentRound: joinCurrentRound.value,
    previousScoreMode: props.isGroupMode ? 'blank' : previousScoreMode.value,
    groupIndex: props.isGroupMode ? groupIndex.value : null
  })
  playerName.value = ''
  close()
}

const requestDelete = () => {
  if (!props.selectedPlayer) {
    errorMessage.value = 'This player is no longer available.'
    return
  }
  if (props.players.length <= 2) {
    errorMessage.value = 'At least two players must remain.'
    return
  }
  errorMessage.value = ''
  isDeleteConfirmationVisible.value = true
}

const confirmDelete = (choice: 'confirm' | 'cancel') => {
  if (choice !== 'confirm') return
  if (!props.selectedPlayer) {
    errorMessage.value = 'This player is no longer available.'
    return
  }
  emit('delete-player', props.selectedPlayer.seatIndex)
  close()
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
      <section class="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-800 p-6 text-slate-100 shadow-2xl" role="dialog" aria-modal="true" :aria-label="mode === 'add' ? 'Add player' : mode === 'update' ? 'Player update' : 'Player details'">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-app-caption font-black uppercase tracking-widest text-teal-400">Score page update</p>
            <h2 class="mt-1 text-app-section-heading font-black text-white">{{ mode === 'add' ? 'Add Player' : mode === 'update' ? 'Player Update' : 'Player Details' }}</h2>
          </div>
          <button type="button" class="text-slate-400 hover:text-white" aria-label="Close player dialog" @click="close">✕</button>
        </div>

        <p v-if="mode === 'add'" class="mt-3 text-app-supporting leading-relaxed text-slate-400">
          {{ sharedTeamInput ? 'The player will be added to the team roster. Team scores will stay the same.' : 'The new row will appear on the scorepad. Any previous scores can be entered there after adding the player.' }}
        </p>
        <p v-else class="mt-3 break-words text-app-body font-bold text-slate-200">{{ selectedPlayer?.playerName }}</p>

        <div v-if="mode !== 'view'" class="mt-5 space-y-4">
          <label class="block space-y-1.5">
            <span class="text-app-label font-black uppercase tracking-wider text-slate-400">Player name</span>
            <input v-model="playerName" autofocus type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" @blur="playerName = capitalizeName(playerName)" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-app-control font-bold text-white outline-none focus:border-teal-500" placeholder="Enter a name" @keyup.enter="submit" />
          </label>

          <label v-if="!isGroupMode || (mode === 'add' && allowGroupPosition)" class="block space-y-1.5">
            <span class="text-app-label font-black uppercase tracking-wider text-slate-400">{{ mode === 'add' ? 'Add after' : 'Move player' }}</span>
            <select v-model="position" autocomplete="off" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-app-control font-bold text-white outline-none focus:border-teal-500">
              <option v-if="mode === 'update'" value="unchanged">Keep current position</option>
              <option value="first">First player</option>
              <option :value="null">Last player</option>
              <option v-for="player in afterOptions" :key="player.seatIndex" :value="player.seatIndex">After {{ player.playerName }}</option>
            </select>
          </label>

          <label v-if="mode === 'add' && isGroupMode" class="block space-y-1.5">
            <span class="text-app-label font-black uppercase tracking-wider text-slate-400">Add to team</span>
            <select v-model="groupIndex" autocomplete="off" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-app-control font-bold text-white outline-none focus:border-teal-500">
              <option :value="null">Choose a team</option>
              <option v-for="(groupName, index) in groupNames" :key="groupName" :value="index">{{ groupName }}</option>
            </select>
          </label>

          <label v-if="mode === 'add' && !sharedTeamInput" class="flex items-center justify-between gap-4 rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-app-supporting font-bold text-slate-200">
            <span>Playing this round?</span>
            <input v-model="joinCurrentRound" type="checkbox" autocomplete="off" class="h-4 w-4 accent-teal-500" />
          </label>

          <fieldset v-if="mode === 'add' && !isGroupMode" class="rounded-xl border border-slate-700 bg-slate-900/40 px-3 py-2">
            <legend class="px-1 text-app-label font-black uppercase tracking-wider text-slate-400">Previous scores</legend>
            <label class="flex items-center gap-2 py-1 text-app-supporting font-bold text-slate-200"><input v-model="previousScoreMode" type="radio" value="blank" autocomplete="off" class="accent-teal-500" /> Leave blank</label>
            <label class="flex items-center gap-2 py-1 text-app-supporting font-bold text-slate-200"><input v-model="previousScoreMode" type="radio" value="average" autocomplete="off" class="accent-teal-500" /> Fill with average scores</label>
            <p v-if="previousScoreMode === 'average'" class="pt-1 text-app-supporting text-slate-400">The rounded average total is spread across previous rounds.</p>
          </fieldset>
        </div>

        <p v-if="errorMessage" class="mt-3 text-app-supporting font-bold text-rose-400" role="alert">{{ errorMessage }}</p>

        <div class="mt-6 flex flex-wrap justify-end gap-3">
          <button v-if="mode === 'update'" type="button" class="rounded-xl border border-rose-500/50 bg-rose-950/40 px-4 py-3 text-app-control font-black uppercase tracking-wider text-rose-300 hover:bg-rose-900/60" @click="requestDelete">Delete Player</button>
          <button type="button" class="rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-app-control font-black uppercase tracking-wider text-slate-200 hover:bg-slate-700" @click="close">{{ mode === 'view' ? 'Close' : 'Cancel' }}</button>
          <button v-if="mode !== 'view'" type="button" class="rounded-xl bg-teal-500 px-4 py-3 text-app-control font-black uppercase tracking-wider text-white hover:bg-teal-400" @click="submit">{{ mode === 'add' ? 'Add Player' : 'Update Player' }}</button>
        </div>
      </section>
    </div>
  </Teleport>
  <ConfirmationModal
    v-model="isDeleteConfirmationVisible"
    title="Delete this player?"
    :message="`Remove ${selectedPlayer?.playerName ?? 'this player'} and all of their scores from this score page? This cannot be undone.`"
    confirm-label="Delete Player"
    @choice="confirmDelete"
  />
</template>
