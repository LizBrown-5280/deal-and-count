<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import canastaImage from '@/assets/images/canasta.png'
import dealAndCountLogo from '@/assets/images/dandc.jpeg'
import swipeImage from '@/assets/images/swipe.png'

interface CardGame {
  id: string
  title: string
  subtitle: string
  description: string
  imageSrc: string
  borderGlowClass: string
  cardTheme: string
  routeName: string
  // Pass explicit query parameters so the Setup Panel knows whether to lock settings or open them
  presetMode?: 'swipe' | 'adaptive'
}

const router = useRouter()

const activeGames = ref<CardGame[]>([
  {
    id: 'canasta',
    title: 'CANASTA',
    subtitle: 'SCORING TOOL',
    description: 'Master the melds. Track teams, raw scores, and round-by-round point milestones dynamically.',
    imageSrc: canastaImage,
    borderGlowClass: 'hover:border-blue-400/40 focus-within:ring-2 focus-within:ring-blue-500/30',
    cardTheme: 'from-blue-500 to-indigo-600 shadow-blue-950/40',
    routeName: 'score-canasta'
  },
  {
    id: 'swipe',
    title: 'SWIPE',
    subtitle: 'INDIVIDUAL SCORING',
    description: 'Every point counts. Track independent player rounds, chip allocations, and individual match tallies.',
    imageSrc: swipeImage,
    borderGlowClass: 'hover:border-teal-400/40 focus-within:ring-2 focus-within:ring-teal-500/30',
    cardTheme: 'from-teal-500 to-emerald-600 shadow-teal-950/40',
    routeName: 'game-setup',
    presetMode: 'swipe' // Prefills the ACE with Swipe parameters automatically
  },
  {
    id: 'ace-custom',
    title: 'ACE ENGINE', // Updated to Adaptive Card Engine
    subtitle: 'DYNAMIC TEAMS & PRESETS',
    description: 'Configure custom card configurations. Set teams, alternating circular seating arrangements, and win rules.',
    imageSrc: dealAndCountLogo,
    borderGlowClass: 'hover:border-purple-400/40 focus-within:ring-2 focus-within:ring-purple-500/30',
    cardTheme: 'from-purple-500 to-fuchsia-600 shadow-purple-950/40',
    routeName: 'game-setup',
    presetMode: 'adaptive' // Unlocks all ACE configurations
  }
])

const navigateToGame = (game: CardGame) => {
  // If launching Swipe or ACE, route to our unified single-page view wrapper
  if (game.id === 'swipe' || game.id === 'ace-custom') {
    router.push({
      name: 'swipe-game',
      query: { mode: game.presetMode }
    })
  } else {
    // Keep standalone routing for Canasta or other decoupled card sheets
    router.push({ name: game.routeName })
  }
}

</script>

<template>
  <main class="min-h-screen bg-slate-900 text-slate-100 antialiased px-4 py-8 md:py-12">

    <!-- Header Block -->
    <header class="max-w-md mx-auto text-center mb-10 md:mb-14">
      <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-indigo-950/40 mb-4 border border-blue-400/20">
        <img :src="dealAndCountLogo" alt="Deal & Count Logo" class="w-10 h-10 object-contain" />
      </div>
      <h1 class="text-3xl md:text-4xl font-black tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-300 to-teal-400">
        DEAL & COUNT
      </h1>
      <p class="text-slate-400 text-xs mt-1 tracking-widest uppercase font-bold">Premium Card Scorekeeper</p>
    </header>

    <!-- Games Container Grid: 1 Column on Mobile, Scales dynamically up to Desktop -->
    <div class="max-w-md md:max-w-4xl mx-auto grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="game in activeGames"
        :key="game.id"
        @click="navigateToGame(game)"
        :class="[
          'relative overflow-hidden rounded-2xl bg-slate-800/80 border border-slate-700/50 p-6 shadow-xl transition-all duration-200 cursor-pointer active:scale-98 group flex flex-col justify-between min-h-[190px]',
          game.borderGlowClass
        ]"
      >
        <!-- Card Upper Content -->
        <div class="flex justify-between items-start space-x-4">
          <div class="flex-1">
            <span class="text-[10px] font-black tracking-widest text-slate-400 uppercase">{{ game.subtitle }}</span>
            <h2 class="text-2xl font-black tracking-wide text-slate-50 mt-0.5 group-hover:text-blue-400 transition-colors">
              {{ game.title }}
            </h2>
            <p class="text-slate-400 text-sm mt-2 leading-relaxed">
              {{ game.description }}
            </p>
          </div>

          <!-- Image Asset Slots -->
          <div class="flex-shrink-0 w-14 h-14 rounded-xl bg-slate-700/50 border border-slate-600/40 p-1 flex items-center justify-center overflow-hidden shadow-inner">
            <img :src="game.imageSrc" :alt="game.title" class="w-full h-full object-cover rounded-lg" />
          </div>
        </div>

        <!-- Lower Action Anchor Bar -->
        <div class="mt-6 pt-3 border-t border-slate-700/50 flex items-center justify-between text-xs font-bold text-slate-400 group-hover:text-slate-200 transition-colors">
          <span class="tracking-wider group-hover:text-blue-400 transition-colors">LAUNCH CONFIGURATION</span>
          <div :class="['w-6 h-6 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-xs font-bold transform transition-transform group-hover:translate-x-1 shadow', game.cardTheme]">
            ➔
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
div {
  -webkit-tap-highlight-color: transparent;
}
</style>
