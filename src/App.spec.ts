import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import App from './App.vue'

const notes = vi.hoisted(() => [
  { version: '1.2.0', date: '2026-01-01', draft: false, changes: [] },
])
vi.mock('@/constants/version', () => ({ appVersion: '1.2.0' }))
vi.mock('@/content/releaseNotes', () => ({ releaseNotes: notes }))

const mountApp = () => mount(App, { global: { stubs: { RouterView: true } } })

describe('release announcement', () => {
  beforeEach(() => {
    localStorage.clear()
    notes[0]!.version = '1.2.0'
    notes[0]!.draft = false
    notes[0]!.date = '2026-01-01'
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('announces on first install for five seconds and only once for this version', async () => {
    localStorage.setItem('dc_release_notes_seen:1.1.0', 'true')
    const wrapper = mountApp()
    await nextTick()
    expect(wrapper.get('[role="status"]').text()).toContain("game's Settings")
    expect(localStorage.getItem('dc_release_notes_seen:1.2.0')).toBe('true')
    vi.advanceTimersByTime(4999)
    await nextTick()
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    wrapper.unmount()

    const reopened = mountApp()
    expect(reopened.find('[role="status"]').exists()).toBe(false)
    reopened.unmount()
  })

  it('does not announce draft, undated, or different-version notes', async () => {
    notes[0]!.draft = true
    const draft = mountApp()
    await nextTick()
    expect(draft.find('[role="status"]').exists()).toBe(false)
    draft.unmount()
    notes[0]!.draft = false
    notes[0]!.date = ''
    const undated = mountApp()
    await nextTick()
    expect(undated.find('[role="status"]').exists()).toBe(false)
    undated.unmount()
    notes[0]!.date = '2026-01-01'
    notes[0]!.version = '1.3.0'
    const future = mountApp()
    await nextTick()
    expect(future.find('[role="status"]').exists()).toBe(false)
    future.unmount()
    expect(localStorage.getItem('dc_release_notes_seen:1.2.0')).toBeNull()
  })

  it('explains when announcement state cannot be saved', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage unavailable') })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mountApp()
    await nextTick()
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(wrapper.get('[role="alert"]').text()).toContain('may appear again')
    wrapper.unmount()
  })
})
