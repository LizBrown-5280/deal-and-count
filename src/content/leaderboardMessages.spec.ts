import { expect, it, vi } from 'vitest'

it('rotates complete message pairs and wraps back to the first pair', async () => {
  vi.resetModules()
  const { leaderboardMessages, nextLeaderboardMessage } = await import('./leaderboardMessages')
  const firstPair = leaderboardMessages[0]

  expect(leaderboardMessages.length).toBeGreaterThan(0)
  for (const message of leaderboardMessages) {
    expect(message.thankYou.trim()).not.toBe('')
    expect(message.farewell.trim()).not.toBe('')
    expect(nextLeaderboardMessage()).toEqual(message)
  }
  expect(nextLeaderboardMessage()).toEqual(firstPair)
})
