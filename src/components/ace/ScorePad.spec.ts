import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AceScorePad from './ScorePad.vue'
import AddLatePlayerModal from './AddLatePlayerModal.vue'
import FinalLeaderBoard from '@/components/FinalLeaderBoard.vue'
import FinalWinnerPanel from '@/components/FinalWinnerPanel.vue'
import { useGameSessionStore, type ACEConfig } from '@/stores/gameSession'

const config: ACEConfig = {
  mode: 'swipe',
  winCondition: 'lowest_wins',
  reportingMode: 'individual_inputs',
  groupingStyle: 'single_person_scoring',
  totalRounds: 3,
  useQuickFill: false,
  quickFillAmount: -10
}

const mountScorePad = (pinia: ReturnType<typeof createPinia>, readOnly = false) => mount(AceScorePad, {
  props: { readOnly },
  global: { plugins: [pinia] },
  attachTo: document.body
})

const prepareRound = (roundNumber: number, includeAllScores = true) => {
  const store = useGameSessionStore()
  const round = store.rounds.find(item => item.roundNumber === roundNumber)
  if (round) Object.assign(round.scores, includeAllScores ? { '1': -10, '2': 5 } : { '1': -10 })
  return store
}

describe('AceScorePad end-game workflows', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('shows the winner overlay after validating the final round', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam'])
    prepareRound(1)
    store.completeCurrentRound()
    prepareRound(2)
    store.completeCurrentRound()
    prepareRound(3)

    const wrapper = mountScorePad(pinia)
    await wrapper.findAll('button').find(button => button.text() === 'See Final Scores')?.trigger('click')

    expect(store.isCompleted).toBe(true)
    expect(document.body.textContent).toContain('Match Champion')
    wrapper.unmount()
  })

  it('keeps the final round open and shows validation errors when scores are missing', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam'])
    prepareRound(1)
    store.completeCurrentRound()
    prepareRound(2)
    store.completeCurrentRound()
    prepareRound(3, false)

    const wrapper = mountScorePad(pinia)
    await wrapper.findAll('button').find(button => button.text() === 'See Final Scores')?.trigger('click')

    expect(store.isCompleted).toBe(false)
    expect(wrapper.text()).toContain('All scores must be entered')
    expect(document.body.textContent).not.toContain('Match Champion')
    wrapper.unmount()
  })

  it('clears round validation messages independently as scores satisfy each condition', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam'])

    const wrapper = mountScorePad(pinia)
    await wrapper.findAll('button').find(button => button.text().startsWith('Next Round'))?.trigger('click')
    expect(wrapper.text()).toContain('A winner must be chosen')
    expect(wrapper.text()).toContain('All scores must be entered')

    const firstPlayerInputs = wrapper.findAll('tbody tr')[0]?.findAll('input[type="number"]')
    const secondPlayerInputs = wrapper.findAll('tbody tr')[1]?.findAll('input[type="number"]')
    await firstPlayerInputs?.[0]?.setValue('-10')

    expect(wrapper.text()).not.toContain('A winner must be chosen')
    expect(wrapper.text()).toContain('All scores must be entered')

    await secondPlayerInputs?.[0]?.setValue('5')
    expect(wrapper.text()).not.toContain('All scores must be entered')
    wrapper.unmount()
  })

  it('clears final-round validation messages as the See Final Scores column is corrected', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam'])
    prepareRound(1)
    store.completeCurrentRound()
    prepareRound(2)
    store.completeCurrentRound()
    const finalRound = store.rounds.find(round => round.roundNumber === 3)
    if (finalRound) Object.assign(finalRound.scores, { '1': 5, '2': null })

    const wrapper = mountScorePad(pinia)
    await wrapper.findAll('button').find(button => button.text() === 'See Final Scores')?.trigger('click')
    expect(wrapper.text()).toContain('A winner must be chosen')
    expect(wrapper.text()).toContain('All scores must be entered')

    const firstPlayerInputs = wrapper.findAll('tbody tr')[0]?.findAll('input[type="number"]')
    const secondPlayerInputs = wrapper.findAll('tbody tr')[1]?.findAll('input[type="number"]')
    await firstPlayerInputs?.[2]?.setValue('-10')
    expect(wrapper.text()).not.toContain('A winner must be chosen')
    expect(wrapper.text()).toContain('All scores must be entered')

    await secondPlayerInputs?.[2]?.setValue('5')
    expect(wrapper.text()).not.toContain('All scores must be entered')
    expect(store.isCompleted).toBe(false)
    wrapper.unmount()
  })

  it('renders completed sessions as read-only scorepads', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam'])
    store.isCompleted = true

    const wrapper = mountScorePad(pinia, true)
    expect(wrapper.findAll('input[type="number"]').every(input => input.attributes('disabled') !== undefined)).toBe(true)
    expect(wrapper.text()).toContain('Completed game')
    wrapper.unmount()
  })

  it('shows a completed player name without offering editing or deletion', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alexandria Montgomery', 'Sam'])
    store.isCompleted = true

    const wrapper = mountScorePad(pinia, true)
    await wrapper.get('button[aria-label="View player Alexandria Montgomery"]').trigger('click')

    const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-label="Player details"]')
    expect(dialog?.textContent).toContain('Alexandria Montgomery')
    expect(dialog?.querySelector('input')).toBeNull()
    expect(dialog?.textContent).not.toContain('Delete Player')
    expect(dialog?.textContent).not.toContain('Update Player')
    expect(wrapper.find('[data-starter-control]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('leaves group-scoring names unchanged', () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession({ ...config, mode: 'adaptive', groupingStyle: 'alternating_seats', totalGroups: 2 }, ['Alex', 'Sam'])

    const wrapper = mountScorePad(pinia)
    expect(wrapper.find('button[aria-label="Update player Alex"]').exists()).toBe(false)
    expect(wrapper.find('[data-starter-control]').exists()).toBe(false)
    expect(() => store.setFirstStarter(2)).toThrow('The starting player cannot be changed')
    expect(wrapper.text()).toContain('Alex')
    expect(wrapper.findAll('button').some(button => button.text() === '+ Add Player')).toBe(true)
    wrapper.unmount()
  })

  it('hides Add Player when drop-ins are off and retains legacy behavior when unset', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession({ ...config, allowDropIns: false }, ['Alex', 'Sam'])
    const wrapper = mountScorePad(pinia)
    expect(wrapper.findAll('button').some(button => button.text() === '+ Add Player')).toBe(false)
    store.config.allowDropIns = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('button').some(button => button.text() === '+ Add Player')).toBe(true)
    delete store.config.allowDropIns
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('button').some(button => button.text() === '+ Add Player')).toBe(true)
    wrapper.unmount()
  })

  it.each([
    { reportingMode: 'individual_inputs', groupingStyle: 'alternating_seats' },
    { reportingMode: 'individual_inputs', groupingStyle: 'block_seats' },
    { reportingMode: 'shared_team_input', groupingStyle: 'alternating_seats' },
  ] as const)('hides Add Player in team mode when drop-ins are off: $reportingMode, $groupingStyle', teamMode => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(
      { ...config, ...teamMode, mode: 'adaptive', totalGroups: 2, allowDropIns: false },
      ['Alex', 'Sam'],
      [{ name: 'Team 1', players: ['Alex'] }, { name: 'Team 2', players: ['Sam'] }]
    )
    const wrapper = mountScorePad(pinia)
    expect(wrapper.findAll('button').some(button => button.text() === '+ Add Player')).toBe(false)
    wrapper.unmount()
  })

  it('labels team choices when adding a player to a team game', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(
      { ...config, mode: 'adaptive', groupingStyle: 'block_seats', totalGroups: 2 },
      ['Alex', 'Sam'],
      [{ name: 'Group 1', players: ['Alex'] }, { name: 'Group 2', players: ['Sam'] }]
    )
    const wrapper = mountScorePad(pinia)
    const modal = wrapper.findComponent(AddLatePlayerModal)
    expect(modal.props('groupNames')).toEqual(['Team 1', 'Team 2'])
    await wrapper.findAll('button').find(button => button.text() === '+ Add Player')!.trigger('click')
    const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-label="Add player"]')!
    const name = dialog.querySelector<HTMLInputElement>('input[placeholder="Enter a name"]')!
    name.value = 'Taylor'
    name.dispatchEvent(new Event('input'))
    const add = [...dialog.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Add Player')!
    add.click()
    await wrapper.vm.$nextTick()
    expect(dialog.querySelector('[role="alert"]')?.textContent).toBe('Choose a team.')
    const select = dialog.querySelector<HTMLSelectElement>('select')!
    expect(select.textContent).toContain('Choose a team')
    select.value = '1'
    select.dispatchEvent(new Event('change'))
    await wrapper.vm.$nextTick()
    add.click()
    await wrapper.vm.$nextTick()
    expect(store.players.find(player => player.playerName === 'Taylor')?.assignedTeamId).toBe(2)
    wrapper.unmount()
  })

  it('ranks individually scored teams by combined totals and shows their members', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(
      { ...config, mode: 'adaptive', winCondition: 'highest_wins', groupingStyle: 'block_seats', totalGroups: 2 },
      ['Alex', 'Sam', 'Jamie', 'Taylor'],
      [{ name: 'Fire', players: ['Alex', 'Sam'] }, { name: 'Ice', players: ['Jamie', 'Taylor'] }]
    )
    store.loadPersistedSession('adaptive')
    store.updateCellScore(1, '1', 10)
    store.updateCellScore(1, '2', 1)
    store.updateCellScore(1, '3', 7)
    store.updateCellScore(1, '4', 7)
    store.completeCurrentRound()
    const wrapper = mountScorePad(pinia)
    await wrapper.findAll('button').find(button => button.text() === 'End Game')!.trigger('click')
    document.querySelector<HTMLButtonElement>('[role="dialog"] button.bg-rose-500')!.click()
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(FinalLeaderBoard).props('entries')).toEqual([
      { displayName: 'Team: Ice', totalScore: 14, members: ['Jamie', 'Taylor'] },
      { displayName: 'Team: Fire', totalScore: 11, members: ['Alex', 'Sam'] },
    ])
    expect(wrapper.text()).not.toContain('Scorekeeper')
    wrapper.unmount()
  })

  it.each(['shared_team_input', 'individual_inputs'] as const)(
    'omits the prefix only for default team names in %s results',
    async reportingMode => {
      const pinia = createPinia()
      setActivePinia(pinia)
      const store = useGameSessionStore()
      store.initializeSession(
        { ...config, mode: 'adaptive', reportingMode, groupingStyle: 'block_seats', totalGroups: 2 },
        ['Alex', 'Sam'],
        [{ name: 'Team 1', players: ['Alex'] }, { name: 'Ice', players: ['Sam'] }]
      )
      store.completeCurrentRound()
      const wrapper = mountScorePad(pinia)
      await wrapper.findAll('button').find(button => button.text() === 'End Game')!.trigger('click')
      document.querySelector<HTMLButtonElement>('[role="dialog"] button.bg-rose-500')!.click()
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent(FinalLeaderBoard).props('entries').map(entry => entry.displayName))
        .toEqual(['Team 1', 'Team: Ice'])
      wrapper.unmount()
    }
  )

  it('announces the winning team based on combined scores', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(
      { ...config, mode: 'adaptive', winCondition: 'highest_wins', groupingStyle: 'alternating_seats', totalGroups: 2, totalRounds: 1 },
      ['Alex', 'Sam', 'Jamie', 'Taylor']
    )
    store.updateCellScore(1, '1', 10)
    store.updateCellScore(1, '2', 7)
    store.updateCellScore(1, '3', 1)
    store.updateCellScore(1, '4', 7)
    const wrapper = mountScorePad(pinia)
    await wrapper.findAll('button').find(button => button.text() === 'See Final Scores')!.trigger('click')
    expect(wrapper.findComponent(FinalWinnerPanel).props()).toMatchObject({ winnerName: 'Team 2', winnerScore: 14 })
    wrapper.unmount()
  })

  it('requires confirmation before ending a game early', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam'])
    prepareRound(1)
    store.completeCurrentRound()

    const wrapper = mountScorePad(pinia)
    await wrapper.findAll('button').find(button => button.text() === 'End Game')?.trigger('click')

    expect(document.body.textContent).toContain('End this score page?')
    expect(store.isCompleted).toBe(false)

    const confirmButton = document.querySelector<HTMLButtonElement>('[role="dialog"] button.bg-rose-500')
    confirmButton?.click()
    await wrapper.vm.$nextTick()
    expect(store.isCompleted).toBe(true)
    expect(wrapper.text()).toContain('Cast & Standing Tallies')
    wrapper.unmount()
  })

  it('moves from the winner overlay to the final leaderboard after ten seconds', async () => {
    vi.useFakeTimers()
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam'])
    prepareRound(1)
    store.completeCurrentRound()
    prepareRound(2)
    store.completeCurrentRound()
    prepareRound(3)

    const wrapper = mountScorePad(pinia)
    await wrapper.findAll('button').find(button => button.text() === 'See Final Scores')?.trigger('click')
    expect(document.body.textContent).toContain('Match Champion')

    vi.advanceTimersByTime(10000)
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Cast & Standing Tallies')
    expect(document.body.textContent).not.toContain('Match Champion')
    wrapper.unmount()
    vi.useRealTimers()
  })
})
