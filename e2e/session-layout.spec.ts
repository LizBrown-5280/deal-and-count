import { expect, test, type Page } from '@playwright/test'

async function checkSessionLayout(page: Page, mode: string | null, touch: boolean) {
  const row = page.locator('section .group').first()
  const details = row.locator(':scope > div').first()
  const date = details.locator(':scope > div').first()
  const summary = details.locator(':scope > p')
  const statusColumn = row.locator(':scope > div').last()
  const status = statusColumn.locator('span').first()

  await expect(details).toHaveCSS('padding-left', '5px')
  await expect(date).toHaveCSS('font-size', touch ? '16px' : '14px')
  await expect(summary).toHaveCSS('font-size', touch ? '16px' : '14px')
  await expect(status).toHaveCSS('font-size', touch ? '16px' : '14px')
  const dateBounds = (await date.boundingBox())!
  const summaryBounds = (await summary.boundingBox())!
  const statusBounds = (await status.boundingBox())!
  const rowBounds = (await row.boundingBox())!
  const columnLayout = await statusColumn.evaluate(element => {
    const style = getComputedStyle(element)
    const row = element.parentElement!
    const rowStyle = getComputedStyle(row)
    const rowBounds = row.getBoundingClientRect()
    const contentLeft = rowBounds.left + parseFloat(rowStyle.borderLeftWidth) + parseFloat(rowStyle.paddingLeft)
    const contentWidth = row.clientWidth - parseFloat(rowStyle.paddingLeft) - parseFloat(rowStyle.paddingRight)
    return {
      width: style.borderLeftWidth,
      color: style.borderLeftColor,
      padding: parseFloat(style.paddingLeft),
      offset: element.getBoundingClientRect().left - contentLeft,
      contentWidth,
    }
  })
  expect(columnLayout.width).toBe('1px')
  expect(columnLayout.color).toBe(await page.locator('.border-t').first().evaluate(element => getComputedStyle(element).borderTopColor))
  expect(columnLayout.offset).toBeCloseTo(columnLayout.contentWidth * 3 / 5, 0)
  expect(statusBounds.x - (await statusColumn.boundingBox())!.x).toBeGreaterThanOrEqual(columnLayout.padding)
  await expect(statusColumn).toHaveCSS('justify-content', 'center')
  await expect(status).toHaveCSS('text-align', 'center')
  await expect(statusColumn.locator('span')).toHaveCount(1)
  expect(summaryBounds.y).toBeGreaterThan(dateBounds.y)
  expect(statusBounds.x).toBeGreaterThan(dateBounds.x)
  expect(statusBounds.y, JSON.stringify({ rowBounds, dateBounds, summaryBounds, statusBounds }))
    .toBeLessThan(summaryBounds.y + summaryBounds.height)
  expect(statusBounds.x + statusBounds.width).toBeLessThanOrEqual(rowBounds.x + rowBounds.width)
  if (mode) {
    const badge = details.getByText(mode, { exact: true })
    await expect(badge).toBeVisible()
    await expect(badge).toHaveCSS('font-size', touch ? '14px' : '12px')
    const badgeBounds = (await badge.boundingBox())!
    expect(badgeBounds.y).toBeGreaterThan(dateBounds.y)
    expect(summaryBounds.y).toBeGreaterThan(badgeBounds.y)
  } else {
    await expect(details.locator('span')).toHaveCount(0)
  }
}

for (const { name, width, touch } of [
  { name: 'phone', width: 390, touch: false },
  { name: 'Touch+', width: 1024, touch: true },
  { name: 'desktop', width: 1280, touch: false },
]) {
  test.describe(name, () => {
    test.use({ hasTouch: touch, viewport: { width, height: 900 } })

    test('shows readable session details without redundant game names', async ({ page }) => {
      await page.goto('/')
      await page.evaluate(() => {
        for (const mode of ['swipe', 'adaptive']) {
          localStorage.setItem(`${mode}_game_history`, JSON.stringify([{
            id: 'game',
            startedAt: Date.now(),
            isActive: false,
            isCompleted: false,
            config: { mode },
            finalScores: { 1: 5 },
            players: [{ seatIndex: 1, playerName: 'Alex' }],
          }]))
        }
      })
      for (const mode of ['swipe', 'adaptive']) {
        await page.goto(`/ace?pad=${mode}`)
        await expect(page.locator('section .group').first()).toContainText('Alex leading')
        await checkSessionLayout(page, null, touch)
      }

      await page.goto('/canasta')
      await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
      for (const [label, player] of [
        ['We player 1', 'Alex'], ['Them player 2', 'Sam'],
        ['We player 3', 'Jamie'], ['Them player 4', 'Taylor'],
      ]) await page.getByLabel(label!).fill(player!)
      await page.getByLabel('Totals Only').check()
      await page.getByRole('button', { name: 'Start Canasta' }).click()
      await page.getByRole('button', { name: 'Round 2' }).click()
      await page.getByRole('button', { name: 'Pause Game' }).click()
      await checkSessionLayout(page, 'TOTALS ONLY', touch)
    })
  })
}

test('long statuses remain visible on narrow screens and with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('swipe_game_history', JSON.stringify([{
      id: 'unfinished',
      startedAt: Date.now(),
      isActive: false,
      isCompleted: true,
      completedRounds: 1,
      config: { mode: 'swipe', totalRounds: 12 },
    }]))
  })
  await page.goto('/ace?pad=swipe')
  const row = page.locator('section .group').first()
  const status = row.getByText('Ended Early', { exact: true })
  for (const fontSize of ['100%', '200%']) {
    await page.evaluate(size => { document.documentElement.style.fontSize = size }, fontSize)
    await expect(status).toBeVisible()
    expect(await row.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    if (fontSize === '100%') {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
  }
})
