import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AceScorePad from './AceScorePad.vue'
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
