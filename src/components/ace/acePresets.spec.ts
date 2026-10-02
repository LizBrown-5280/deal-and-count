import { describe, expect, it } from 'vitest'
import { getAcePreset } from './acePresets'

describe('ACE presets', () => {
  it('returns the preset for the requested game', () => {
    expect(getAcePreset('swipe')).toMatchObject({
      defaults: {
        scoringType: 'individual',
        pointCapture: 'individual_inputs',
        seatingArrangement: 'alternating',
        winCondition: 'lowest_wins',
        totalRounds: 12,
        maxPlayers: 8,
        useQuickFill: true,
        quickFillAmount: -10
      },
      hiddenSettings: ['scoringFramework', 'pointCapture', 'seatingArrangement', 'winCondition', 'roundCount']
    })
  })

  it('returns no preset for a configurable game', () => {
    expect(getAcePreset('adaptive')).toBeUndefined()
  })
})
