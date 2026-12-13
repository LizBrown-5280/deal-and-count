import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useReleaseNotesStore } from './releaseNotes'

const notes = vi.hoisted(() => [
  { version: '1.2.0', date: '2026-01-01', draft: false, changes: [] },
])
vi.mock('@/constants/version', () => ({ appVersion: '1.2.0' }))
vi.mock('@/content/releaseNotes', () => ({ releaseNotes: notes }))

describe('unread release notes', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    notes[0]!.version = '1.2.0'
    notes[0]!.draft = false
    notes[0]!.date = '2026-01-01'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps notes unread after an announcement or an earlier release was read', () => {
    localStorage.setItem('dc_release_notes_seen:1.2.0', 'true')
    localStorage.setItem('dc_release_notes_read:1.1.0', 'true')
    const store = useReleaseNotesStore()
    expect(store.hasUnreadNotes).toBe(true)
    store.markRead()
    expect(store.hasUnreadNotes).toBe(false)
    expect(localStorage.getItem('dc_release_notes_read:1.2.0')).toBe('true')
    setActivePinia(createPinia())
    expect(useReleaseNotesStore().hasUnreadNotes).toBe(false)
  })

  it.each(['draft', 'undated', 'different version'] as const)('does not badge or mark %s notes as read', kind => {
    if (kind === 'draft') notes[0]!.draft = true
    if (kind === 'undated') notes[0]!.date = ''
    if (kind === 'different version') notes[0]!.version = '1.3.0'
    const store = useReleaseNotesStore()
    expect(store.hasUnreadNotes).toBe(false)
    store.markRead()
    expect(localStorage.getItem('dc_release_notes_read:1.2.0')).toBeNull()
  })

  it('reports read failures without claiming notes were read', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Storage unavailable') })
    const store = useReleaseNotesStore()
    expect(store.hasUnreadNotes).toBe(true)
    expect(store.storageError).toContain('Could not load')
    expect(console.error).toHaveBeenCalled()
  })

  it('reports write failures and keeps the badge until saving succeeds', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const store = useReleaseNotesStore()
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage full') })
    store.markRead()
    expect(store.hasUnreadNotes).toBe(true)
    expect(store.storageError).toContain('Could not save')
    expect(console.error).toHaveBeenCalled()
    write.mockRestore()
    store.markRead()
    expect(store.hasUnreadNotes).toBe(false)
    expect(store.storageError).toBe('')
  })
})
