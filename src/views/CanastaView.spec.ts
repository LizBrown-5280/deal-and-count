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
    await openSavedPage(wrapper)

    expect(wrapper.findComponent(ScorePad).find<HTMLInputElement>('input[type="number"]').element.value).toBe('2')
    wrapper.unmount()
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

    await openSavedPage(wrapper)
    expect(wrapper.findComponent(ScorePad).props('readOnly')).toBe(true)
    expect(wrapper.findComponent(ScorePad).props('completed')).toBe(true)
    expect(wrapper.findComponent(ScorePad).findAll('fieldset').every(fieldset => fieldset.attributes('disabled') !== undefined)).toBe(true)
    wrapper.unmount()
  })
})
