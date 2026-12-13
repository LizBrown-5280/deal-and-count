import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SetupWizard from './SetupWizard.vue'
import TeamScoringSection from './TeamScoringSection.vue'
import TotalsOnlyColumn from './TotalsOnlyColumn.vue'
import TotalsLayout from './TotalsLayout.vue'
import { createEmptyCanastaHandInputs } from '@/types/canasta'

describe('Canasta setup', () => {
  it('validates player names and emits trimmed names, alternating teams, style, and starter', async () => {
    const wrapper = mount(SetupWizard)
    expect(wrapper.text()).toContain('Team Seating')
    expect(wrapper.text()).toContain('Track detailed scoring for both teams.')
    expect(wrapper.text()).toContain('Enter one total per team for each round.')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('[role="alert"]').text()).toBe('Enter a name for every player.')
    expect(wrapper.emitted('complete')).toBeUndefined()

    await wrapper.get('[aria-label="We player 1"]').setValue(' Alex ')
    await wrapper.get('[aria-label="Them player 2"]').setValue(' Sam ')
    await wrapper.get('[aria-label="We player 3"]').setValue('Jamie')
    await wrapper.get('[aria-label="Them player 4"]').setValue('Taylor')
    await wrapper.get('input[type="radio"][value="totalScoresOnly"]').setValue()
    await wrapper.get('select').setValue('3')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('complete')?.[0]?.[0]).toEqual({
      sessionType: 'totalScoresOnly',
      starterPlayerId: 3,
      players: [
        { id: 1, name: 'Alex', team: 'teamWe' },
        { id: 2, name: 'Sam', team: 'teamThey' },
        { id: 3, name: 'Jamie', team: 'teamWe' },
        { id: 4, name: 'Taylor', team: 'teamThey' },
      ],
    })
    wrapper.unmount()
  })

  it('creates an alternating six-player seating roster', async () => {
    const wrapper = mount(SetupWizard)
    await wrapper.findAll('button').find(button => button.text() === '6 Players')?.trigger('click')

    expect(wrapper.findAll('input[type="text"]')).toHaveLength(6)
    expect(wrapper.findAll('[aria-label^="We player "]')).toHaveLength(3)
    expect(wrapper.findAll('[aria-label^="Them player "]')).toHaveLength(3)
    wrapper.unmount()
  })
})

describe('Canasta scoring entry', () => {
  it('emits detailed score input changes and reflects the live total', async () => {
    const wrapper = mount(TeamScoringSection, {
      props: {
        teamLabel: 'We',
        teamName: 'North',
        modelValue: createEmptyCanastaHandInputs(),
      },
      global: { stubs: { CanastaTooltipModal: true } },
    })
    await wrapper.findAll('input[type="number"]')[0]?.setValue('2')
    await wrapper.vm.$nextTick()

    const value = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as ReturnType<typeof createEmptyCanastaHandInputs>
    expect(value.requirement7s).toBe(2)
    await wrapper.setProps({ modelValue: value })
    expect(wrapper.text()).toContain('10000')
    wrapper.unmount()
  })

  it('calculates and emits totals-only manual scores', async () => {
    const wrapper = mount(TotalsOnlyColumn, {
      props: {
        teamLabel: 'Them',
        teamName: 'South',
        modelValue: createEmptyCanastaHandInputs(),
      },
    })
    const inputs = wrapper.findAll('input[type="number"]')
    await inputs[0]?.setValue('1000')
    await inputs[1]?.setValue('250')
    await inputs[2]?.setValue('300')
    await wrapper.vm.$nextTick()

    const value = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as ReturnType<typeof createEmptyCanastaHandInputs>
    expect(value).toMatchObject({ manualBigCount: 1000, manualCardCount: 250, manualPenaltyCount: 300 })
    await wrapper.setProps({ modelValue: value })
    expect(wrapper.text()).toContain('950')
    wrapper.unmount()
  })
})

describe('Canasta totals ledger', () => {
  it('renders all rounds, team names, grand totals, and leader message', () => {
    const wrapper = mount(TotalsLayout, {
      props: {
        weTeamName: 'North',
        themTeamName: 'South',
        weScores: { hand1: 100, hand2: 200, hand3: 300, hand4: 400, grandTotal: 1000 },
        themScores: { hand1: 90, hand2: 190, hand3: 290, hand4: 390, grandTotal: 960 },
        leaderStatusMessage: 'North lead by 40 points',
      },
    })

    expect(wrapper.text()).toContain('North lead by 40 points')
    expect(wrapper.text()).toContain('Round 4')
    expect(wrapper.text()).toContain('North')
    expect(wrapper.text()).toContain('South')
    expect(wrapper.text()).toContain('1000')
    expect(wrapper.text()).toContain('960')
    wrapper.unmount()
  })
})
