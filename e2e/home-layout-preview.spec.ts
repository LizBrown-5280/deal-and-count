import { expect, test } from '@playwright/test'

test('home layout preview cards are hidden by default', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('[data-home-card]')).toHaveCount(3)
  await expect(page.locator('[data-layout-preview="true"]')).toHaveCount(0)
})

test('home layout preview flag adds eleven removable Lorem Ipsum cards', async ({ page }) => {
  await page.goto('/?debug=home-cards')

  await expect(page.locator('[data-home-card]')).toHaveCount(14)
  await expect(page.locator('[data-layout-preview="true"]')).toHaveCount(11)
  await expect(page.getByRole('heading', { name: 'Lorem Ipsum 1', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Lorem Ipsum 11', exact: true })).toBeVisible()

  await page.goto('/')
  await expect(page.locator('[data-home-card]')).toHaveCount(3)
})

test('home cards keep the phone layout and fit up to four wider columns', async ({ page }) => {
  for (const [width, columns] of [[390, 1], [1024, 2], [1280, 3], [1600, 4]] as const) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/?debug=home-cards')
    const cards = page.locator('[data-home-card]')
    const boxes = await cards.evaluateAll(elements => elements.map(element => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return { x, y, width, height }
    }))

    expect(boxes).toHaveLength(14)
    expect(boxes[columns - 1]!.y).toBe(boxes[0]!.y)
    expect(boxes[columns]!.y).toBeGreaterThan(boxes[0]!.y)
    expect(boxes[columns]!.x).toBeCloseTo(boxes[0]!.x, 1)
    expect(boxes[0]!.x).toBeCloseTo(width - boxes[columns - 1]!.x - boxes[columns - 1]!.width, 1)
    expect(boxes[0]!.width).toBeCloseTo(width === 390 ? 358 : (896 - 48) / 3 * 1.25, 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

test('centers incomplete rows independently', async ({ page }) => {
  for (const [width, lastRowStart] of [[1024, 2], [1600, 0]] as const) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const cards = page.locator('[data-home-card]')
    const first = (await cards.nth(lastRowStart).boundingBox())!
    const last = (await cards.last().boundingBox())!
    expect(first.y).toBe(last.y)
    expect(first.x).toBeCloseTo(width - last.x - last.width, 1)
  }

  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto('/?debug=home-cards')
  const cards = page.locator('[data-home-card]')
  const first = (await cards.nth(12).boundingBox())!
  const last = (await cards.last().boundingBox())!
  expect(first.y).toBe(last.y)
  expect(first.x).toBeCloseTo(1600 - last.x - last.width, 1)
})

test.describe('Touch+ home layout', () => {
  test.use({ hasTouch: true })

  test('keeps wider cards and reduces columns when needed', async ({ page }) => {
    for (const [width, columns] of [[1024, 2], [1600, 4]] as const) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/?debug=home-cards')
      const cards = page.locator('[data-home-card]')
      const first = (await cards.nth(0).boundingBox())!
      const lastInRow = (await cards.nth(columns - 1).boundingBox())!
      const nextRow = (await cards.nth(columns).boundingBox())!
      expect(first.width).toBeCloseTo((896 - 48) / 3 * 1.25, 1)
      expect(lastInRow.y).toBe(first.y)
      expect(first.x).toBeCloseTo(width - lastInRow.x - lastInRow.width, 1)
      expect(nextRow.y).toBeGreaterThan(first.y)
      expect(nextRow.x).toBeCloseTo(first.x, 1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }

    await page.setViewportSize({ width: 1024, height: 900 })
    await page.goto('/')
    const last = (await page.locator('[data-home-card]').last().boundingBox())!
    expect(last.x).toBeCloseTo(1024 - last.x - last.width, 1)
  })
})
