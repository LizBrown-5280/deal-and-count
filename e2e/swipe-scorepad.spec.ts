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

test('quick-fill player buttons wrap on mobile and fit on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()

  const playerInputs = page.getByPlaceholder('Player Name')
  await playerInputs.nth(0).fill('Alex')
  await playerInputs.nth(1).fill('Sam')
  for (let index = 2; index < 8; index++) {
    await page.getByRole('button', { name: '+ Add Player' }).click()
    await playerInputs.nth(index).fill(`Player${index + 1}`)
  }
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const quickFillBar = page.locator('.score-quickfill')
  const quickFillButtons = quickFillBar.locator('div.flex-wrap > button')
  await expect(quickFillButtons).toHaveCount(8)

  const mobileLayout = await page.evaluate(() => {
    const bar = document.querySelector('.score-quickfill')
    const buttonContainer = bar?.querySelector('div.flex-wrap')
    const buttons = [...(buttonContainer?.querySelectorAll('button') ?? [])]
    return {
      buttonWidths: buttons.map(button => button.getBoundingClientRect().width),
      rowTops: [...new Set(buttons.map(button => Math.round(button.getBoundingClientRect().top)))],
      hasHorizontalOverflow: Boolean(buttonContainer && buttonContainer.scrollWidth > buttonContainer.clientWidth)
    }
  })

  expect(mobileLayout.buttonWidths.every(width => width === 100)).toBe(true)
  expect(mobileLayout.rowTops.length).toBeGreaterThan(1)
  expect(mobileLayout.hasHorizontalOverflow).toBe(false)

  await page.setViewportSize({ width: 1280, height: 900 })
  const desktopLayout = await page.evaluate(() => {
    const bar = document.querySelector('.score-quickfill')
    const buttons = [...(bar?.querySelectorAll('div.flex-wrap > button') ?? [])]
    return {
      rowTops: [...new Set(buttons.map(button => Math.round(button.getBoundingClientRect().top)))],
      barWidth: bar?.getBoundingClientRect().width ?? 0,
      buttonContainerWidth: buttons.at(-1)?.parentElement?.getBoundingClientRect().width ?? 0,
      scrollWidth: bar?.scrollWidth ?? 0,
      clientWidth: bar?.clientWidth ?? 0
    }
  })

  expect(desktopLayout.rowTops).toHaveLength(1)
  expect(desktopLayout.buttonContainerWidth).toBeGreaterThanOrEqual(8 * 100 + 7 * 8)
  expect(desktopLayout.scrollWidth).toBeLessThanOrEqual(desktopLayout.clientWidth)
  expect(desktopLayout.barWidth).toBeGreaterThan(0)
})
