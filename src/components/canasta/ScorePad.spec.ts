import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import ScorePad from './ScorePad.vue'
import ConfirmationModal from '@/components/ConfirmationModal.vue'
import FinalWinnerPanel from '@/components/FinalWinnerPanel.vue'
import FinalLeaderBoard from '@/components/FinalLeaderBoard.vue'
import { createEmptyCanastaSession } from '@/types/canasta'

const mountScorePad = (weScore: number, themScore: number) => {
  const session = createEmptyCanastaSession('totalScoresOnly')
  session.handState.hand1.teamWe.manualBigCount = weScore
  session.handState.hand1.teamThey.manualBigCount = themScore
  return mount(ScorePad, {
    props: {
      scoringMode: 'both_teams_totals',
      weTeamName: 'North',
      themTeamName: 'South',
      seatingPlayers: [
        { id: 1, name: 'Alex', team: 'teamWe' },
        { id: 2, name: 'Sam', team: 'teamThey' },
        { id: 3, name: 'Jamie', team: 'teamWe' },
        { id: 4, name: 'Taylor', team: 'teamThey' },
      ],
      handState: session.handState,
    },
    global: {
      plugins: [createPinia()],
      stubs: {
        ConfirmationModal: true,
        FinalWinnerPanel: true,
        FinalLeaderBoard: true,
        TotalsOnlyColumn: true,
      },
    },
  })
}

const requestEndGame = async (wrapper: ReturnType<typeof mountScorePad>) => {
  const endGameButton = wrapper.findAll('button').find(button => button.text() === 'End Game')
  await endGameButton?.trigger('click')
}

describe('Canasta scorepad completion', () => {
  it('requires confirmation and shows ranked standings without a winner reveal when ended early', async () => {
    const wrapper = mountScorePad(1200, 850)
    await requestEndGame(wrapper)

    const confirmation = wrapper.findComponent(ConfirmationModal)
    expect(confirmation.props('modelValue')).toBe(true)
    confirmation.vm.$emit('choice', 'confirm')
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('complete')).toHaveLength(1)
    expect(wrapper.findComponent(FinalWinnerPanel).exists()).toBe(false)
    expect(wrapper.findComponent(FinalLeaderBoard).props('entries')).toEqual([
      { displayName: 'Team We', totalScore: 1200, members: ['Alex', 'Jamie'] },
      { displayName: 'Team Them', totalScore: 850, members: ['Sam', 'Taylor'] },
    ])
    wrapper.unmount()
  })

  it('skips the winner reveal and opens standings for a tied game', async () => {
    const wrapper = mountScorePad(500, 500)
    await requestEndGame(wrapper)
    wrapper.findComponent(ConfirmationModal).vm.$emit('choice', 'confirm')
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent(FinalWinnerPanel).exists()).toBe(false)
    expect(wrapper.findComponent(FinalLeaderBoard).props('entries')).toEqual([
      { displayName: 'Team We', totalScore: 500, members: ['Alex', 'Jamie'] },
      { displayName: 'Team Them', totalScore: 500, members: ['Sam', 'Taylor'] },
    ])
    wrapper.unmount()
  })

  it('returns to the Canasta page shelf after closing early-end standings', async () => {
    const wrapper = mountScorePad(600, 300)
    await requestEndGame(wrapper)
    wrapper.findComponent(ConfirmationModal).vm.$emit('choice', 'confirm')
    await wrapper.vm.$nextTick()
    wrapper.findComponent(FinalLeaderBoard).vm.$emit('finish')

    expect(wrapper.emitted('finished')).toHaveLength(1)
    wrapper.unmount()
  })
})
