import type { CanastaHandInputs, CanastaHandTotals } from '@/types/canasta'
import { CANASTA_POINTS } from '@/services/canasta/canastaConstants'

function nonNegativeInteger(value: number | string | null | undefined): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0
}

function hasManualTotals(inputs: CanastaHandInputs): boolean {
  return [inputs.manualBigCount, inputs.manualCardCount, inputs.manualPenaltyCount]
    .some(value => value !== null && value !== undefined)
}

function redThreeTotal(value: number): number {
  const count = nonNegativeInteger(value)
  return Math.floor(count / 7) * CANASTA_POINTS.redThreeBook + (count % 7) * CANASTA_POINTS.redThree
}

export function scoreCanastaHand(inputs: CanastaHandInputs): CanastaHandTotals {
  if (hasManualTotals(inputs)) {
    const bigCount = nonNegativeInteger(inputs.manualBigCount)
    const cardCount = nonNegativeInteger(inputs.manualCardCount)
    const penaltyCount = nonNegativeInteger(inputs.manualPenaltyCount)
    return { bigCount, fastCount: 0, cardCount, penaltyCount, total: bigCount + cardCount - penaltyCount }
  }

  const bigCount =
    nonNegativeInteger(inputs.requirement7s) * CANASTA_POINTS.cleanSevens +
    nonNegativeInteger(inputs.requirement5s) * CANASTA_POINTS.cleanFives +
    nonNegativeInteger(inputs.requirementWilds) * CANASTA_POINTS.wilds +
    nonNegativeInteger(inputs.requirementCleans) * CANASTA_POINTS.clean +
    nonNegativeInteger(inputs.requirementDirtys) * CANASTA_POINTS.dirty +
    redThreeTotal(inputs.red3s) +
    (inputs.wentOut ? CANASTA_POINTS.wentOut : 0) +
    (inputs.allRequirements ? CANASTA_POINTS.allRequirements : 0)
  const fastCount =
    nonNegativeInteger(inputs.fastClean10Books) * CANASTA_POINTS.fastCleanTens +
    nonNegativeInteger(inputs.fastClean5Books) * CANASTA_POINTS.fastCleanFives +
    nonNegativeInteger(inputs.fastCleanABooks) * CANASTA_POINTS.fastCleanAces
  const cardCount = nonNegativeInteger(inputs.cardCount)
  const penaltyCount = nonNegativeInteger(inputs.penaltyCount)

  return { bigCount, fastCount, cardCount, penaltyCount, total: bigCount + fastCount + cardCount - penaltyCount }
}
