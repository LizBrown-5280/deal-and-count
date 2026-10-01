import type { CanastaHandId } from '@/types/canasta'

export interface CanastaRoundDefinition {
  id: CanastaHandId
  label: string
  openingMeldPoints: number
}

export const CANASTA_ROUNDS: CanastaRoundDefinition[] = [
  { id: 'hand1', label: 'Round 1', openingMeldPoints: 50 },
  { id: 'hand2', label: 'Round 2', openingMeldPoints: 90 },
  { id: 'hand3', label: 'Round 3', openingMeldPoints: 120 },
  { id: 'hand4', label: 'Round 4', openingMeldPoints: 150 },
]
