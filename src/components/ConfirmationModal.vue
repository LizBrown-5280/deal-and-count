<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

type ModalChoice = 'confirm' | 'cancel'

const props = withDefaults(defineProps<{
  modelValue: boolean
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  notice?: boolean
}>(), {
  title: 'Please confirm',
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel'
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'choice', choice: ModalChoice): void
}>()

const cancelButton = ref<HTMLButtonElement | null>(null)

const close = (choice: ModalChoice) => {
  emit('choice', choice)
  emit('update:modelValue', false)
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') close('cancel')
}

watch(() => props.modelValue, async (isOpen) => {
  if (isOpen) {
    window.addEventListener('keydown', handleKeydown)
    await nextTick()
    cancelButton.value?.focus()
  } else {
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-sm"
      role="presentation"
      @click.self="close('cancel')"
    >
      <section
        class="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-800 p-6 text-slate-100 shadow-2xl"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <h2 class="text-app-section-heading font-black text-white">{{ title }}</h2>
        <p class="mt-3 text-app-body leading-relaxed text-slate-300">{{ message }}</p>

        <div class="mt-6 flex justify-end gap-3">
          <button
            v-if="!notice"
            ref="cancelButton"
            type="button"
            class="rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-app-control font-black uppercase tracking-wider text-slate-200 transition-colors hover:bg-slate-700"
            @click="close('cancel')"
          >
            {{ cancelLabel }}
          </button>
          <button
            :ref="notice ? 'cancelButton' : undefined"
            type="button"
            class="rounded-xl bg-rose-500 px-4 py-3 text-app-control font-black uppercase tracking-wider text-white transition-colors hover:bg-rose-400"
            @click="close('confirm')"
          >
            {{ confirmLabel }}
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
