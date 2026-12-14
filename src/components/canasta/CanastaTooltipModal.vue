<script setup lang="ts">
import { canastaTooltipContent, type CanastaTooltipKey } from '@/content/canastaTooltips'

defineProps<{
  tooltipKey: CanastaTooltipKey
  title: string
}>()

defineEmits<{
  (event: 'close'): void
}>()
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 grid place-items-center bg-slate-950/75 px-4 backdrop-blur-sm" @click.self="$emit('close')">
      <section class="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl" role="dialog" aria-modal="true" :aria-label="title">
        <div class="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
          <div>
            <p class="text-app-caption font-black uppercase tracking-widest text-purple-400">Canasta scoring tip</p>
            <h2 class="mt-1 text-app-section-heading font-black text-white">{{ title }}</h2>
          </div>
          <button type="button" class="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-app-control font-bold text-slate-300 hover:text-white" aria-label="Close scoring tip" @click="$emit('close')">✕</button>
        </div>
        <p class="mt-4 whitespace-pre-line text-app-body leading-relaxed text-slate-300">{{ canastaTooltipContent[tooltipKey] }}</p>
        <button type="button" class="mt-5 w-full rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-600 px-4 py-3 text-app-control font-black uppercase tracking-wider text-white" @click="$emit('close')">Got it</button>
      </section>
    </div>
  </Teleport>
</template>
