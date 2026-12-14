import { createPinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import CanastaView from './CanastaView.vue'
import ScorePad from '@/components/canasta/ScorePad.vue'
import ConfirmationModal from '@/components/ConfirmationModal.vue'
import FinalLeaderBoard from '@/components/FinalLeaderBoard.vue'
import SessionsPanel from '@/components/SessionsPanel.vue'

const mountCanastaView = () => mount(CanastaView, {
  attachTo: document.body,
  global: {
    plugins: [createPinia()],
    stubs: {
      GameHeader: true,
      UserSettingsModal: true,
      ConfirmationModal: true,
      FinalWinnerPanel: true,
      FinalLeaderBoard: true,
      CanastaTooltipModal: true,
    },
  },
})

const startPage = async (wrapper: ReturnType<typeof mountCanastaView>) => {
  await wrapper.findComponent(SessionsPanel).find('button').trigger('click')
  await wrapper.get('[aria-label="We player 1"]').setValue('Alex')
  await wrapper.get('[aria-label="Them player 2"]').setValue('Sam')
  await wrapper.get('[aria-label="We player 3"]').setValue('Jamie')
  await wrapper.get('[aria-label="Them player 4"]').setValue('Taylor')
  await wrapper.get('form').trigger('submit')
  await wrapper.vm.$nextTick()
}

const openSavedPage = async (wrapper: ReturnType<typeof mountCanastaView>) => {
  await wrapper.findComponent(SessionsPanel).find('.group').trigger('click')
  await wrapper.vm.$nextTick()
}

describe('Canasta session persistence', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('persists scoring through exit and resume', async () => {
    const wrapper = mountCanastaView()
    await startPage(wrapper)
    await wrapper.findComponent(ScorePad).find('input[type="number"]').setValue('2')
    await wrapper.vm.$nextTick()

    const savedBeforeExit = JSON.parse(localStorage.getItem('canasta_pages') || '[]')
    expect(savedBeforeExit[0].handState.hand1.teamWe.requirement7s).toBe(2)

    const exitButton = wrapper.findComponent(ScorePad).findAll('button').find(button => button.text().includes('🏠'))
    await exitButton?.trigger('click')
    expect(wrapper.findComponent(SessionsPanel).find('section').text()).toContain('Current Game(s)')
    await openSavedPage(wrapper)

    expect(wrapper.findComponent(ScorePad).find<HTMLInputElement>('input[type="number"]').element.value).toBe('2')
    wrapper.unmount()
  })

  it('restores an unfinished page previously archived by starting another game', async () => {
    const wrapper = mountCanastaView()
    await startPage(wrapper)
    await wrapper.findComponent(ScorePad).find('input[type="number"]').setValue('12')
    await wrapper.vm.$nextTick()
    wrapper.unmount()
    const pages = JSON.parse(localStorage.getItem('canasta_pages') || '[]')
    pages[0].readOnly = true
    pages[0].completed = false
    localStorage.setItem('canasta_pages', JSON.stringify(pages))

    const reopened = mountCanastaView()
    await reopened.vm.$nextTick()
    expect(reopened.findComponent(SessionsPanel).text()).toContain('Paused')
    await openSavedPage(reopened)
    expect(reopened.findComponent(ScorePad).props('readOnly')).toBe(false)
    expect(reopened.findComponent(ScorePad).find<HTMLInputElement>('input[type="number"]').element.value).toBe('12')
    reopened.unmount()
  })

  it('confirms clearing scores and restores setup, with cancel returning to the cleared page', async () => {
    const wrapper = mountCanastaView()
    await startPage(wrapper)
    await wrapper.findComponent(ScorePad).find('input[type="number"]').setValue('2')
    await wrapper.findComponent(ScorePad).findAll('button').find(button => button.text() === 'Back to Setup')!.trigger('click')
    const confirmation = wrapper.findAllComponents(ConfirmationModal).find(modal => modal.props('title') === 'Return to setup?')!
    expect(confirmation.props('modelValue')).toBe(true)
    confirmation.vm.$emit('choice', 'cancel')
    confirmation.vm.$emit('update:modelValue', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(ScorePad).find<HTMLInputElement>('input[type="number"]').element.value).toBe('2')

    await wrapper.findComponent(ScorePad).findAll('button').find(button => button.text() === 'Back to Setup')!.trigger('click')
    confirmation.vm.$emit('choice', 'confirm')
    confirmation.vm.$emit('update:modelValue', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.get<HTMLInputElement>('[aria-label="We player 1"]').element.value).toBe('Alex')
    await wrapper.findAll('button').find(button => button.text() === 'Cancel')!.trigger('click')
    expect(wrapper.findComponent(ScorePad).find<HTMLInputElement>('input[type="number"]').element.value).toBe('0')
    expect(JSON.parse(localStorage.getItem('canasta_pages') || '[]')).toHaveLength(1)
    wrapper.unmount()
  })

  it('remembers opening a later round even after returning to round one and resuming', async () => {
    const wrapper = mountCanastaView()
    await startPage(wrapper)
    await wrapper.findComponent(ScorePad).findAll('button').find(button => button.text() === 'Round 2')!.trigger('click')
    await wrapper.findComponent(ScorePad).findAll('button').find(button => button.text() === 'Round 1')!.trigger('click')
    await wrapper.findComponent(ScorePad).findAll('button').find(button => button.text() === 'Pause Game')!.trigger('click')
    await openSavedPage(wrapper)
    expect(wrapper.findComponent(ScorePad).text()).toContain('Pause Game')
    expect(wrapper.findComponent(ScorePad).text()).not.toContain('Back to Setup')
    wrapper.unmount()
  })

  it('protects legacy pages without a progress marker', async () => {
    const wrapper = mountCanastaView()
    await startPage(wrapper)
    await wrapper.findComponent(ScorePad).findAll('button').find(button => button.text().includes('🏠'))!.trigger('click')
    wrapper.unmount()
    const pages = JSON.parse(localStorage.getItem('canasta_pages') || '[]')
    delete pages[0].hasAdvanced
    localStorage.setItem('canasta_pages', JSON.stringify(pages))

    const reopened = mountCanastaView()
    await reopened.vm.$nextTick()
    await openSavedPage(reopened)
    expect(reopened.findComponent(ScorePad).text()).toContain('Pause Game')
    expect(reopened.findComponent(ScorePad).text()).not.toContain('Back to Setup')
    reopened.unmount()
  })

  it('persists completion as read-only and keeps completed status after resume', async () => {
    const wrapper = mountCanastaView()
    await startPage(wrapper)
    const scorePad = wrapper.findComponent(ScorePad)
    await scorePad.findAll('button').find(button => button.text() === 'End Game')?.trigger('click')

    const endConfirmation = wrapper.findAllComponents(ConfirmationModal)
      .find(modal => modal.props('title') === 'End this Canasta game?')
    expect(endConfirmation).toBeDefined()
    endConfirmation?.vm.$emit('choice', 'confirm')
    await wrapper.vm.$nextTick()
    wrapper.findComponent(FinalLeaderBoard).vm.$emit('finish')
    await wrapper.vm.$nextTick()

    const completedPage = JSON.parse(localStorage.getItem('canasta_pages') || '[]')[0]
    expect(completedPage).toMatchObject({ completed: true, readOnly: true })
    expect(wrapper.findComponent(SessionsPanel).text()).toContain('Completed')
    expect(wrapper.findComponent(SessionsPanel).find('section').text()).toContain('Historic Games')

    await openSavedPage(wrapper)
    expect(wrapper.findComponent(ScorePad).props('readOnly')).toBe(true)
    expect(wrapper.findComponent(ScorePad).props('completed')).toBe(true)
    expect(wrapper.findComponent(ScorePad).findAll('fieldset').every(fieldset => fieldset.attributes('disabled') !== undefined)).toBe(true)
    wrapper.unmount()
  })
})
