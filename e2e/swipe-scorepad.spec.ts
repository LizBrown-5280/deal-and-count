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

test('score controls prioritize the next round on mobile and retain desktop order', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const next = page.getByRole('button', { name: 'Next Round' })
  const pause = page.getByRole('button', { name: 'Pause Game' })
  const cancel = page.getByRole('button', { name: 'Cancel Game' })
  const mobileNext = await next.boundingBox()
  const mobilePause = await pause.boundingBox()
  const mobileCancel = await cancel.boundingBox()
  expect(mobileNext!.y + mobileNext!.height).toBeLessThan(mobilePause!.y)
  expect(mobilePause!.y + mobilePause!.height).toBeLessThan(mobileCancel!.y)
  await expect(page.locator('.score-footer-actions > button')).toHaveText([
    /Next Round/, 'Pause Game', 'Cancel Game'
  ])

  await page.locator('tbody tr').nth(0).locator('input[type="number"]').nth(0).fill('-10')
  await page.locator('tbody tr').nth(1).locator('input[type="number"]').nth(0).fill('5')
  await next.click()
  const end = page.getByRole('button', { name: 'End Game' })
  expect((await pause.boundingBox())!.y).toBeLessThan((await end.boundingBox())!.y)

  await page.setViewportSize({ width: 1280, height: 900 })
  const desktopNext = await next.boundingBox()
  const desktopPause = await pause.boundingBox()
  const desktopEnd = await end.boundingBox()
  expect(desktopEnd!.y + desktopEnd!.height / 2).toBeCloseTo(desktopPause!.y + desktopPause!.height / 2)
  expect(desktopPause!.y + desktopPause!.height / 2).toBeCloseTo(desktopNext!.y + desktopNext!.height / 2)
  expect(desktopEnd!.x + desktopEnd!.width).toBeLessThan(desktopPause!.x)
  expect(desktopPause!.x + desktopPause!.width).toBeLessThan(desktopNext!.x)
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

test('advancing rounds scrolls the active score column into view on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()

  const playerInputs = page.getByPlaceholder('Player Name')
  await playerInputs.nth(0).fill('Alex')
  await playerInputs.nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const gridScroller = page.locator('main .overflow-x-auto')
  for (let roundNumber = 1; roundNumber <= 5; roundNumber++) {
    const firstPlayerRoundInput = page.locator('tbody tr').nth(0).locator('input[type="number"]').nth(roundNumber - 1)
    const secondPlayerRoundInput = page.locator('tbody tr').nth(1).locator('input[type="number"]').nth(roundNumber - 1)
    await firstPlayerRoundInput.fill('-10')
    await secondPlayerRoundInput.fill('5')

    if (roundNumber === 5) {
      await gridScroller.evaluate(element => { element.scrollLeft = 0 })
      const nextRoundHeader = gridScroller.locator('thead th').filter({ hasText: 'R6' })
      const headerIsInitiallyOffscreen = await page.evaluate(() => {
        const scroller = document.querySelector('main .overflow-x-auto')
        const header = [...(scroller?.querySelectorAll('thead th') ?? [])].find(element => element.textContent?.trim() === 'R6')
        if (!scroller || !header) return false
        return header.getBoundingClientRect().right > scroller.getBoundingClientRect().right
      })
      expect(headerIsInitiallyOffscreen).toBe(true)

      await page.getByRole('button', { name: 'Next Round' }).click()
      await expect(page.getByText('Round 6 of 12')).toBeVisible()
      await expect.poll(async () => nextRoundHeader.evaluate((header, scroller) => {
        const headerBounds = header.getBoundingClientRect()
        const scrollerBounds = scroller.getBoundingClientRect()
        return headerBounds.left >= scrollerBounds.left && headerBounds.right <= scrollerBounds.right
      }, await gridScroller.elementHandle())).toBe(true)
    } else {
      await page.getByRole('button', { name: 'Next Round' }).click()
    }
  }
})
