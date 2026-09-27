export interface GameSettings {
  historyRetentionDays: number  // e.g., 30, 60, 90
  showScoringTips: boolean       // true or false
  totalColumnPlacement: 'end' | 'rightOfPlayers'
  version: string               // e.g., '0.3.0'
}
