import { expect, test } from '@playwright/test'

test('Swipe setup, score entry, pause, and resume preserve scores', async ({ page }) => {
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()

  const playerInputs = page.getByPlaceholder('Player Name')
  await playerInputs.nth(0).fill('Alex')
  await playerInputs.nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const firstPlayerScores = page.locator('tbody tr').nth(0).locator('input[type="number"]')
  const secondPlayerScores = page.locator('tbody tr').nth(1).locator('input[type="number"]')
  await firstPlayerScores.nth(0).fill('-10')
  await secondPlayerScores.nth(0).fill('5')
  await page.getByRole('button', { name: 'Next Round' }).click()
  await page.getByRole('button', { name: 'Pause Game' }).click()

  const pausedSession = page.locator('.group').filter({ hasText: 'Paused' })
  await expect(pausedSession).toContainText('Alex')
  await pausedSession.click()

  await expect(page.getByText('Round 2 of 12')).toBeVisible()
  await expect(firstPlayerScores.nth(0)).toHaveValue('-10')
  await expect(secondPlayerScores.nth(0)).toHaveValue('5')
})
