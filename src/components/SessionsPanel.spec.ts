import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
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
          isResumable: true,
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

  it('groups resumable and read-only pages, preserving their order and actions', async () => {
    const wrapper = mount(SessionsPanel, {
      props: {
        historyRetentionDays: 90,
        sessions: [
          { id: 'old', date: 'Old', gameMode: 'CANASTA', status: 'Archived', summary: 'Old game', isResumable: false },
          { id: 'active', date: 'Today', gameMode: 'CANASTA', status: 'In Progress', summary: 'Active game', isResumable: true },
          { id: 'done', date: 'Yesterday', gameMode: 'CANASTA', status: 'Completed', summary: 'Finished game', isResumable: false },
        ],
      },
    })
    const sections = wrapper.findAll('section')
    expect(sections).toHaveLength(2)
    expect(sections[0]!.text()).toContain('Current Game(s)')
    expect(sections[0]!.text()).toContain('Active game')
    expect(sections[0]!.text()).not.toContain('Old game')
    expect(sections[1]!.text()).toContain('Historic Games')
    expect(sections[1]!.findAll('.group').map(row => row.text())).toEqual([
      expect.stringContaining('Old game'),
      expect.stringContaining('Finished game'),
    ])
    await sections[0]!.find('.group').trigger('click')
    await sections[1]!.findAll('.group')[1]!.trigger('click')
    expect(wrapper.emitted('loadSession')).toEqual([['active'], ['done']])
  })

  it('groups all resumable ACE games, including older unfinished games, separately from completed games', () => {
    setActivePinia(createPinia())
    localStorage.setItem('swipe_game_history', JSON.stringify([
      { id: 'finished', startedAt: 1, isCompleted: true, isActive: false },
      { id: 'unfinished', startedAt: 2, isCompleted: false, isActive: false, status: 'not_completed' },
      { id: 'paused', startedAt: Date.now(), isCompleted: false, isActive: false },
    ]))
    const wrapper = mount(SessionsPanel, { props: { mode: 'swipe', historyRetentionDays: 90 } })
    const sections = wrapper.findAll('section')
    expect(sections[0]!.text()).toContain('Current Game(s)')
    expect(sections[0]!.text()).toContain('Paused')
    expect(sections[0]!.text()).toContain('Not Completed')
    expect(sections[1]!.text()).toContain('Historic Games')
    expect(sections[1]!.text()).toContain('Completed')
    wrapper.unmount()
    localStorage.removeItem('swipe_game_history')
  })

  it.each([
    [1, '1 pt'],
    [-1, '-1 pt'],
    [0, '0 pts'],
    [2, '2 pts'],
  ])('formats a score of %i as %s in the game list', (score, expected) => {
    setActivePinia(createPinia())
    localStorage.setItem('swipe_game_history', JSON.stringify([{
      id: 'game',
      isCompleted: true,
      completedCleanly: true,
      finalScores: { 1: score },
      players: [{ seatIndex: 1, playerName: 'Alex' }],
    }]))
    const wrapper = mount(SessionsPanel, { props: { mode: 'swipe', historyRetentionDays: 90 } })
    expect(wrapper.find('section').text()).toContain(`Alex won • ${expected}`)
    expect(wrapper.find('section').text()).not.toContain(`${expected}s`)
    wrapper.unmount()
    localStorage.removeItem('swipe_game_history')
  })

  it('omits empty sections', async () => {
    const wrapper = mount(SessionsPanel, { props: { historyRetentionDays: 90, sessions: [] } })
    expect(wrapper.findAll('section')).toHaveLength(0)
    await wrapper.setProps({
      sessions: [{ id: 'done', date: 'Yesterday', gameMode: 'CANASTA', status: 'Completed', summary: 'Finished', isResumable: false }],
    })
    expect(wrapper.text()).toContain('Historic Games')
    expect(wrapper.text()).not.toContain('Current Game(s)')
  })
})
