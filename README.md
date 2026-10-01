# Deal &amp; Count

A mobile-first collection of game scoring pads. Choose a pad, create scoring pages for individual games, enter scores round by round, and keep a running history — all stored on your device and usable offline.

Scoring is handled by **ACE**, a configurable scorepad engine. Individual games are defined as presets over ACE rather than as separate implementations — **Swipe** is ACE with a specific set of presets applied.

## Status

| Mode | State |
|---|---|
| ACE (scorepad engine) | Working — setup wizard, score entry, rankings, session history |
| Swipe (ACE preset) | Working |
| Canasta | Working — setup, four-round scoring, saved pages, standings |

## Stack

- Vue 3 (Composition API, `<script setup>`) with TypeScript
- Vite build tooling, Vitest + `@vue/test-utils` for unit tests
- Pinia for state, Vue Router for navigation
- Tailwind CSS v4 via `@tailwindcss/vite`
- `vite-plugin-pwa` for installable/offline support
- ESLint + oxlint + Prettier

Requires Node `^22.18.0 || >=24.12.0`.

## Getting Started

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check, then build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run test:unit` | Run unit tests with Vitest |
| `npm run type-check` | Type-check only (`vue-tsc`) |
| `npm run lint` | Run oxlint then ESLint, both with `--fix` |
| `npm run format` | Format `src/` with Prettier |

## How It Works

A game moves through three panels inside `src/views/AceGameView.vue`:

1. **Scoring Pages** — resume an active page or open a past one
2. **Setup** — name players, group them into teams (single, alternating, or block), set round count and win condition
3. **Scorepad** — enter each round's scores and watch live totals and rankings

Adding a game means supplying a new set of ACE presets, not building a new scorepad.

Canasta is a separate scoring mode with its own setup and scoring rules. Its saved pages are stored locally in the browser.

### Data and Privacy

There is no backend. Everything lives in the browser's `localStorage`:

- `ace_active_session` — the game currently in progress
- `<mode>_game_history` — completed games, e.g. `swipe_game_history`

History retention is configurable (30/60/90 days) in the settings modal. Clearing your browser data clears your games.

### Offline Use

The PWA config registers an auto-updating service worker and a `standalone`, portrait-locked manifest, so the app can be installed to a home screen and used without a connection.

## Project Structure

```
src/
├── views/
│   ├── HomeView.vue          Game picker
│   ├── AceGameView.vue       ACE flow: sessions → setup → scorepad
│   ├── CanastaView.vue       Canasta setup, sessions, and scorepad flow
│   └── GameLayout.vue        Placeholder
├── components/
│   ├── ace/
│   │   ├── ScorePad.vue           Round-by-round score entry, totals, rankings
│   │   ├── SetupWizard.vue        Player/team/round configuration
│   │   └── AddLatePlayerModal.vue Late player entry
│   ├── canasta/              Canasta setup and scoring components
│   ├── SessionsPanel.vue     Past game browser
│   ├── GameHeader.vue        Shared header
│   └── UserSettingsModal.vue Settings overlay
├── stores/
│   ├── gameSession.ts        Game state + localStorage persistence
│   ├── swipeSettings.ts      Swipe preferences
│   └── canastaSettings.ts    Canasta preferences
├── types/settings.ts
└── router/index.ts           Routes: /, /swipe, /ace, and /canasta
```
