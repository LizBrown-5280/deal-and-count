import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SetupWizardPanel from './SetupWizard.vue'

const mountSetup = (mode: 'swipe' | 'adaptive' = 'adaptive') => mount(SetupWizardPanel, { props: { mode }, attachTo: document.body })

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

  it('removes all empty player rows when tabbing forward from an empty row X', async () => {
    const wrapper = mountSetup()
    const addPlayerButton = wrapper.findAll('button').find(button => button.text() === '+ Add Player')
    await addPlayerButton?.trigger('click')
    await addPlayerButton?.trigger('click')
    await addPlayerButton?.trigger('click')
    await addPlayerButton?.trigger('click')
    await flatPlayerInputs(wrapper)[0]?.setValue('Alex')
    await flatPlayerInputs(wrapper)[1]?.setValue('Sam')

    const removeButtons = wrapper.findAll('button').filter(button => button.text() === '✕')
    await removeButtons[2]?.trigger('keydown', { key: 'Tab' })

    expect(flatPlayerInputs(wrapper)).toHaveLength(2)
    expect(flatPlayerInputs(wrapper).map(input => (input.element as HTMLInputElement).value)).toEqual(['Alex', 'Sam'])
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
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')?.trigger('click')
    await wrapper.findAll('button').find(button => button.text() === 'SITTING TOGETHER (BLOCK)')?.trigger('click')

    const inputs = flatPlayerInputs(wrapper)
    await inputs[0]?.setValue('Alex')
    await inputs[2]?.setValue('Sam')
    await wrapper.get('button[type="submit"]').trigger('submit')

    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({
      config: { reportingMode: 'individual_inputs', groupingStyle: 'block_seats', totalGroups: 2 },
      playerNames: ['Alex', 'Sam'],
      structuredGroups: [
        { id: 'g1', name: 'Team 1', players: ['Alex'] },
        { id: 'g2', name: 'Team 2', players: ['Sam'] }
      ]
    })
  })

  it('submits shared group scoring with the entered group rosters', async () => {
    const wrapper = mountSetup()
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')?.trigger('click')
    await wrapper.findAll('button').find(button => button.text() === 'SINGLE TEAM INPUT')?.trigger('click')

    const inputs = flatPlayerInputs(wrapper)
    await inputs[0]?.setValue('Alex')
    await inputs[2]?.setValue('Sam')
    await wrapper.get('button[type="submit"]').trigger('submit')

    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({
      config: { reportingMode: 'shared_team_input', groupingStyle: 'alternating_seats', totalGroups: 2 },
      playerNames: ['Alex', 'Sam'],
      structuredGroups: [
        { name: 'Team 1', players: ['Alex'] },
        { name: 'Team 2', players: ['Sam'] }
      ]
    })
  })

  it('uses team wording for setup, validation, and new default names', async () => {
    const wrapper = mountSetup()
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')?.trigger('click')
    const teamCount = wrapper.findAll('label').find(label => label.text().includes('Number of Teams'))!.get('input')
    await teamCount.setValue('1')
    expect(wrapper.get('[role="alert"]').text()).toBe('A team game needs at least two teams.')
    await teamCount.setValue('3')
    await wrapper.findAll('button').find(button => button.text() === 'SINGLE TEAM INPUT')?.trigger('click')
    expect(wrapper.text()).toContain('Team Assignments')
    expect(wrapper.findAll('button[aria-label^="Edit Team"]').map(button => button.attributes('aria-label')))
      .toEqual(['Edit Team 1 name', 'Edit Team 2 name', 'Edit Team 3 name'])
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toBe('Add players to at least two teams.')
    wrapper.unmount()
  })

  it('edits team names explicitly and prevents starting with an unfinished edit', async () => {
    const wrapper = mountSetup()
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')!.trigger('click')
    await wrapper.findAll('button').find(button => button.text() === 'SINGLE TEAM INPUT')!.trigger('click')
    await flatPlayerInputs(wrapper)[0]!.setValue('Alex')
    await flatPlayerInputs(wrapper)[2]!.setValue('Sam')

    await wrapper.get('button[aria-label="Edit Team 1 name"]').trigger('click')
    const nameInput = wrapper.get<HTMLInputElement>('input[aria-label="Team name for Team 1"]')
    expect(document.activeElement).toBe(nameInput.element)
    await nameInput.setValue(' ')
    await wrapper.get('button[aria-label="Save name for Team 1"]').trigger('click')
    expect(wrapper.get('[role="alert"]').text()).toBe('Enter a team name.')
    await nameInput.setValue('  wild cards  ')
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.emitted('complete')).toBeUndefined()
    expect(wrapper.text()).toContain('Save or cancel the team name edits before starting.')
    await nameInput.trigger('keydown', { key: 'Enter' })
    expect(wrapper.find('input[aria-label="Team name for Team 1"]').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('button[aria-label="Edit Wild Cards name"]').element)

    await wrapper.get('button[aria-label="Edit Team 2 name"]').trigger('click')
    await wrapper.get('input[aria-label="Team name for Team 2"]').setValue('Discarded')
    await wrapper.findAll('button').find(button => button.text() === 'INDIVIDUAL SCORING')!.trigger('click')
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.text()).toContain('Return to Team Assignments to save or cancel the team name edits.')
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')!.trigger('click')
    await wrapper.get('input[aria-label="Team name for Team 2"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('button[aria-label="Edit Team 2 name"]').exists()).toBe(true)
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({
      structuredGroups: [{ name: 'Wild Cards' }, { name: 'Team 2' }],
    })
    wrapper.unmount()
  })

  it('uses the team name editor for individually scored block seating', async () => {
    const wrapper = mountSetup()
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')!.trigger('click')
    await wrapper.findAll('button').find(button => button.text() === 'SITTING TOGETHER (BLOCK)')!.trigger('click')
    await flatPlayerInputs(wrapper)[0]!.setValue('Alex')
    await flatPlayerInputs(wrapper)[2]!.setValue('Sam')

    await wrapper.get('button[aria-label="Edit Team 1 name"]').trigger('click')
    const nameInput = wrapper.get<HTMLInputElement>('input[aria-label="Team name for Team 1"]')
    expect(document.activeElement).toBe(nameInput.element)
    await nameInput.setValue(' ')
    await wrapper.get('button[aria-label="Save name for Team 1"]').trigger('click')
    expect(wrapper.get('[role="alert"]').text()).toBe('Enter a team name.')
    await nameInput.setValue('  fire  ')
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.emitted('complete')).toBeUndefined()
    expect(wrapper.text()).toContain('Save or cancel the team name edits before starting.')
    await nameInput.trigger('keydown', { key: 'Enter' })
    expect(document.activeElement).toBe(wrapper.get('button[aria-label="Edit Fire name"]').element)

    await wrapper.get('button[aria-label="Edit Team 2 name"]').trigger('click')
    await wrapper.get('input[aria-label="Team name for Team 2"]').setValue('Ice')
    await wrapper.findAll('button').find(button => button.text() === 'ALTERNATING SEATS')!.trigger('click')
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.text()).toContain('Return to Team Assignments to save or cancel the team name edits.')
    await wrapper.findAll('button').find(button => button.text() === 'SITTING TOGETHER (BLOCK)')!.trigger('click')
    await wrapper.get('input[aria-label="Team name for Team 2"]').trigger('keydown', { key: 'Escape' })
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({
      config: { reportingMode: 'individual_inputs', groupingStyle: 'block_seats' },
      structuredGroups: [{ name: 'Fire', players: ['Alex'] }, { name: 'Team 2', players: ['Sam'] }]
    })
    wrapper.unmount()
  })

  it('uses the Swipe preset limit without showing an editable Max Players setting', () => {
    const wrapper = mountSetup('swipe')

    expect(wrapper.findAll('legend').find(legend => legend.text().startsWith('Players'))?.text()).toContain('(max 8)')
    expect(wrapper.findAll('label').some(label => label.text().includes('Max Players'))).toBe(false)
    expect(wrapper.findAll('legend').some(legend => legend.text() === 'Rounds & Max Players')).toBe(false)
  })

  it.each(['adaptive', 'swipe'] as const)('defaults drop-ins on and submits the selected setting for %s', async mode => {
    const wrapper = mountSetup(mode)
    const dropIns = wrapper.get<HTMLInputElement>('input[aria-label="Allow Drop-Ins"]')
    expect(dropIns.element.checked).toBe(true)
    await dropIns.setValue(false)
    await flatPlayerInputs(wrapper)[0]!.setValue('Alex')
    await flatPlayerInputs(wrapper)[1]!.setValue('Sam')
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({ config: { allowDropIns: false } })
    wrapper.unmount()
  })

  it('explains how drop-ins affect alternating team seating', async () => {
    const wrapper = mountSetup()
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')!.trigger('click')
    expect(wrapper.text()).toContain('Choose a team and seat for each drop-in; seating may no longer alternate.')
    await wrapper.get('input[aria-label="Allow Drop-Ins"]').setValue(false)
    expect(wrapper.text()).not.toContain('Choose a team and seat for each drop-in; seating may no longer alternate.')
    wrapper.unmount()
  })

  it('requires at least two teams when restoring drop-in team assignments', async () => {
    const wrapper = mount(SetupWizardPanel, {
      props: {
        mode: 'adaptive',
        initialSetup: {
          config: {
            mode: 'adaptive', winCondition: 'highest_wins', reportingMode: 'individual_inputs',
            groupingStyle: 'alternating_seats', totalRounds: 8, totalGroups: 2,
            useQuickFill: false, quickFillAmount: -10
          },
          playerNames: ['Sam', 'Taylor'],
          assignedTeamIds: [2, 2]
        }
      }
    })
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toBe('Add players to at least two teams.')
    await wrapper.findAll('button').find(button => button.text() === '+ Add Player')!.trigger('click')
    await flatPlayerInputs(wrapper)[2]!.setValue('Alex')
    await wrapper.get('button[type="submit"]').trigger('submit')
    expect(wrapper.emitted('complete')?.[0]?.[0]).toMatchObject({ assignedTeamIds: [2, 2, null] })
    wrapper.unmount()
  })

  it('allows exactly eight Swipe player inputs and leaves the add button enabled at the limit', async () => {
    const wrapper = mountSetup('swipe')
    const addPlayerButton = wrapper.findAll('button').find(button => button.text() === '+ Add Player')

    for (let index = 0; index < 6; index++) {
      await addPlayerButton?.trigger('click')
    }

    expect(flatPlayerInputs(wrapper)).toHaveLength(8)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)

    await addPlayerButton?.trigger('click')

    expect(flatPlayerInputs(wrapper)).toHaveLength(8)
    expect(addPlayerButton?.attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toBe('Max players added')

    await wrapper.findAll('button').filter(button => button.text() === '✕')[7]?.trigger('click')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    await addPlayerButton?.trigger('click')
    expect(flatPlayerInputs(wrapper)).toHaveLength(8)
  })

  it('keeps Add Player enabled but prevents adding beyond the configured ACE limit', async () => {
    const wrapper = mountSetup()
    expect(wrapper.findAll('legend').find(legend => legend.text().startsWith('Players'))?.text()).toBe('Players')

    const maxPlayersLabel = wrapper.findAll('label').find(label => label.text().includes('Max Players'))
    await maxPlayersLabel?.get('input').setValue('3')

    expect(wrapper.findAll('legend').find(legend => legend.text().startsWith('Players'))?.text()).toContain('(max 3)')

    const addPlayerButton = wrapper.findAll('button').find(button => button.text() === '+ Add Player')
    await addPlayerButton?.trigger('click')
    await addPlayerButton?.trigger('click')

    expect(flatPlayerInputs(wrapper)).toHaveLength(3)
    expect(addPlayerButton?.attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toBe('Max players added')
  })

  it('hides Add Player after the configured number of names have been entered', async () => {
    const wrapper = mountSetup()
    const maxPlayersInput = wrapper.findAll('label').find(label => label.text().includes('Max Players'))?.get('input')
    await maxPlayersInput?.setValue('3')

    const addPlayerButton = wrapper.findAll('button').find(button => button.text() === '+ Add Player')
    await addPlayerButton?.trigger('click')
    await flatPlayerInputs(wrapper)[0]?.setValue('Alex')
    await flatPlayerInputs(wrapper)[1]?.setValue('Sam')
    await flatPlayerInputs(wrapper)[2]?.setValue('Taylor')

    expect(wrapper.findAll('button').some(button => button.text() === '+ Add Player')).toBe(false)
  })

  it('hides every grouped Add Player control when the configured number of names have been entered', async () => {
    const wrapper = mountSetup()
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')?.trigger('click')
    await wrapper.findAll('button').find(button => button.text() === 'SINGLE TEAM INPUT')?.trigger('click')

    const maxPlayersInput = wrapper.findAll('label').find(label => label.text().includes('Max Players'))?.get('input')
    await maxPlayersInput?.setValue('4')
    const playerInputs = flatPlayerInputs(wrapper)
    await playerInputs[0]?.setValue('Alex')
    await playerInputs[1]?.setValue('Sam')
    await playerInputs[2]?.setValue('Taylor')
    await playerInputs[3]?.setValue('Jordan')

    expect(wrapper.findAll('button').some(button => button.text() === '+ Add Player to Team')).toBe(false)
  })

  it('opts the setup form and player-name fields out of browser autofill', () => {
    const wrapper = mountSetup()

    expect(wrapper.get('form').attributes('autocomplete')).toBe('off')
    expect(flatPlayerInputs(wrapper).every(input => input.attributes('autocomplete') === 'off')).toBe(true)
  })

  it('shows the limit warning when leaving Max Players after lowering it below existing roster slots', async () => {
    const wrapper = mountSetup()
    const addPlayerButton = wrapper.findAll('button').find(button => button.text() === '+ Add Player')
    for (let index = 0; index < 3; index++) await addPlayerButton?.trigger('click')

    const maxPlayersInput = wrapper.findAll('label').find(label => label.text().includes('Max Players'))?.get('input')
    await maxPlayersInput?.setValue('3')

    expect(flatPlayerInputs(wrapper)).toHaveLength(5)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)

    await maxPlayersInput?.trigger('blur')

    expect(wrapper.get('[role="alert"]').text()).toBe('Max players added')
    await addPlayerButton?.trigger('click')
    expect(flatPlayerInputs(wrapper)).toHaveLength(5)
    expect(wrapper.get('[role="alert"]').text()).toBe('Max players added')
  })

  it('blocks Start Scoring with the same warning if the limit is lowered below existing roster slots', async () => {
    const wrapper = mountSetup()
    const addPlayerButton = wrapper.findAll('button').find(button => button.text() === '+ Add Player')
    for (let index = 0; index < 3; index++) await addPlayerButton?.trigger('click')
    await flatPlayerInputs(wrapper)[0]?.setValue('Alex')
    await flatPlayerInputs(wrapper)[1]?.setValue('Sam')

    const maxPlayersInput = wrapper.findAll('label').find(label => label.text().includes('Max Players'))?.get('input')
    await maxPlayersInput?.setValue('3')

    const startScoringButton = wrapper.get('button[type="submit"]')
    expect(startScoringButton.attributes('disabled')).toBeUndefined()
    await startScoringButton.trigger('click')

    expect(wrapper.emitted('complete')).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toBe('Max players added')
    expect(flatPlayerInputs(wrapper)).toHaveLength(5)
  })

  it('shows the limit warning when Enter or phone Next attempts to add beyond ACE max', async () => {
    const wrapper = mountSetup()
    const maxPlayersInput = wrapper.findAll('label').find(label => label.text().includes('Max Players'))?.get('input')
    await maxPlayersInput?.setValue('3')

    const addPlayerButton = wrapper.findAll('button').find(button => button.text() === '+ Add Player')
    await addPlayerButton?.trigger('click')
    const finalPlayerInput = flatPlayerInputs(wrapper)[2]
    await finalPlayerInput?.setValue('Taylor')
    await finalPlayerInput?.trigger('keydown', { key: 'Enter' })

    expect(flatPlayerInputs(wrapper)).toHaveLength(3)
    expect(wrapper.get('[role="alert"]').text()).toBe('Max players added')
  })

  it('applies the configured ACE limit across grouped player add buttons', async () => {
    const wrapper = mountSetup()
    const maxPlayersLabel = wrapper.findAll('label').find(label => label.text().includes('Max Players'))
    await maxPlayersLabel?.get('input').setValue('5')
    await wrapper.findAll('button').find(button => button.text() === 'TEAM SCORING')?.trigger('click')
    await wrapper.findAll('button').find(button => button.text() === 'SINGLE TEAM INPUT')?.trigger('click')

    const addPlayerButtons = wrapper.findAll('button').filter(button => button.text() === '+ Add Player to Team')
    await addPlayerButtons[0]?.trigger('click')
    await addPlayerButtons[1]?.trigger('click')

    expect(flatPlayerInputs(wrapper)).toHaveLength(5)
    expect(wrapper.get('[role="alert"]').text()).toBe('Max players added')
  })
})
