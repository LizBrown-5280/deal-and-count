import { describe, expect, it } from 'vitest'
import { createEmptyCanastaHandInputs } from '@/types/canasta'
import { scoreCanastaHand } from './scoring'

describe('scoreCanastaHand', () => {
  it('scores requirement books, red threes, bonuses, cards, and penalties', () => {
    const inputs = createEmptyCanastaHandInputs()
    inputs.requirement7s = 1
    inputs.requirementWilds = 2
    inputs.red3s = 9
    inputs.wentOut = true
    inputs.allRequirements = true
    inputs.cardCount = 120
    inputs.penaltyCount = 50

    const totals = scoreCanastaHand(inputs)

    expect(totals.bigCount).toBe(5000 + 5000 + 1200 + 200 + 11300)
    expect(totals.total).toBe(totals.bigCount + 120 - 50)
  })

  it('uses manual totals when any manual total is supplied', () => {
    const inputs = createEmptyCanastaHandInputs()
    inputs.manualBigCount = 12500
    inputs.manualCardCount = 380
    inputs.manualPenaltyCount = 90
    inputs.requirement7s = 4

    expect(scoreCanastaHand(inputs)).toEqual({
      bigCount: 12500,
      fastCount: 0,
      cardCount: 380,
      penaltyCount: 90,
      total: 12790,
    })
  })

  it('scores fast-count books', () => {
    const inputs = createEmptyCanastaHandInputs()
    inputs.fastClean10Books = 2
    inputs.fastClean5Books = 1
    inputs.fastCleanABooks = 1

    expect(scoreCanastaHand(inputs).fastCount).toBe(140 + 35 + 140)
  })
})
