import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FinalLeaderBoard from './FinalLeaderBoard.vue'

describe('final leaderboard', () => {
  it('shows members without seat or scorekeeper titles in team mode', () => {
    const wrapper = mount(FinalLeaderBoard, {
      props: {
        teamMode: true,
        entries: [
          { displayName: 'Team: Fire', totalScore: 20, members: ['Alex', 'Sam'] },
          { displayName: 'Team: Ice', totalScore: 10 },
        ],
      },
    })
    expect(wrapper.text()).toContain('Alex · Sam')
    expect(wrapper.text()).toContain('Team members not recorded for this game.')
    expect(wrapper.text()).not.toContain('Seat 1')
    expect(wrapper.text()).not.toContain('Scorekeeper')
  })

  it('retains individual player titles', () => {
    const wrapper = mount(FinalLeaderBoard, {
      props: { entries: [{ displayName: 'Alex', totalScore: 10 }, { displayName: 'Sam', totalScore: 5 }] },
    })
    expect(wrapper.text()).toContain('Seat 1')
    expect(wrapper.text()).toContain('Scorekeeper')
  })
})
