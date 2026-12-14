import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AceScorePad from './ScorePad.vue'
import AddLatePlayerModal from './AddLatePlayerModal.vue'
import FinalLeaderBoard from '@/components/FinalLeaderBoard.vue'
import FinalWinnerPanel from '@/components/FinalWinnerPanel.vue'
import { useGameSessionStore, type ACEConfig } from '@/stores/gameSession'
import { useSwipeSettingsStore } from '@/stores/swipeSettings'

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

  it.each(['lowest_wins', 'highest_wins'] as const)('cycles whole-row totals sorting for %s without changing seating', async winCondition => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession({ ...config, winCondition, useQuickFill: true }, ['Alex', 'Sam', 'Jamie', 'Taylor'])
    const scores = [5, -10, 5, 2]
    scores.forEach((score, index) => store.updateCellScore(1, String(index + 1), score))
    const wrapper = mountScorePad(pinia)
    const names = () => wrapper.findAll('tbody .player-name-full').map(name => name.text())
    const sort = () => wrapper.get('th[aria-sort] button').trigger('click')
    const originalPlayers = JSON.stringify(store.players)
    const originalRounds = JSON.stringify(store.rounds)
    const quickFillNames = () => wrapper.findAll('.quick-fill-name').map(name => name.text())
    const originalQuickFill = quickFillNames()

    expect(names()).toEqual(['Alex', 'Sam', 'Jamie', 'Taylor'])
    await sort()
    expect(names()).toEqual(winCondition === 'lowest_wins'
      ? ['Sam', 'Taylor', 'Alex', 'Jamie'] : ['Alex', 'Jamie', 'Taylor', 'Sam'])
    expect(wrapper.get('th[aria-sort]').attributes('aria-sort')).toBe(winCondition === 'lowest_wins' ? 'ascending' : 'descending')
    for (const row of wrapper.findAll('tbody tr')) {
      const name = row.get('.player-name-full').text()
      const score = { Alex: '5', Sam: '-10', Jamie: '5', Taylor: '2' }[name]
      expect(row.get<HTMLInputElement>('input').element.value).toBe(score)
      expect(row.get('.sticky-total-right').text()).toBe(score)
    }
    expect(JSON.stringify(store.players)).toBe(originalPlayers)
    expect(JSON.stringify(store.rounds)).toBe(originalRounds)
    expect(quickFillNames()).toEqual(originalQuickFill)
    expect(wrapper.get('[data-starter-control]').attributes('aria-label')).toContain('Alex starts')
    await sort()
    expect(names()).toEqual(winCondition === 'lowest_wins'
      ? ['Alex', 'Jamie', 'Taylor', 'Sam'] : ['Sam', 'Taylor', 'Alex', 'Jamie'])
    await sort()
    expect(names()).toEqual(['Alex', 'Sam', 'Jamie', 'Taylor'])
    expect(wrapper.get('th[aria-sort]').attributes('aria-sort')).toBe('none')
    wrapper.unmount()
  })

  it('keeps sorted rows steady while totals change and uses fresh totals on the next click', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam'])
    store.updateCellScore(1, '1', 5)
    store.updateCellScore(1, '2', -10)
    const wrapper = mountScorePad(pinia)
    const names = () => wrapper.findAll('tbody .player-name-full').map(name => name.text())
    await wrapper.get('th[aria-sort] button').trigger('click')
    expect(names()).toEqual(['Sam', 'Alex'])
    await wrapper.findAll('tbody tr')[0]!.get('input').setValue('20')
    expect(names()).toEqual(['Sam', 'Alex'])
    expect(wrapper.findAll('tbody tr')[0]!.get('.sticky-total-right').text()).toBe('20')
    await wrapper.get('th[aria-sort] button').trigger('click')
    expect(names()).toEqual(['Sam', 'Alex'])
    wrapper.unmount()
  })

  it('resets sorting when the roster is moved, expanded, or reduced', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(config, ['Alex', 'Sam', 'Jamie'])
    const wrapper = mountScorePad(pinia)
    const sort = () => wrapper.get('th[aria-sort] button').trigger('click')
    const expectOriginal = () => {
      expect(wrapper.get('th[aria-sort]').attributes('aria-sort')).toBe('none')
      expect(wrapper.findAll('tbody .player-name-full').map(name => name.text())).toEqual(store.players.map(player => player.playerName))
    }
    await sort()
    store.updatePlayer(1, 'Alex', null)
    await wrapper.vm.$nextTick()
    expectOriginal()
    await sort()
    store.addLatePlayer({ playerName: 'Taylor', afterSeatIndex: null, joinCurrentRound: true, previousScoreMode: 'blank', groupIndex: null })
    await wrapper.vm.$nextTick()
    expectOriginal()
    await sort()
    store.deletePlayer(2)
    await wrapper.vm.$nextTick()
    expectOriginal()
    wrapper.unmount()
  })

  it.each(['individual_inputs', 'shared_team_input'] as const)('sorts existing %s team rows in either totals position', async reportingMode => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useGameSessionStore()
    store.initializeSession(
      { ...config, mode: 'adaptive', reportingMode, groupingStyle: 'block_seats', totalGroups: 2 },
      ['Alex', 'Sam'],
      [{ name: 'Fire', players: ['Alex'] }, { name: 'Ice', players: ['Sam'] }]
    )
    store.updateCellScore(1, reportingMode === 'shared_team_input' ? 'team_1' : '1', 10)
    store.updateCellScore(1, reportingMode === 'shared_team_input' ? 'team_2' : '2', 2)
    const wrapper = mountScorePad(pinia)
    for (const placement of ['end', 'rightOfPlayers'] as const) {
      useSwipeSettingsStore().settings.totalColumnPlacement = placement
      await wrapper.vm.$nextTick()
      await wrapper.get('th[aria-sort] button').trigger('click')
      expect(wrapper.findAll('tbody .player-name-full').map(name => name.text())).toEqual(
        reportingMode === 'shared_team_input' ? ['Team: Ice', 'Team: Fire'] : ['Sam', 'Alex']
      )
      await wrapper.get('th[aria-sort] button').trigger('click')
      await wrapper.get('th[aria-sort] button').trigger('click')
    }
    wrapper.unmount()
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
    store.completedRounds = config.totalRounds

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
