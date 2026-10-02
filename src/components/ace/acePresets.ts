import type { GameMode } from '@/types/gameSession'
import type { ReportingMode, WinCondition } from '@/stores/gameSession'

export type PresetLockedSetting = 'scoringFramework' | 'pointCapture' | 'seatingArrangement' | 'winCondition' | 'roundCount'

export interface AcePresetDefinition {
  defaults: {
    scoringType: 'individual' | 'group'
    pointCapture: ReportingMode
    seatingArrangement: 'alternating' | 'block'
    winCondition: WinCondition
    totalRounds: number
    maxPlayers: number | null
    useQuickFill: boolean
    quickFillAmount: number
  }
  hiddenSettings: PresetLockedSetting[]
}

const acePresets: Partial<Record<GameMode, AcePresetDefinition>> = {
  swipe: {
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
  }
}

export const getAcePreset = (mode: GameMode): AcePresetDefinition | undefined => acePresets[mode]
