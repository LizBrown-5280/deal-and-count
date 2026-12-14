<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CanastaSessionType, CanastaSetup } from '@/types/canasta'

interface PlayerDraft {
  id: number
  name: string
  team: 'teamWe' | 'teamThey'
}

const props = defineProps<{ initialSetup?: CanastaSetup | null }>()

const emit = defineEmits<{
  (event: 'complete', payload: { sessionType: CanastaSessionType; players: PlayerDraft[]; starterPlayerId: number }): void
  (event: 'cancel'): void
}>()

const playerCount = ref<4 | 6>(props.initialSetup?.players.length === 6 ? 6 : 4)
const sessionType = ref<CanastaSessionType>(props.initialSetup?.sessionType ?? 'bothTeams')
const starterPlayerId = ref(props.initialSetup?.starterPlayerId ?? 1)
const players = ref<PlayerDraft[]>(props.initialSetup
  ? props.initialSetup.players.map(player => ({ ...player }))
  : createPlayers(4))
const errorMessage = ref('')

function createPlayers(count: 4 | 6): PlayerDraft[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: '',
    team: index % 2 === 0 ? 'teamWe' : 'teamThey',
  }))
}

const sessionTypeOptions = [
  { value: 'bothTeams' as const, label: 'Both Teams', description: 'Track detailed scoring for both teams.' },
  { value: 'myTeamOnly' as const, label: 'My Team Only', description: "Track our details and their total only." },
  { value: 'totalScoresOnly' as const, label: 'Totals Only', description: 'Enter one total per team for each round.' },
]

const groups = computed(() => ({
  teamWe: players.value.filter(player => player.team === 'teamWe'),
  teamThey: players.value.filter(player => player.team === 'teamThey'),
}))

const changePlayerCount = (count: 4 | 6) => {
  playerCount.value = count
  players.value = createPlayers(count)
  starterPlayerId.value = 1
  errorMessage.value = ''
}

const submit = () => {
  if (players.value.some(player => !player.name.trim())) {
    errorMessage.value = 'Enter a name for every player.'
    return
  }

  emit('complete', {
    sessionType: sessionType.value,
    players: players.value.map(player => ({ ...player, name: player.name.trim() })),
    starterPlayerId: starterPlayerId.value,
  })
}
</script>

<template>
  <section class="w-full max-w-2xl rounded-2xl border border-slate-800/80 bg-slate-900/80 p-5 text-slate-100 shadow-2xl backdrop-blur-md">
    <header class="relative overflow-hidden border-b border-slate-800/60 pb-4">
      <div class="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />
      <p class="text-app-caption font-black uppercase tracking-[0.28em] text-purple-400">Score Tracker</p>
      <h1 class="mt-1 text-app-page-title font-black tracking-wide text-white">Canasta Pad Setup</h1>
      <p class="mt-1 text-app-supporting italic leading-relaxed text-slate-500">Set the table before the first deal.</p>
    </header>

    <form class="mt-5 space-y-4" @submit.prevent="submit">
      <fieldset class="rounded-xl border border-slate-700/60 bg-slate-950/30 px-3.5 pb-4 pt-1">
        <legend class="px-1.5 text-app-label font-black uppercase tracking-wider text-slate-400">Players</legend>
        <p class="mt-2 text-app-caption font-bold uppercase tracking-wider text-slate-500">Alternating seats: We, Them, We, Them</p>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <button type="button" :class="['rounded-xl border py-2.5 text-app-control font-black uppercase tracking-wider transition-all', playerCount === 4 ? 'border-purple-400 bg-purple-600 text-white shadow' : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-600']" @click="changePlayerCount(4)">4 Players</button>
          <button type="button" :class="['rounded-xl border py-2.5 text-app-control font-black uppercase tracking-wider transition-all', playerCount === 6 ? 'border-purple-400 bg-purple-600 text-white shadow' : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-600']" @click="changePlayerCount(6)">6 Players</button>
        </div>
      </fieldset>

      <fieldset class="rounded-xl border border-slate-700/60 bg-slate-950/30 px-3.5 pb-4 pt-1">
        <legend class="px-1.5 text-app-label font-black uppercase tracking-wider text-slate-400">Team Seating</legend>
        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <div class="rounded-xl border border-purple-500/20 bg-purple-950/20 p-3">
            <h2 class="text-app-label font-black uppercase tracking-wider text-purple-300">We</h2>
            <div class="mt-2 space-y-2">
              <input v-for="player in groups.teamWe" :key="player.id" v-model="player.name" :aria-label="`We player ${player.id}`" type="text" enterkeyhint="next" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" placeholder="Player name" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-app-control font-bold text-white outline-none transition-colors focus:border-purple-500" />
            </div>
          </div>
          <div class="rounded-xl border border-blue-500/20 bg-blue-950/20 p-3">
            <h2 class="text-app-label font-black uppercase tracking-wider text-blue-300">Them</h2>
            <div class="mt-2 space-y-2">
              <input v-for="player in groups.teamThey" :key="player.id" v-model="player.name" :aria-label="`Them player ${player.id}`" type="text" enterkeyhint="next" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" placeholder="Player name" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-app-control font-bold text-white outline-none transition-colors focus:border-blue-500" />
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset class="rounded-xl border border-slate-700/60 bg-slate-950/30 px-3.5 pb-4 pt-1">
        <legend class="px-1.5 text-app-label font-black uppercase tracking-wider text-slate-400">Scoring Style</legend>
        <div class="mt-3 space-y-2">
          <label v-for="option in sessionTypeOptions" :key="option.value" class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-900/60 p-3 transition-colors hover:border-slate-500">
            <input v-model="sessionType" type="radio" :value="option.value" class="mt-0.5 h-4 w-4 accent-purple-500" />
            <span><strong class="block text-app-supporting text-slate-100">{{ option.label }}</strong><small class="mt-0.5 block text-app-supporting text-slate-400">{{ option.description }}</small></span>
          </label>
        </div>
      </fieldset>

      <label class="block space-y-1.5">
        <span class="text-app-label font-black uppercase tracking-wider text-slate-400">Starting Player</span>
        <select v-model.number="starterPlayerId" autocomplete="off" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-app-control font-bold text-white outline-none transition-colors focus:border-purple-500">
          <option v-for="player in players" :key="player.id" :value="player.id">{{ player.name || `Player ${player.id}` }}</option>
        </select>
      </label>

      <p v-if="errorMessage" class="rounded-xl border border-rose-500/20 bg-rose-950/30 px-3 py-2 text-app-supporting font-bold text-rose-300" role="alert">{{ errorMessage }}</p>

      <div class="flex flex-col gap-2 sm:flex-row-reverse">
        <button type="submit" class="rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-600 px-5 py-3 text-app-control font-black uppercase tracking-wider text-white shadow-lg transition-all hover:brightness-110">Start Canasta</button>
        <button type="button" class="rounded-xl border border-slate-600 bg-slate-900 px-5 py-3 text-app-control font-black uppercase tracking-wider text-slate-300 transition-colors hover:bg-slate-700" @click="emit('cancel')">Cancel</button>
      </div>
    </form>
  </section>
</template>
