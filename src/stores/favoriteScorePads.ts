import { ref } from 'vue'
import { defineStore } from 'pinia'

export type FavoriteScorePadId = 'canasta' | 'swipe' | 'ace-custom'

const storageKey = 'dc_favorite_score_pads'

const readFavorites = (): FavoriteScorePadId[] => {
  try {
    const saved = localStorage.getItem(storageKey)
    if (!saved) return []

    const parsed = JSON.parse(saved)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export const useFavoriteScorePadsStore = defineStore('favoriteScorePads', () => {
  const favoritePadIds = ref<FavoriteScorePadId[]>(readFavorites())

  const isFavorite = (padId: FavoriteScorePadId) => favoritePadIds.value.includes(padId)

  const toggleFavorite = (padId: FavoriteScorePadId) => {
    favoritePadIds.value = isFavorite(padId)
      ? favoritePadIds.value.filter(id => id !== padId)
      : [...favoritePadIds.value, padId]

    localStorage.setItem(storageKey, JSON.stringify(favoritePadIds.value))
  }

  return {
    favoritePadIds,
    isFavorite,
    toggleFavorite
  }
})
