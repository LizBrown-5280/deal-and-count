<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

interface Inspection {
  element: string
  text: string
  fontSize: string
  fontFamily: string
  fontWeight: string
  lineHeight: string
  letterSpacing: string
  bounds: { left: number; top: number; width: number; height: number }
}

const route = useRoute()
const router = useRouter()
const panel = ref<HTMLElement | null>(null)
const expanded = ref(true)
const inspecting = ref(false)
const dockTop = ref(false)
const group = ref('Desktop')
const viewport = ref('')
const rootFont = ref('')
const pointer = ref('')
const hover = ref('')
const inspection = ref<Inspection | null>(null)
const selectionNotice = ref('')
let selectedElement: Element | null = null
let mediaQueries: MediaQueryList[] = []

const updateSelection = () => {
  if (!selectedElement) return
  if (!selectedElement.isConnected) {
    selectedElement = null
    inspection.value = null
    selectionNotice.value = 'Selected element is no longer available. Inspect another element.'
    return
  }
  const style = getComputedStyle(selectedElement)
  const bounds = selectedElement.getBoundingClientRect()
  inspection.value = {
    element: `${selectedElement.tagName.toLowerCase()}${selectedElement.id ? `#${selectedElement.id}` : ''}`,
    text: (selectedElement.getAttribute('aria-label') || selectedElement.textContent || '').trim().slice(0, 160),
    fontSize: style.fontSize,
    fontFamily: style.fontFamily,
    fontWeight: style.fontWeight,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing,
    bounds: { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height },
  }
}

const refresh = () => {
  const [coarse, fine, canHover] = mediaQueries
  if (!coarse || !fine || !canHover) return
  pointer.value = coarse.matches ? 'coarse (touch-oriented)' : fine.matches ? 'fine' : 'none'
  hover.value = canHover.matches ? 'yes' : 'no'
  group.value = window.innerWidth < 768 ? 'Phone' : coarse.matches && !canHover.matches ? 'Touch+' : 'Desktop'
  viewport.value = `${window.innerWidth} x ${window.innerHeight} CSS px`
  rootFont.value = getComputedStyle(document.documentElement).fontSize
  updateSelection()
}

const inspectClick = (event: MouseEvent) => {
  if (!inspecting.value || !(event.target instanceof Element) || panel.value?.contains(event.target)) return
  event.preventDefault()
  event.stopImmediatePropagation()
  selectedElement = event.target
  selectionNotice.value = ''
  updateSelection()
}

const preventInspectionFocus = (event: PointerEvent) => {
  if (!inspecting.value || !(event.target instanceof Element) || panel.value?.contains(event.target)) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !inspecting.value) return
  event.preventDefault()
  event.stopImmediatePropagation()
  inspecting.value = false
}

const toggleExpanded = () => {
  expanded.value = !expanded.value
  if (!expanded.value) inspecting.value = false
}

const hideDebug = async () => {
  const query = { ...route.query }
  delete query.debug
  await router.replace({ path: route.path, query, hash: route.hash })
}

watch(() => route.fullPath, () => {
  inspecting.value = false
  selectedElement = null
  inspection.value = null
  selectionNotice.value = ''
})

onMounted(() => {
  mediaQueries = ['(pointer: coarse)', '(pointer: fine)', '(hover: hover)'].map(query => window.matchMedia(query))
  for (const query of mediaQueries) query.addEventListener('change', refresh)
  window.addEventListener('resize', refresh)
  document.addEventListener('scroll', updateSelection, { capture: true, passive: true })
  document.addEventListener('pointerdown', preventInspectionFocus, true)
  document.addEventListener('click', inspectClick, true)
  window.addEventListener('keydown', handleKeydown, true)
  refresh()
})

