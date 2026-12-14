import { expect, test } from '@playwright/test'

test('home layout preview cards are hidden by default', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('[data-home-card]')).toHaveCount(3)
  await expect(page.locator('[data-layout-preview="true"]')).toHaveCount(0)
})

test('home layout preview flag adds nine removable Lorem Ipsum cards', async ({ page }) => {
  await page.goto('/?debug=home-cards')

  await expect(page.locator('[data-home-card]')).toHaveCount(12)
  await expect(page.locator('[data-layout-preview="true"]')).toHaveCount(9)
  await expect(page.getByRole('heading', { name: 'Lorem Ipsum 1' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Lorem Ipsum 9' })).toBeVisible()

  await page.goto('/')
  await expect(page.locator('[data-home-card]')).toHaveCount(3)
})
