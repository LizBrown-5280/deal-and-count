import { expect, test } from '@playwright/test'

test('semantic typography sizes apply to Phone and Desktop', async ({ page }) => {
  for (const [viewport, expected] of [
    [{ width: 390, height: 844 }, ['24px', '16px', '14px', '12px']],
    [{ width: 1280, height: 900 }, ['24px', '16px', '14px', '12px']],
  ] as const) {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await expect(page.locator('main h2').first()).toHaveCSS('font-size', expected[0])
    await expect(page.locator('main .description').first()).toHaveCSS('font-size', expected[1])
    await expect(page.locator('main .subtitles').first()).toHaveCSS('font-size', expected[2])
    await expect(page.locator('main .tagline').first()).toHaveCSS('font-size', expected[3])
  }
})

test.describe('Touch+ typography', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 900 } })

  test('applies larger role tokens to pages and setup controls', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('main h2').first()).toHaveCSS('font-size', '26px')
    await expect(page.locator('main .description').first()).toHaveCSS('font-size', '18px')
    await expect(page.locator('main .subtitles').first()).toHaveCSS('font-size', '16px')
    await expect(page.locator('main .tagline').first()).toHaveCSS('font-size', '14px')

    await page.goto('/ace?pad=adaptive')
    await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
    await expect(page.locator('label').filter({ hasText: /^Rounds/ }).locator('input')).toHaveCSS('font-size', '18px')
    await expect(page.getByText('Rounds', { exact: true })).toHaveCSS('font-size', '16px')
    await expect(page.getByRole('button', { name: /START SCORING/ })).toHaveCSS('font-size', '18px')
  })
})

test('typography flag gates diagnostics, follows navigation, and turns off cleanly', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  for (const url of ['/', '/?debug=type', '/?mode=dev']) {
    await page.goto(url)
    await expect(page.getByRole('region', { name: 'Typography Debug' })).toHaveCount(0)
  }

  await page.goto('/?debug=typography')
  const panel = page.getByRole('region', { name: 'Typography Debug' })
  await expect(panel).toBeVisible()
  await expect(panel.locator('[data-debug-group]')).toHaveText('Desktop')
  await expect(panel.locator('[data-debug-viewport]')).toHaveText('1280 x 900 CSS px')
  await panel.getByRole('button', { name: 'Inspect text', exact: true }).click()
  const title = page.getByRole('heading', { name: 'DEAL & COUNT' })
  await title.click()
  await expect(panel.locator('[data-debug-font-size]')).toHaveText('36px')

  await page.setViewportSize({ width: 767, height: 900 })
  await expect(panel.locator('[data-debug-group]')).toHaveText('Phone')
  await expect(panel.locator('[data-debug-viewport]')).toHaveText('767 x 900 CSS px')
  await expect(panel.locator('[data-debug-font-size]')).toHaveText('30px')
  await title.evaluate(element => { element.style.fontSize = '21px' })
  await panel.getByRole('button', { name: 'Refresh', exact: true }).click()
  await expect(panel.locator('[data-debug-font-size]')).toHaveText('21px')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  await panel.getByRole('button', { name: /Typography Debug/ }).click()
  await expect(panel.getByRole('button', { name: /Typography Debug/ })).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('heading', { name: 'SWIPE', exact: true }).click()
  await expect(page).toHaveURL(/\/ace\?pad=swipe&debug=typography$/)
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: /Typography Debug/ }).click()
  await expect(panel.getByRole('button', { name: 'Inspect text', exact: true })).toHaveAttribute('aria-pressed', 'false')

  await page.getByRole('link', { name: 'Pads' }).click()
  await expect(page).toHaveURL(/\/\?debug=typography$/)
  await page.getByRole('heading', { name: 'CANASTA', exact: true }).click()
  await expect(page).toHaveURL(/\/canasta\?debug=typography$/)
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Hide', exact: true }).click()
  await expect(panel).toHaveCount(0)
  await expect(page).toHaveURL(/\/canasta$/)
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await expect(page.getByPlaceholder('Player Name').first()).toBeVisible()
})

test.describe('Touch typography inspection', () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 900 } })

  test('inspects computed scoring and modal fonts without activating the selected control', async ({ page }) => {
    await page.goto('/swipe?pad=swipe&debug=typography')
    await expect(page).toHaveURL(/\/ace\?pad=swipe&debug=typography$/)
    const panel = page.getByRole('region', { name: 'Typography Debug' })
    await expect(panel.locator('[data-debug-group]')).toHaveText('Touch+')
    await expect(panel).toContainText('coarse (touch-oriented)')
    await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
    await page.getByPlaceholder('Player Name').nth(0).fill('Alexandria Montgomery')
    await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
    await page.getByRole('button', { name: /START SCORING/ }).click()

    await panel.getByRole('button', { name: 'Inspect text', exact: true }).click()
    await page.locator('.player-name-full').first().click()
    await expect(panel.locator('[data-debug-font-size]')).toHaveText('20px')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const scoreInput = page.locator('tbody input').first()
    await scoreInput.tap()
    await expect(panel.getByText('input', { exact: true })).toBeVisible()
    await expect(panel.locator('[data-debug-font-size]')).toHaveText('20px')
    await expect(scoreInput).not.toBeFocused()
    await expect(scoreInput).toHaveValue('')
    await panel.getByRole('button', { name: 'Move to top' }).click()
    await page.getByRole('button', { name: 'Next Round' }).click()
    await expect(panel.locator('[data-debug-font-size]')).toHaveText('14px')
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.locator('.score-round-counter')).toContainText('Round 1')
    await panel.getByRole('button', { name: 'Stop inspecting' }).click()
    await panel.getByRole('button', { name: 'Move to bottom' }).click()
    await page.getByRole('button', { name: 'Game Settings' }).click()
    await panel.getByRole('button', { name: 'Inspect text', exact: true }).click()
    await page.getByRole('button', { name: 'DONE', exact: true }).click()
    await expect(panel.locator('[data-debug-font-size]')).toHaveText('18px')
    await expect(page.getByText('Local preferences', { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel.getByRole('button', { name: 'Inspect text', exact: true })).toHaveAttribute('aria-pressed', 'false')

    await panel.getByRole('button', { name: 'Inspect text', exact: true }).click()
    await panel.getByRole('button', { name: 'Hide', exact: true }).click()
    await expect(page).toHaveURL(/\/ace\?pad=swipe$/)
    await expect(panel).toHaveCount(0)
    await page.getByRole('button', { name: 'DONE', exact: true }).click()
    await expect(page.getByText('Local preferences', { exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: 'Next Round' }).click()
    await expect(page.getByRole('alert')).toContainText('All scores must be entered')
  })
})
