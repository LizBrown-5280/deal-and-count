<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useFavoriteScorePadsStore } from '@/stores/favoriteScorePads'
import type { FavoriteScorePadId } from '@/stores/favoriteScorePads'
import canastaImage from '@/assets/images/canasta.png'
import dealAndCountLogo from '@/assets/images/dandc.jpeg'
import swipeImage from '@/assets/images/swipe.png'

interface CardGame {
  id: string
  favoriteId?: FavoriteScorePadId
  tagline: string
  title: string
  subtitle?: string
  description: string
  imageSrc: string
  borderGlowClass: string
  cardTheme: string
  routeName?: string
  // Pass explicit query parameters so the Setup Panel knows whether to lock settings or open them
  presetMode?: 'swipe' | 'adaptive'
  isLayoutPreview?: boolean
}

const route = useRoute()
const router = useRouter()
const favoriteStore = useFavoriteScorePadsStore()

const activeGames = ref<CardGame[]>([
  {
    id: 'canasta',
    favoriteId: 'canasta',
    tagline: 'Melds made simple',
    title: 'CANASTA',
    subtitle: 'Hand, Knee, and Foot',
    description: 'Canasta can be a mathematical handful to tally on scratch paper. Flip open this digital pad to track complex melds, base values, and bonuses seamlessly, and let this sheet solve all your scorekeeper woes.',
    imageSrc: canastaImage,
    borderGlowClass: 'hover:border-blue-400/40 focus-within:ring-2 focus-within:ring-blue-500/30',
    cardTheme: 'from-blue-500 to-indigo-600 shadow-blue-950/40',
    routeName: 'score-canasta'
  },
  {
    id: 'swipe',
    favoriteId: 'swipe',
    tagline: 'Every Point Counts',
    title: 'SWIPE',
    description: 'The perfect companion for your next game. Easily track each player’s round scores, view total tallies instantly, and see who is currently in the lead.',
    imageSrc: swipeImage,
    borderGlowClass: 'hover:border-teal-400/40 focus-within:ring-2 focus-within:ring-teal-500/30',
    cardTheme: 'from-teal-500 to-emerald-600 shadow-teal-950/40',
    routeName: 'game-setup',
    presetMode: 'swipe' // Prefills the ACE with Swipe parameters automatically
  },
  {
    id: 'ace-custom',
    favoriteId: 'ace-custom',
    tagline: 'Your table. Your rules',
    title: 'ACE',
    description: 'Unleash the ultimate sandbox score pad. Whether you are splitting into team block seats, alternating around a circle, or counting every hand down to zero, ACE adapts on the fly to fit whatever game night throws your way.',
    imageSrc: dealAndCountLogo,
    borderGlowClass: 'hover:border-purple-400/40 focus-within:ring-2 focus-within:ring-purple-500/30',
    cardTheme: 'from-purple-500 to-fuchsia-600 shadow-purple-950/40',
    routeName: 'game-setup',
    presetMode: 'adaptive' // Unlocks all ACE configurations
  }
])

const layoutPreviewContent = [
  {
    tagline: 'Lorem ipsum dolor sit amet',
    title: 'Lorem Ipsum 1',
    subtitle: 'Consectetur adipiscing elit',
    description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'
  },
  {
    tagline: 'Adipiscing elit sed do',
    title: 'Lorem Ipsum 2',
    description: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.'
  },
  {
    tagline: 'Tempor incididunt ut labore',
    title: 'Lorem Ipsum 3',
    subtitle: 'Ut enim ad minim veniam',
    description: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.'
  },
  {
    tagline: 'Dolore magna aliqua',
    title: 'Lorem Ipsum 4',
    description: 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'
  },
  {
    tagline: 'Quis nostrud exercitation',
    title: 'Lorem Ipsum 5',
    subtitle: 'Ullamco laboris nisi',
    description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.'
  },
  {
    tagline: 'Commodo consequat',
    title: 'Lorem Ipsum 6',
    description: 'Nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.'
  },
  {
    tagline: 'Reprehenderit in voluptate',
    title: 'Lorem Ipsum 7',
    subtitle: 'Velit esse cillum dolore',
    description: 'Eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit.'
  },
  {
    tagline: 'Fugiat nulla pariatur',
    title: 'Lorem Ipsum 8',
    description: 'Anim id est laborum. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt.'
  },
  {
    tagline: 'Occaecat cupidatat non',
    title: 'Lorem Ipsum 9',
    subtitle: 'Proident sunt in culpa',
    description: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat.'
  },
  {
    tagline: 'Dolor sit amet',
    title: 'Lorem Ipsum 10',
    description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore.'
  },
  {
    tagline: 'Consectetur adipiscing elit',
    title: 'Lorem Ipsum 11',
    subtitle: 'Sed do eiusmod tempor',
    description: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.'
  }
]

