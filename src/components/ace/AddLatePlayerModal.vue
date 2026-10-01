<script setup lang="ts">
import { computed, ref } from 'vue'

interface PlayerOption {
  seatIndex: number
  playerName: string
}

const props = defineProps<{
  modelValue: boolean
  players: PlayerOption[]
  isGroupMode: boolean
  groupNames?: string[]
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'add', payload: {
    playerName: string
    afterSeatIndex: number | null
    joinCurrentRound: boolean
    previousScoreMode: 'blank' | 'median'
    groupIndex: number | null
  }): void
}>()

const playerName = ref('')
const afterSeatIndex = ref<number | null>(null)
const joinCurrentRound = ref(true)
const previousScoreMode = ref<'blank' | 'median'>('blank')
const groupIndex = ref<number | null>(null)
const errorMessage = ref('')

const capitalizeName = (value: string) => value.replace(/(^|\s|-)[a-z]/g, match => match.toUpperCase())

const afterOptions = computed(() => props.players)

const close = () => {
  emit('update:modelValue', false)
  errorMessage.value = ''
}

const submit = () => {
  const trimmedName = playerName.value.trim()
  if (!trimmedName) {
    errorMessage.value = 'Enter a player name.'
    return
  }
  if (props.isGroupMode && groupIndex.value === null) {
    errorMessage.value = 'Choose a group.'
    return
  }

  emit('add', {
    playerName: trimmedName,
    afterSeatIndex: props.isGroupMode ? null : afterSeatIndex.value,
    joinCurrentRound: joinCurrentRound.value,
    previousScoreMode: props.isGroupMode ? 'blank' : previousScoreMode.value,
    groupIndex: props.isGroupMode ? groupIndex.value : null
  })
  playerName.value = ''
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
      <section class="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-800 p-6 text-slate-100 shadow-2xl" role="dialog" aria-modal="true" aria-label="Add player">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-teal-400">Score page update</p>
            <h2 class="mt-1 text-xl font-black text-white">Add Player</h2>
          </div>
          <button type="button" class="text-slate-400 hover:text-white" aria-label="Close add player dialog" @click="close">✕</button>
        </div>

        <p class="mt-3 text-xs leading-relaxed text-slate-400">The new row will appear on the scorepad. Any previous scores can be entered there after adding the player.</p>

        <div class="mt-5 space-y-4">
          <label class="block space-y-1.5">
            <span class="text-xs font-black uppercase tracking-wider text-slate-400">Player name</span>
            <input v-model="playerName" autofocus type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" @blur="playerName = capitalizeName(playerName)" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-sm font-bold text-white outline-none focus:border-teal-500" placeholder="Enter a name" @keyup.enter="submit" />
          </label>

          <label v-if="!isGroupMode" class="block space-y-1.5">
            <span class="text-xs font-black uppercase tracking-wider text-slate-400">Add after</span>
            <select v-model="afterSeatIndex" autocomplete="off" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-sm font-bold text-white outline-none focus:border-teal-500">
              <option :value="null">Last player</option>
              <option v-for="player in afterOptions" :key="player.seatIndex" :value="player.seatIndex">{{ player.playerName }}</option>
            </select>
          </label>

          <label v-if="isGroupMode" class="block space-y-1.5">
            <span class="text-xs font-black uppercase tracking-wider text-slate-400">Add to group</span>
            <select v-model="groupIndex" autocomplete="off" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-sm font-bold text-white outline-none focus:border-teal-500">
              <option :value="null">Choose a group</option>
              <option v-for="(groupName, index) in groupNames" :key="groupName" :value="index">{{ groupName }}</option>
            </select>
          </label>

          <label class="flex items-center justify-between gap-4 rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-xs font-bold text-slate-200">
            <span>Playing this round?</span>
            <input v-model="joinCurrentRound" type="checkbox" autocomplete="off" class="h-4 w-4 accent-teal-500" />
          </label>

          <fieldset v-if="!isGroupMode" class="rounded-xl border border-slate-700 bg-slate-900/40 px-3 py-2">
            <legend class="px-1 text-xs font-black uppercase tracking-wider text-slate-400">Previous scores</legend>
            <label class="flex items-center gap-2 py-1 text-xs font-bold text-slate-200"><input v-model="previousScoreMode" type="radio" value="blank" autocomplete="off" class="accent-teal-500" /> Leave blank</label>
            <label class="flex items-center gap-2 py-1 text-xs font-bold text-slate-200"><input v-model="previousScoreMode" type="radio" value="median" autocomplete="off" class="accent-teal-500" /> Fill with median</label>
          </fieldset>
        </div>

        <p v-if="errorMessage" class="mt-3 text-xs font-bold text-rose-400" role="alert">{{ errorMessage }}</p>

        <div class="mt-6 flex justify-end gap-3">
          <button type="button" class="rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-200 hover:bg-slate-700" @click="close">Cancel</button>
          <button type="button" class="rounded-xl bg-teal-500 px-4 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-teal-400" @click="submit">Add Player</button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
