import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import App from './App.vue'
import { createPinia } from 'pinia'
import { useReleaseNotesStore } from '@/stores/releaseNotes'
import { createMemoryHistory, createRouter } from 'vue-router'

const notes = vi.hoisted(() => [
  { version: '1.2.0', date: '2026-01-01', draft: false, changes: [] },
])
vi.mock('@/constants/version', () => ({ appVersion: '1.2.0' }))
vi.mock('@/content/releaseNotes', () => ({ releaseNotes: notes }))

const mountApp = () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div />' } }] })
  return mount(App, { global: { plugins: [createPinia(), router], stubs: { RouterView: true } } })
}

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

  it('counts down for ten seconds and only announces once for this version', async () => {
    localStorage.setItem('dc_release_notes_seen:1.1.0', 'true')
    const wrapper = mountApp()
    await nextTick()
    expect(wrapper.get('[role="status"]').text()).toContain("game's Settings")
    expect(wrapper.get('[role="status"] p').text()).toBe("What's new")
    expect(wrapper.get('[role="status"] button').attributes('aria-label')).toBe('Dismiss release announcement')
    expect(localStorage.getItem('dc_release_notes_seen:1.2.0')).toBe('true')
    expect(wrapper.get('[data-announcement-countdown]').text()).toBe('10s')
    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(wrapper.get('[data-announcement-countdown]').text()).toBe('9s')
    vi.advanceTimersByTime(8999)
    await nextTick()
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(wrapper.get('[data-announcement-countdown]').text()).toBe('1s')
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    wrapper.unmount()

    const reopened = mountApp()
    expect(reopened.find('[role="status"]').exists()).toBe(false)
    reopened.unmount()
  })

  it('cleans up the countdown when unmounted before it expires', async () => {
    const wrapper = mountApp()
    await nextTick()
    expect(vi.getTimerCount()).toBe(1)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('dismisses early and stops the timer without marking notes as read', async () => {
    const wrapper = mountApp()
    await nextTick()
    vi.advanceTimersByTime(2000)
    await wrapper.get('button[aria-label="Dismiss release announcement"]').trigger('click')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    expect(useReleaseNotesStore().hasUnreadNotes).toBe(true)
    expect(localStorage.getItem('dc_release_notes_seen:1.2.0')).toBe('true')
    wrapper.unmount()
    const reopened = mountApp()
    await nextTick()
    expect(reopened.find('[role="status"]').exists()).toBe(false)
    reopened.unmount()
  })

  it('restores unread dots when the announcement is replayed after notes were read', async () => {
    localStorage.setItem('dc_release_notes_read:1.2.0', 'true')
    const wrapper = mountApp()
    await nextTick()
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(useReleaseNotesStore().hasUnreadNotes).toBe(true)
    expect(localStorage.getItem('dc_release_notes_read:1.2.0')).toBeNull()
    wrapper.unmount()
  })

  it('keeps already-read notes read when the announcement is not shown', async () => {
    localStorage.setItem('dc_release_notes_read:1.2.0', 'true')
    localStorage.setItem('dc_release_notes_seen:1.2.0', 'true')
    const wrapper = mountApp()
    await nextTick()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(useReleaseNotesStore().hasUnreadNotes).toBe(false)
    expect(localStorage.getItem('dc_release_notes_read:1.2.0')).toBe('true')
    wrapper.unmount()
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
