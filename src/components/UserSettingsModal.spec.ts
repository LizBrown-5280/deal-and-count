import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import UserSettingsModal from './UserSettingsModal.vue'
import { newestReleaseNotes, type ReleaseNote } from '@/content/releaseNotes'

describe('release notes in settings', () => {
  it('orders versions numerically, newest first', () => {
    const notes: ReleaseNote[] = ['1.2.0', '1.10.0', '2.0.0'].map(version => ({
      version, date: '2026-01-01', draft: false, changes: [],
    }))
    expect(newestReleaseNotes(notes).map(note => note.version)).toEqual(['2.0.0', '1.10.0', '1.2.0'])
    expect(notes[0]?.version).toBe('1.2.0')
  })

  it('opens the notes and returns to the same settings', async () => {
    const wrapper = mount(UserSettingsModal, {
      global: { plugins: [createPinia()] },
      attachTo: document.body,
      props: {
        isOpen: true,
        gameName: 'Swipe',
        modelValue: { historyRetentionDays: 60, showScoringTips: true, totalColumnPlacement: 'end', version: '0.11.2' },
      },
    })
    const button = wrapper.findAll('button').find(item => item.text() === 'Release Notes')!
    await button.trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.get('article h3').text()).toMatch(/Version \d+\.\d+\.\d+/)
    expect(dialog.get('article strong').text()).not.toBe('')
    expect(dialog.get('article li p').text()).not.toBe('')
    expect(document.activeElement?.textContent).toBe('Back')
    await dialog.get('button').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.get('select').element.value).toBe('60')
    expect(document.activeElement).toBe(button.element)
    wrapper.unmount()
  })
})
