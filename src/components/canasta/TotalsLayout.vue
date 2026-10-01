<script setup lang="ts">
interface HandTally {
  hand1: number
  hand2: number
  hand3: number
  hand4: number
  grandTotal: number
}

const props = defineProps<{
  weTeamName: string
  themTeamName: string
  // Pass in the calculated ledger values ready for display row mapping
  weScores: HandTally
  themScores: HandTally
  // Dynamic announcement ticker string driven by store metrics (e.g., 'WE LEAD BY 250 PTS')
  leaderStatusMessage?: string
}>()
</script>

<template>
  <!-- Main Ledger Container Card -->
  <div class="w-full max-w-4xl bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-2xl backdrop-blur-md animate-fade-in text-left relative overflow-hidden">
    <div class="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />

    <!-- Card Internal Sub-Header Section -->
    <div class="border-b border-slate-800 pb-3 mb-4">
      <h3 class="text-base font-black text-white uppercase tracking-wider flex items-center space-x-2">
        <span>📊</span>
        <span>Match Ledger Totals</span>
      </h3>
      <p class="text-xs text-slate-500 mt-0.5">Historical round-by-round tally breakdown and live grand totals per team.</p>
    </div>

    <!-- 👑 LIVE MATCH CONTEXT MARQUEE TICKER -->
    <div class="w-full bg-slate-950 border border-slate-800/60 rounded-xl p-3.5 mb-5 text-center flex items-center justify-center space-x-2 shadow-inner">
      <span class="text-xs animate-pulse">🃏</span>
      <p class="text-xs font-black text-slate-400 uppercase tracking-widest">
        {{ props.leaderStatusMessage || 'Scores are tied • Enter round values to see the leader' }}
      </p>
    </div>
    <!-- 🃏 TOURNAMENT MATRIX SCOREBOARD GRID -->
    <div class="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/40 shadow-inner">
      <table class="w-full min-w-[500px] border-collapse text-left">

        <!-- Table Column Title Headers Header -->
        <thead>
          <tr class="border-b border-slate-800 bg-slate-950/80 text-[10px] font-black text-slate-500 uppercase tracking-widest font-mono">
            <th class="py-3.5 px-4">Team Roster</th>
            <th class="py-3.5 px-3 text-center w-16">Round 1</th>
            <th class="py-3.5 px-3 text-center w-16">Round 2</th>
            <th class="py-3.5 px-3 text-center w-16">Round 3</th>
            <th class="py-3.5 px-3 text-center w-16">Round 4</th>
            <th class="py-3.5 px-4 text-right w-32 bg-slate-950">Grand Total</th>
          </tr>
        </thead>

        <!-- Table Body Row Renderers -->
        <tbody class="divide-y divide-slate-800/50 text-sm">

          <!-- ROW 1: WE TEAM ALLOCATION CELL -->
          <tr class="group hover:bg-slate-900/30 transition-colors">
            <td class="py-4 px-4 font-black text-slate-200">
              <div class="flex items-center space-x-2">
                <span class="h-2 w-2 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                <span class="truncate uppercase tracking-wide">{{ props.weTeamName || 'We' }}</span>
              </div>
            </td>
            <td class="py-4 px-3 text-center font-mono font-bold text-slate-400">{{ props.weScores.hand1 }}</td>
            <td class="py-4 px-3 text-center font-mono font-bold text-slate-400">{{ props.weScores.hand2 }}</td>
            <td class="py-4 px-3 text-center font-mono font-bold text-slate-400">{{ props.weScores.hand3 }}</td>
            <td class="py-4 px-3 text-center font-mono font-bold text-slate-400">{{ props.weScores.hand4 }}</td>
            <td class="py-4 px-4 text-right bg-slate-950/80 border-l border-slate-800">
              <div class="inline-block bg-purple-950/30 border border-purple-500/20 px-3 py-1 rounded-lg shadow-sm">
                <span class="font-mono text-base font-black text-purple-300">{{ props.weScores.grandTotal }}</span>
                <span class="text-[9px] font-black text-purple-500 ml-1 uppercase">pts</span>
              </div>
            </td>
          </tr>

          <!-- ROW 2: THEM TEAM ALLOCATION CELL -->
          <tr class="group hover:bg-slate-900/30 transition-colors">
            <td class="py-4 px-4 font-black text-slate-200">
              <div class="flex items-center space-x-2">
                <span class="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                <span class="truncate uppercase tracking-wide">{{ props.themTeamName || 'Them' }}</span>
              </div>
            </td>
            <td class="py-4 px-3 text-center font-mono font-bold text-slate-400">{{ props.themScores.hand1 }}</td>
            <td class="py-4 px-3 text-center font-mono font-bold text-slate-400">{{ props.themScores.hand2 }}</td>
            <td class="py-4 px-3 text-center font-mono font-bold text-slate-400">{{ props.themScores.hand3 }}</td>
            <td class="py-4 px-3 text-center font-mono font-bold text-slate-400">{{ props.themScores.hand4 }}</td>
            <td class="py-4 px-4 text-right bg-slate-950/80 border-l border-slate-800">
              <div class="inline-block bg-blue-950/30 border border-blue-500/20 px-3 py-1 rounded-lg shadow-sm">
                <span class="font-mono text-base font-black text-blue-300">{{ props.themScores.grandTotal }}</span>
                <span class="text-[9px] font-black text-blue-500 ml-1 uppercase">pts</span>
              </div>
            </td>
          </tr>

        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.animate-fade-in {
  opacity: 0;
  animation: fadeIn 0.3s ease-out forwards;
}
@keyframes fadeIn {
  to { opacity: 1; }
}
</style>