onBeforeUnmount(() => {
  for (const query of mediaQueries) query.removeEventListener('change', refresh)
  window.removeEventListener('resize', refresh)
  document.removeEventListener('scroll', updateSelection, true)
  document.removeEventListener('pointerdown', preventInspectionFocus, true)
  document.removeEventListener('click', inspectClick, true)
  window.removeEventListener('keydown', handleKeydown, true)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="inspection && inspecting && expanded"
      aria-hidden="true"
      class="pointer-events-none fixed z-[999] border-2 border-amber-300 bg-amber-300/10"
      :style="{
        left: `${inspection.bounds.left}px`,
        top: `${inspection.bounds.top}px`,
        width: `${inspection.bounds.width}px`,
        height: `${inspection.bounds.height}px`,
      }"
    ></div>
    <section
      ref="panel"
      aria-label="Typography Debug"
      class="fixed right-4 z-[1000] max-h-[65dvh] w-[calc(100%_-_2rem)] max-w-sm overflow-y-auto rounded-xl border border-amber-400 bg-slate-950 p-3 text-app-supporting text-slate-100 shadow-2xl"
      :class="dockTop ? 'top-4' : 'bottom-4'"
    >
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          class="min-h-11 text-left font-bold text-amber-200"
          :aria-expanded="expanded"
          aria-controls="typography-debug-content"
          @click="toggleExpanded"
        >Typography Debug {{ expanded ? '-' : '+' }}</button>
        <span data-debug-group class="rounded bg-slate-800 px-2 py-1 font-bold">{{ group }}</span>
        <button type="button" class="min-h-11 px-2 font-bold text-slate-300 underline" @click="hideDebug">Hide</button>
      </div>
      <div v-if="expanded" id="typography-debug-content" class="space-y-3">
        <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
          <dt class="text-slate-400">Viewport</dt><dd data-debug-viewport>{{ viewport }}</dd>
          <dt class="text-slate-400">Root font</dt><dd>{{ rootFont }}</dd>
          <dt class="text-slate-400">Primary pointer</dt><dd>{{ pointer }}</dd>
          <dt class="text-slate-400">Can hover</dt><dd>{{ hover }}</dd>
        </dl>
        <div class="flex flex-wrap gap-2">
          <button type="button" :aria-pressed="inspecting" class="min-h-11 rounded border border-amber-400 px-3 font-bold text-amber-200" @click="inspecting = !inspecting">
            {{ inspecting ? 'Stop inspecting' : 'Inspect text' }}
          </button>
          <button type="button" class="min-h-11 rounded border border-slate-600 px-3" @click="refresh">Refresh</button>
          <button type="button" class="min-h-11 rounded border border-slate-600 px-3" @click="dockTop = !dockTop">
            {{ dockTop ? 'Move to bottom' : 'Move to top' }}
          </button>
        </div>
        <p class="text-slate-300">{{ inspecting ? 'Tap text to measure it without activating its action. Escape stops inspection.' : 'Turn on Inspect text, then tap a label, heading, button, or input.' }}</p>
        <p v-if="selectionNotice" role="status" class="text-amber-200">{{ selectionNotice }}</p>
        <dl v-if="inspection" class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-slate-700 pt-3">
          <dt class="text-slate-400">Element</dt><dd class="break-words">{{ inspection.element }}</dd>
          <dt class="text-slate-400">Text / label</dt><dd class="break-words">{{ inspection.text || '(no text)' }}</dd>
          <dt class="text-slate-400">Font size</dt><dd data-debug-font-size class="font-bold text-amber-200">{{ inspection.fontSize }}</dd>
          <dt class="text-slate-400">Line height</dt><dd>{{ inspection.lineHeight }}</dd>
          <dt class="text-slate-400">Weight</dt><dd>{{ inspection.fontWeight }}</dd>
          <dt class="text-slate-400">Letter spacing</dt><dd>{{ inspection.letterSpacing }}</dd>
          <dt class="text-slate-400">Family</dt><dd class="break-words">{{ inspection.fontFamily }}</dd>
        </dl>
      </div>
    </section>
  </Teleport>
</template>
