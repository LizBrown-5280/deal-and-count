import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type { GameSettings } from '@/types/settings'

export const useCanastaSettingsStore = defineStore('canastaSettings', () => {
  const settings = ref<GameSettings>({
    historyRetentionDays: 90,
    showScoringTips: true,
    totalColumnPlacement: 'end',
    version: '0.3.0'
  })


  const initializeSettings = () => {
    const saved = localStorage.getItem('dc_settings_canasta')
    if (saved) {
      settings.value = JSON.parse(saved)
    }
  }

  watch(settings, (newSettings) => {
    localStorage.setItem('dc_settings_canasta', JSON.stringify(newSettings))
  }, { deep: true })

  return {
    settings,
    initializeSettings
  }
})
