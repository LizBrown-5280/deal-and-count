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

### Typography Debug

Add `?debug=typography` to any app URL, or `&debug=typography` if it already has query parameters (for example, `/ace?pad=swipe&debug=typography`). This URL feature flag reveals a collapsible diagnostics panel and follows navigation between pages, including the legacy `/swipe` redirect. It does not change font sizes or save a preference.

The panel reports viewport size in CSS pixels, root font size, primary pointer/hover capabilities, and the active group: **Phone** below 768px; **Touch+** from 768px with a coarse primary pointer and no primary hover; otherwise **Desktop**. These groups describe layout/input capabilities, not guaranteed device types.

Turn on **Inspect text**, then tap a label, button, heading, or input to read its computed font size, family, weight, line height, and letter spacing. Inspection prevents the inspected click's normal action. Use **Stop inspecting** or Escape to interact normally again; collapsing also stops inspection. **Refresh** remeasures the current selection, and **Move to top/bottom** uncovers content behind the panel. **Hide** removes the flag and all inspection listeners; removing the parameter also turns debugging off. No panel or inspection listeners are active without the exact flag. This is a display/debug feature, not an access-control mechanism.

### Responsive typography

Most app pages and dialogs use role-based Tailwind classes backed by size tokens in `src/assets/main.css`. Choose a class by what the text does, not by whether its element is a `p`, `span`, or heading.

| Role | Class | Phone | Touch+ | Desktop |
|---|---|---:|---:|---:|
| Page title | `text-app-page-title` | 24px | 26px | 24px |
| Section heading | `text-app-section-heading` | 18px | 20px | 18px |
| Body / instructions | `text-app-body` | 16px | 18px | 16px |
| Form label | `text-app-label` | 14px | 16px | 14px |
| Input, select, or button | `text-app-control` | 16px | 18px | 16px |
| Supporting text | `text-app-supporting` | 14px | 16px | 14px |
| Metadata / caption | `text-app-caption` | 12px | 14px | 12px |

These are rem-based sizes at the default root size; browser zoom remains available. Phone is under 768px. Touch+ is 768px and wider with a coarse primary pointer and no primary hover. Desktop is 768px and wider otherwise. Brand and winner-display text can use larger, purpose-specific sizes. ACE scorepad body, label, and caption tokens retain their established sizes, with larger player/score exceptions kept in the scorepad styles.

### Scoring flow

A game moves through three panels inside `src/views/AceGameView.vue`:

1. **Scoring Pages** — resume an active page or open a past one
2. **Setup** — name players, assign them to teams (single, alternating, or block), set round count and win condition
3. **Scorepad** — enter each round's scores and watch live totals and rankings. In individual games, tap a player's name to view or edit it, move the player, or delete the player and their scores.

Paused games remain resumable, including after starting another game. A game interrupted by a refresh or leaving the app is available to resume, including in its first round. ACE and Swipe games ended before the final round appear under Historic Games as **Ended Early** and can be viewed but not resumed. Older unfinished games remain resumable even if a previous version automatically labeled them ended early.

Before advancing from the first round, use **Back to Setup** to update the game. Entered scores are cleared after confirmation; canceling setup returns to the cleared scorepad. After advancing, **Pause Game** returns to the scoring-pages list. In Canasta, selecting any later round locks setup, even if you return to round 1; older pages without a saved progress marker remain locked to protect scores.

In ACE and its presets, click **Totals** to sort entire score rows: leaders first using Winning Score, then the opposite direction, then original seating/team order. Rows stay steady while scores change. Successfully advancing to the next round or changing the seating/team roster restores original order; sorting never changes seating or starting-player rotation.

ACE scorepad actions stay at the bottom while player rows scroll, with frozen column headings and player/totals columns. Phone actions share one horizontal row. On every screen size, actions follow the same visual and keyboard order: **Cancel Game → Back to Setup → Next Round**, changing to **End Game → Pause Game → Next Round** after round 1. On the final round, **See Final Scores** replaces Next Round and End Game is omitted. Tablet and desktop tables use available width up to 1600px; all 12 Swipe rounds fit from 1280px at default zoom. Smaller screens, additional ACE rounds, and enlarged text can scroll horizontally instead of squeezing scores smaller. Browser zoom remains available.

From 768px upward, scoring-area text uses 16px, with 14px table headings and Add Player, plus 12px quick-fill heading/value text, quick-fill player names, round counter, and action buttons. Quick-fill buttons show full names on one line from 1024px upward: each keeps a 100px minimum width and grows independently to fit its name. Names wider than the available space can scroll horizontally; smaller widths retain compact names. The player column is 9rem wide (6rem in short landscape), and Totals is 6.6rem wide. Phone scorepad text sizes and column widths are unchanged. For layout discussions, phone means below 768px, mini means 768–1023px, tablet means 1024–1279px, and desktop means 1280px upward.

On touch-oriented screens from 768px upward (`pointer: coarse` and `hover: none`), ACE scoring-page text, including its header, increases by 2px at the default root size. Player/team names and score values increase by 4px instead: table names, score entries, and totals become 20px; quick-fill names become 16px. Sizes use rem units to respect text enlargement. This capability-based rule also includes wide tablets and may include some touch-oriented computers; it is not brand/model detection. Nonmatching desktop/laptop layouts and phone-width scorepads keep their current sizes. The separate responsive typography tokens above apply to other pages and dialogs. Table scrolling remains available when larger text needs more room.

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
