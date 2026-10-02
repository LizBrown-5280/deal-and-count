import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SetupWizardPanel from './SetupWizard.vue'

const mountSetup = () => mount(SetupWizardPanel, { props: { mode: 'adaptive' }, attachTo: document.body })

const flatPlayerInputs = (wrapper: ReturnType<typeof mountSetup>) => wrapper.findAll('input[placeholder="Player Name"]')

async function enterPlayers(wrapper: ReturnType<typeof mountSetup>, names: string[]) {
  for (const [index, name] of names.entries()) {
    const input = flatPlayerInputs(wrapper)[index]
    await input?.setValue(name)
    if (index < names.length - 1) await input?.trigger('keydown', { key: 'Enter' })
  }
}

describe('SetupWizardPanel keyboard player entry', () => {
  it('adds and focuses a new row when Enter is pressed on a filled final name', async () => {
    const wrapper = mountSetup()
    const inputs = flatPlayerInputs(wrapper)

    await inputs[1]?.setValue('Sam')
    await inputs[1]?.trigger('keydown', { key: 'Enter' })

    expect(flatPlayerInputs(wrapper)).toHaveLength(3)
    expect(document.activeElement).toBe(flatPlayerInputs(wrapper)[2]?.element)
  })

  it('removes an empty row when its X receives Tab and moves to Start Scoring', async () => {
    const wrapper = mountSetup()
    await flatPlayerInputs(wrapper)[0]?.setValue('Alex')
    await wrapper.findAll('button').filter(button => button.text() === '✕')[1]?.trigger('keydown', { key: 'Tab' })

    expect(flatPlayerInputs(wrapper)).toHaveLength(1)
    expect(document.activeElement).toBe(wrapper.get('button[type="submit"]').element)
  })

  it('allows Tab from a filled X to continue to Add Player', async () => {
    const wrapper = mountSetup()
    await enterPlayers(wrapper, ['Alex', 'Sam'])
    const removeButtons = wrapper.findAll('button').filter(button => button.text() === '✕')

    const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true })
    await removeButtons[1]?.element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(wrapper.findAll('button').some(button => button.text() === '+ Add Player')).toBe(true)
  })

  it('adds and focuses a row when Add Player is clicked', async () => {
    const wrapper = mountSetup()
    await flatPlayerInputs(wrapper)[0]?.setValue('Alex')
    const addPlayerButton = wrapper.findAll('button').find(button => button.text() === '+ Add Player')
    await addPlayerButton?.trigger('click')

    expect(flatPlayerInputs(wrapper)).toHaveLength(3)
    expect(document.activeElement).toBe(flatPlayerInputs(wrapper)[2]?.element)
  })

  it('removes empty player inputs before emitting setup', async () => {
    const wrapper = mountSetup()
    await flatPlayerInputs(wrapper)[0]?.setValue('Alex')
    await flatPlayerInputs(wrapper)[1]?.setValue('Sam')
    await wrapper.get('button[type="submit"]').trigger('submit')

    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({ playerNames: ['Alex', 'Sam'] })
  })

  it('submits grouped individual scoring with block seating', async () => {
    const wrapper = mountSetup()
    await wrapper.findAll('button').find(button => button.text() === 'GROUP SCORING')?.trigger('click')
    await wrapper.findAll('button').find(button => button.text() === 'SITTING TOGETHER (BLOCK)')?.trigger('click')

    const inputs = flatPlayerInputs(wrapper)
    await inputs[0]?.setValue('Alex')
    await inputs[2]?.setValue('Sam')
    await wrapper.get('button[type="submit"]').trigger('submit')

    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({
      config: { reportingMode: 'individual_inputs', groupingStyle: 'block_seats', totalGroups: 2 },
      playerNames: ['Alex', 'Sam'],
      structuredGroups: [
        { id: 'g1', name: 'Group 1', players: ['Alex'] },
        { id: 'g2', name: 'Group 2', players: ['Sam'] }
      ]
    })
  })

  it('submits shared group scoring with the entered group rosters', async () => {
    const wrapper = mountSetup()
    await wrapper.findAll('button').find(button => button.text() === 'GROUP SCORING')?.trigger('click')
    await wrapper.findAll('button').find(button => button.text() === 'SINGLE GROUP INPUT')?.trigger('click')

    const inputs = flatPlayerInputs(wrapper)
    await inputs[0]?.setValue('Alex')
    await inputs[2]?.setValue('Sam')
    await wrapper.get('button[type="submit"]').trigger('submit')

    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({
      config: { reportingMode: 'shared_team_input', groupingStyle: 'alternating_seats', totalGroups: 2 },
      playerNames: ['Alex', 'Sam'],
      structuredGroups: [
        { name: 'Group 1', players: ['Alex'] },
        { name: 'Group 2', players: ['Sam'] }
      ]
    })
  })
})
