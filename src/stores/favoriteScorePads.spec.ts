import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useFavoriteScorePadsStore } from './favoriteScorePads'

describe('favorite score pads', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('toggles and persists independent pad favorites', () => {
    const store = useFavoriteScorePadsStore()

    store.toggleFavorite('swipe')
    store.toggleFavorite('ace-custom')

    expect(store.isFavorite('swipe')).toBe(true)
    expect(store.isFavorite('ace-custom')).toBe(true)
    expect(store.isFavorite('canasta')).toBe(false)
    expect(JSON.parse(localStorage.getItem('dc_favorite_score_pads') || '[]')).toEqual(['swipe', 'ace-custom'])
  })

  it('restores saved favorites when the store is created', () => {
    localStorage.setItem('dc_favorite_score_pads', JSON.stringify(['canasta']))

    const store = useFavoriteScorePadsStore()

    expect(store.favoritePadIds).toEqual(['canasta'])
  })
})