const previewStyles = [
  {
    imageSrc: canastaImage,
    borderGlowClass: 'hover:border-blue-400/40 focus-within:ring-2 focus-within:ring-blue-500/30',
    cardTheme: 'from-blue-500 to-indigo-600 shadow-blue-950/40'
  },
  {
    imageSrc: swipeImage,
    borderGlowClass: 'hover:border-teal-400/40 focus-within:ring-2 focus-within:ring-teal-500/30',
    cardTheme: 'from-teal-500 to-emerald-600 shadow-teal-950/40'
  },
  {
    imageSrc: dealAndCountLogo,
    borderGlowClass: 'hover:border-purple-400/40 focus-within:ring-2 focus-within:ring-purple-500/30',
    cardTheme: 'from-purple-500 to-fuchsia-600 shadow-purple-950/40'
  }
] as const
const layoutPreviewCards: CardGame[] = layoutPreviewContent.map((content, index) => {
  const style = previewStyles[index % previewStyles.length] ?? previewStyles[0]
  return {
    ...content,
    ...style,
    id: `layout-preview-${index + 1}`,
    isLayoutPreview: true
  }
})

const displayedGames = computed(() => route.query.debug === 'home-cards'
  ? [...activeGames.value, ...layoutPreviewCards]
  : activeGames.value)

const isFavorite = (game: CardGame) => game.favoriteId
  ? favoriteStore.isFavorite(game.favoriteId)
  : false

const toggleFavorite = (game: CardGame) => {
  if (game.favoriteId) favoriteStore.toggleFavorite(game.favoriteId)
}

const navigateToGame = (game: CardGame) => {
  if (!game.routeName) return

  if (game.presetMode) {
    router.push({
      name: 'ace-game',
      query: { pad: game.presetMode }
    })
  } else {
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
      <p class="text-app-caption text-slate-400 mt-1 tracking-widest uppercase font-bold">Premium Card Scorekeeper</p>
    </header>

    <!-- Games Container Grid -->
    <div class="home-games-grid max-w-md mx-auto grid gap-6 grid-cols-1">
      <div
        v-for="game in displayedGames"
        :key="game.id"
        :data-home-card="game.id"
        :data-layout-preview="game.isLayoutPreview ? 'true' : undefined"
        @click="navigateToGame(game)"
        :class="[
          'relative overflow-hidden rounded-2xl bg-slate-800/80 border border-slate-700/50 p-6 shadow-xl transition-all duration-200 group flex flex-col justify-between min-h-[190px]',
          game.routeName ? 'cursor-pointer active:scale-98' : 'cursor-default',
          game.borderGlowClass
        ]"
      >
        <!-- Card Upper Content -->
        <div class="flex items-start justify-between space-x-4">
          <div class="flex-1 min-w-0">
            <h2 class="text-app-page-title font-black tracking-wide text-slate-50 mt-0.5 group-hover:text-blue-400 transition-colors">
              {{ game.title }}
            </h2>
            <p class="tagline text-app-caption font-bold text-slate-400 uppercase tracking-widest leading-none mt-1 whitespace-nowrap">
              {{ game.tagline }}
            </p>
          </div>

          <div class="flex items-center gap-2 flex-shrink-0">
            <button
              v-if="game.favoriteId"
              type="button"
              class="w-9 h-9 flex items-center justify-center rounded-lg text-2xl leading-none text-rose-300 hover:text-rose-200 hover:bg-slate-700/60 active:scale-95 transition-all"
              :aria-label="isFavorite(game) ? `Remove ${game.title} from favorite score pads` : `Add ${game.title} to favorite score pads`"
              :aria-pressed="isFavorite(game)"
              :title="isFavorite(game) ? 'Remove from favorite score pads' : 'Add to favorite score pads'"
              @click.stop="toggleFavorite(game)"
            >
              <span aria-hidden="true">{{ isFavorite(game) ? '♥' : '♡' }}</span>
            </button>
            <span v-else aria-hidden="true" class="w-9 h-9 flex items-center justify-center rounded-lg text-2xl leading-none text-rose-300">♡</span>

            <!-- Image Asset Slots -->
            <div class="w-14 h-14 rounded-xl bg-slate-700/50 border border-slate-600/40 p-1 flex items-center justify-center overflow-hidden shadow-inner">
              <img :src="game.imageSrc" :alt="game.title" class="w-full h-full object-cover rounded-lg" />
            </div>
          </div>
        </div>

        <div class="description text-slate-400 text-app-body mt-4 leading-relaxed">
          <h3 v-if="game.subtitle" class="subtitles text-app-label font-bold text-slate-400 uppercase tracking-wider mb-2">
            {{ game.subtitle }}
          </h3>
          <p>{{ game.description }}</p>
        </div>

        <!-- Lower Action Anchor Bar -->
        <div class="mt-6 pt-3 border-t border-slate-700/50 flex items-center justify-between text-app-supporting font-bold text-slate-400 group-hover:text-slate-200 transition-colors">
          <span class="tracking-wider group-hover:text-blue-400 transition-colors">FLIP OPEN SCORE PAD</span>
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

@media (min-width: 768px) {
  .home-games-grid {
    /* 25% wider than the former three-column, 56rem grid. */
    max-width: 92.833332rem;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
  }

  .home-games-grid > [data-home-card] {
    flex: 0 0 22.083333rem;
  }
}
</style>
