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
2. **Setup** — name players, assign them to teams (single, alternating, or block), set round count and win condition
3. **Scorepad** — enter each round's scores and watch live totals and rankings. In individual games, tap a player's name to view or edit it, move the player, or delete the player and their scores.

Before advancing from the first round, use **Back to Setup** to update the game. Entered scores are cleared after confirmation; canceling setup returns to the cleared scorepad. After advancing, **Pause Game** returns to the scoring-pages list. In Canasta, selecting any later round locks setup, even if you return to round 1; older pages without a saved progress marker remain locked to protect scores.

In ACE and its presets, click **Totals** to sort entire score rows: leaders first using Winning Score, then the opposite direction, then original seating/team order. Rows stay steady while scores change. Successfully advancing to the next round or changing the seating/team roster restores original order; sorting never changes seating or starting-player rotation.

ACE scorepad actions stay at the bottom while player rows scroll, with frozen column headings and player/totals columns. Phone actions share one horizontal row. Tablet and desktop tables use available width up to 1600px; names and score inputs increase from 14px to 16px at 1280px, where all 12 Swipe rounds fit at default zoom. Smaller screens, additional ACE rounds, and enlarged text can scroll horizontally instead of squeezing scores smaller. Browser zoom remains available.

When adding a player to an individual game after the first round, you can fill their previous scores with the rounded average of the existing players' current totals. That total is spread across previous rounds; the current round remains blank.

ACE and Swipe allow drop-ins by default. Clear **Allow Drop-Ins** in setup to hide Add Player on the scorepad. For alternating-seat teams, choose the new player's team and seat; the seating may no longer alternate. In shared-score games, a drop-in joins the team roster without changing team scores.

In an individual game, tap **START** to choose who starts round 1. After round 1, the marker rotates through the player list and can no longer be changed manually. If the current starter is deleted, the next player starts instead.

Adding a game means supplying a new set of ACE presets, not building a new scorepad.

For ACE team scoring with single team input or individually scored teams sitting together, use the pencil beside a team name to customize it before starting.
Team results show the team members under each team name. Older shared-score pages may not include member names because they were not previously saved.

Canasta is a separate scoring mode with its own setup and scoring rules. Its saved pages are stored locally in the browser.

### Data and Privacy

There is no backend. Everything lives in the browser's `localStorage`:

- `ace_active_session` — the game currently in progress
- `<mode>_game_history` — completed games, e.g. `swipe_game_history`
- `dc_release_notes_seen:<version>` — whether the release announcement was shown for that version
- `dc_release_notes_read:<version>` — whether the release notes were opened for that version

History retention is configurable (30/60/90 days) in the settings modal. Clearing your browser data clears your games.

### Offline Use

The PWA config registers an auto-updating service worker and a `standalone`, portrait-locked manifest, so the app can be installed to a home screen and used without a connection.

### Release Notes

Open a game's Settings and choose **Release Notes** to see the locally bundled notes, including offline. A short announcement appears once per released version on each browser or device. Notes are maintained in `src/content/releaseNotes.ts`; draft entries are visible for review but do not trigger announcements.

A yellow dot on the Settings gear marks unread notes for the current released version. It remains after the announcement disappears or Settings is opened, and clears when Release Notes is opened. Read status is saved separately on each browser or device.
Whenever the announcement is shown, it also restores the unread dots, including when its saved announcement flag is removed for testing.

Ask **“Write release notes”** to draft or revise notes for review. Before any deployment, check the notes against the changes being released, including relevant internal changes, and verify the version and date. Discuss missing, stale, unclear, draft, or unverifiable notes before deploying; deployment itself does not write them.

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
