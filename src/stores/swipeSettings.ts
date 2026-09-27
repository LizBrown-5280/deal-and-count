import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type { GameSettings } from '@/types/settings'

export const useSwipeSettingsStore = defineStore('swipeSettings', () => {
  const settings = ref<GameSettings>({
    historyRetentionDays: 90,
    showScoringTips: true,
    totalColumnPlacement: 'end',
    version: '0.3.0'
  })


  const initializeSettings = () => {
    const saved = localStorage.getItem('dc_settings_swipe')
    if (saved) {
      settings.value = JSON.parse(saved)
    }
  }

  watch(settings, (newSettings) => {
    localStorage.setItem('dc_settings_swipe', JSON.stringify(newSettings))
  }, { deep: true })

  return {
    settings,
    initializeSettings
  }
})
