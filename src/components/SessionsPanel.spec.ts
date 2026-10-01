import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SessionsPanel from './SessionsPanel.vue'

describe('SessionsPanel external session rows', () => {
  it('renders supplied Canasta rows and emits shared new/load/delete events', async () => {
    const wrapper = mount(SessionsPanel, {
      props: {
        historyRetentionDays: 90,
        description: 'Review saved Canasta games.',
        sessions: [{
          id: '42',
          date: '09/30/26 @ 04:15 PM',
          gameMode: 'BOTH TEAMS',
          status: 'In Progress',
          summary: 'North vs South · Round 2',
        }],
      },
    })

    expect(wrapper.text()).toContain('Review saved Canasta games.')
    expect(wrapper.text()).toContain('North vs South · Round 2')
    expect(wrapper.text()).toContain('BOTH TEAMS')
    expect(wrapper.text()).toContain('DELETE ALL STORED PAGES')

    await wrapper.findAll('button').find(button => button.text().includes('START NEW SCORING PAGE'))?.trigger('click')
    await wrapper.find('.group').trigger('click')
    await wrapper.findAll('button').find(button => button.text().includes('DELETE ALL STORED PAGES'))?.trigger('click')

    expect(wrapper.emitted('startNew')).toHaveLength(1)
    expect(wrapper.emitted('loadSession')?.[0]).toEqual(['42'])
    expect(wrapper.emitted('deleteAll')).toHaveLength(1)
    wrapper.unmount()
  })
})
