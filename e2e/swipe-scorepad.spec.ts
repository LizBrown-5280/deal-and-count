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
  const nextRound = page.getByRole('button', { name: 'Next Round' })
  await nextRound.click()
  await expect(page.getByText('All scores must be entered')).toBeVisible()
  await expect(nextRound).toBeFocused()
  await firstPlayerScores.nth(0).fill('-10')
  await secondPlayerScores.nth(0).fill('5')
  await nextRound.click()
  await expect(firstPlayerScores.nth(1)).toBeFocused()
  await page.getByRole('button', { name: 'Pause Game' }).click()

  await expect(page.getByRole('heading', { name: 'Current Game(s)' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Historic Games' })).toHaveCount(0)
  const pausedSession = page.locator('.group').filter({ hasText: 'Paused' })
  await expect(pausedSession).toContainText('Alex')
  await pausedSession.click()

  await expect(page.getByText('Round 2 of 12')).toBeVisible()
  await expect(firstPlayerScores.nth(1)).not.toBeFocused()
  await expect(firstPlayerScores.nth(0)).toHaveValue('-10')
  await expect(secondPlayerScores.nth(0)).toHaveValue('5')

  await page.getByRole('button', { name: 'End Game' }).click()
  await page.getByRole('dialog', { name: 'End this score page?' }).getByRole('button', { name: 'End Game' }).click()
  await page.getByRole('button', { name: /CLOSE TALLY BOOK/ }).click()
  await expect(page.getByRole('heading', { name: 'Historic Games' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Current Game(s)' })).toHaveCount(0)

  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Jamie')
  await page.getByPlaceholder('Player Name').nth(1).fill('Taylor')
  await page.getByRole('button', { name: /START SCORING/ }).click()
  await firstPlayerScores.nth(0).fill('-10')
  await secondPlayerScores.nth(0).fill('4')
  await nextRound.click()
  await page.getByRole('button', { name: 'Pause Game' }).click()
  const currentGames = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Current Game(s)' }) })
  const historicGames = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Historic Games' }) })
  await expect(currentGames).toContainText('Jamie')
  await expect(currentGames).not.toContainText('Alex')
  await expect(historicGames).toContainText('Alex')
  await expect(historicGames).not.toContainText('Jamie')
})

test('score controls prioritize the next round on mobile and retain desktop order', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const next = page.getByRole('button', { name: 'Next Round' })
  const back = page.getByRole('button', { name: 'Back to Setup' })
  const pause = page.getByRole('button', { name: 'Pause Game' })
  const cancel = page.getByRole('button', { name: 'Cancel Game' })
  const mobileNext = await next.boundingBox()
  const mobilePause = await back.boundingBox()
  const mobileCancel = await cancel.boundingBox()
  expect(mobileNext!.y).toBeCloseTo(mobilePause!.y)
  expect(mobilePause!.y).toBeCloseTo(mobileCancel!.y)
  expect(mobileNext!.x + mobileNext!.width).toBeLessThan(mobilePause!.x)
  expect(mobilePause!.x + mobilePause!.width).toBeLessThan(mobileCancel!.x)
  await expect(page.locator('.score-footer-actions > button')).toHaveText([
    /Next Round/, 'Back to Setup', 'Cancel Game'
  ])

  await page.locator('tbody tr').nth(0).locator('input[type="number"]').nth(0).fill('-10')
  await page.locator('tbody tr').nth(1).locator('input[type="number"]').nth(0).fill('5')
  await next.click()
  const end = page.getByRole('button', { name: 'End Game' })
  expect((await pause.boundingBox())!.y).toBeCloseTo((await end.boundingBox())!.y)
  expect((await pause.boundingBox())!.x).toBeLessThan((await end.boundingBox())!.x)

  await page.setViewportSize({ width: 1280, height: 900 })
  const desktopNext = await next.boundingBox()
  const desktopPause = await pause.boundingBox()
  const desktopEnd = await end.boundingBox()
  expect(desktopEnd!.y + desktopEnd!.height / 2).toBeCloseTo(desktopPause!.y + desktopPause!.height / 2)
  expect(desktopPause!.y + desktopPause!.height / 2).toBeCloseTo(desktopNext!.y + desktopNext!.height / 2)
  expect(desktopEnd!.x + desktopEnd!.width).toBeLessThan(desktopPause!.x)
  expect(desktopPause!.x + desktopPause!.width).toBeLessThan(desktopNext!.x)
})

test('rows scroll beneath frozen headings while actions and validation stay visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  const names = page.getByPlaceholder('Player Name')
  await names.nth(0).fill('Alex')
  await names.nth(1).fill('Sam')
  for (let index = 2; index < 8; index++) {
    await page.getByRole('button', { name: '+ Add Player' }).click()
    await names.nth(index).fill(`Player ${index + 1}`)
  }
  await page.getByRole('button', { name: /START SCORING/ }).click()
  const scroller = page.locator('.score-scroller')
  const next = page.getByRole('button', { name: 'Next Round' })
  await next.click()
  await expect(page.getByRole('alert')).toContainText('All scores must be entered')

  for (const placement of ['Right of Players', 'At End']) {
    await page.getByRole('button', { name: 'Game Settings' }).click()
    await page.getByLabel(placement, { exact: true }).check()
    await page.getByRole('button', { name: 'DONE' }).click()
    for (const viewport of [
      { width: 320, height: 568 }, { width: 390, height: 844 },
      { width: 844, height: 390 }, { width: 768, height: 600 },
      { width: 1280, height: 720 },
    ]) {
      await page.setViewportSize(viewport)
      await scroller.evaluate(element => { element.scrollTop = 0; element.scrollLeft = 0 })
      const footerBefore = await page.locator('.score-footer').boundingBox()
      const firstRowBefore = await page.locator('tbody tr').first().boundingBox()
      await scroller.evaluate(element => { element.scrollTop = 300; element.scrollLeft = 120 })
      const geometry = await scroller.evaluate(element => {
        const bounds = element.getBoundingClientRect()
        const headers = [...element.querySelectorAll('th')].map(header => header.getBoundingClientRect().top)
        const corner = element.querySelector('th')!.getBoundingClientRect()
        const cornerOnTop = document.elementFromPoint(corner.left + 5, corner.top + 5)?.closest('th') === element.querySelector('th')
        const headerHeight = corner.height
        const footer = document.querySelector('.score-footer')!.getBoundingClientRect()
        const actions = [...document.querySelectorAll('.score-footer-actions button')].map(button => {
          const box = button.getBoundingClientRect()
          return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, height: box.height }
        })
        return {
          top: bounds.top, bottom: bounds.bottom, headers, headerHeight, height: bounds.height,
          cornerOnTop, footerTop: footer.top, footerBottom: footer.bottom,
          scrollTop: element.scrollTop, actions,
          pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
          viewportOverflow: document.querySelector('.ace-score-viewport')!.scrollHeight > window.innerHeight + 1,
        }
      })
      expect(geometry.scrollTop, JSON.stringify(viewport)).toBeGreaterThan(0)
      for (const top of geometry.headers) expect(top).toBeCloseTo(geometry.top, 0)
      expect(geometry.cornerOnTop).toBe(true)
      expect(geometry.height - geometry.headerHeight).toBeGreaterThanOrEqual(40)
      expect((await page.locator('tbody tr').first().boundingBox())!.y).toBeLessThan(firstRowBefore!.y)
      expect(geometry.footerTop).toBeCloseTo(footerBefore!.y)
      expect(geometry.bottom).toBeLessThanOrEqual(geometry.footerTop)
      expect(geometry.footerBottom).toBeLessThanOrEqual(viewport.height)
      expect(geometry.pageOverflow).toBe(false)
      expect(geometry.viewportOverflow).toBe(false)
      for (const action of geometry.actions) {
        expect(action.height).toBeGreaterThanOrEqual(44)
        expect(action.left).toBeGreaterThanOrEqual(0)
        expect(action.right).toBeLessThanOrEqual(viewport.width)
        expect(action.bottom).toBeLessThanOrEqual(viewport.height)
        expect(action.top).toBeCloseTo(geometry.actions[0]!.top)
      }
      await expect(page.getByRole('alert')).toBeInViewport()
    }
  }
  await scroller.evaluate(element => { element.scrollTop = element.scrollHeight })
  await expect(page.getByRole('button', { name: '+ Add Player' })).toBeInViewport()
  const rows = page.locator('tbody tr')
  for (let index = 0; index < 8; index++) {
    await rows.nth(index).locator('input').first().fill(index === 0 ? '-10' : '5')
  }
  await next.click()
  const input = rows.first().locator('input').nth(1)
  await expect(input).toBeFocused()
  await expect(input).toHaveCSS('outline-style', 'solid')
  await expect.poll(() => input.evaluate(element => {
    const bounds = element.getBoundingClientRect()
    const header = element.closest('table')!.querySelector('th')!.getBoundingClientRect()
    const scrollerBounds = element.closest('.score-scroller')!.getBoundingClientRect()
    return bounds.top >= header.bottom && bounds.bottom <= scrollerBounds.bottom
  })).toBe(true)
})

test('wide scorepads fit all Swipe rounds with readable text and a bounded maximum width', async ({ page }) => {
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  for (const placement of ['Right of Players', 'At End']) {
    await page.setViewportSize({ width: 1280, height: 1000 })
    await page.getByRole('button', { name: 'Game Settings' }).click()
    await page.getByLabel(placement, { exact: true }).check()
    await page.getByRole('button', { name: 'DONE' }).click()
    for (const width of [767, 768, 1023, 1024, 1279, 1280, 1440, 2560]) {
      await page.setViewportSize({ width, height: 1000 })
      const sizing = await page.locator('.score-scroller').evaluate(element => {
        const input = element.querySelector('input')!
        const name = element.querySelector('.player-name-full')!
        const main = document.querySelector('.score-board-main')!.getBoundingClientRect()
        return {
          clientWidth: element.clientWidth, scrollWidth: element.scrollWidth,
          inputSize: getComputedStyle(input).fontSize, nameSize: getComputedStyle(name).fontSize,
          mainWidth: main.width, mainLeft: main.left,
        }
      })
      expect(sizing.inputSize).toBe(width >= 1280 ? '16px' : '14px')
      expect(sizing.nameSize).toBe(width >= 1280 ? '16px' : '14px')
      if (width >= 1280) expect(sizing.scrollWidth).toBeLessThanOrEqual(sizing.clientWidth)
      expect(sizing.mainWidth).toBe(Math.min(width, 1600))
      expect(sizing.mainLeft).toBeCloseTo((width - sizing.mainWidth) / 2)
    }
    await page.setViewportSize({ width: 1280, height: 400 })
    await expect(page.locator('tbody input').first()).toHaveCSS('font-size', '16px')
  }
})

test('extra ACE rounds and enlarged text scroll without shrinking or losing actions', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/ace?pad=adaptive')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByLabel('Rounds', { exact: true }).fill('24')
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()
  await expect(page.locator('thead .score-round-column')).toHaveCount(24)
  const scroller = page.locator('.score-scroller')
  expect(await scroller.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true)

  // Check enlarged text and the reduced CSS viewport of 200% browser zoom separately.
  for (const viewport of [{ width: 1280, height: 900 }, { width: 640, height: 450 }]) {
    await page.evaluate(width => {
      document.documentElement.style.fontSize = width === 1280 ? '200%' : ''
    }, viewport.width)
    await page.setViewportSize(viewport)
    await scroller.evaluate(element => { element.scrollLeft = element.scrollWidth })
    await expect.poll(() => scroller.evaluate(element => element.scrollLeft > 0)).toBe(true)
    const actions = page.locator('.score-footer-actions button')
    for (const button of await actions.all()) {
      await expect(button).toBeInViewport()
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  }
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Next Round' }).focus()
  await expect(page.getByRole('button', { name: 'Next Round' })).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('All scores must be entered')
  await expect(page.getByRole('alert')).toBeInViewport()
})

test('totals stay beside players without covering round one at all screen sizes', async ({ page }) => {
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'Game Settings' }).click()
  await page.getByLabel('Right of Players').check()
  await page.getByRole('button', { name: 'DONE' }).click()
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const scroller = page.locator('.score-table').locator('..')
  const table = page.locator('.score-table')
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 768, height: 1000 },
    { width: 767, height: 1000 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 700, height: 390 },
  ]) {
    await page.setViewportSize(viewport)
    for (const scrollLeft of [0, 240]) {
      await scroller.evaluate((element, offset) => { element.scrollLeft = offset }, scrollLeft)
      const positions = await table.evaluate(element => {
        const rowBounds = [...element.querySelectorAll('tr')].map(row => {
          const player = row.querySelector('.score-player-column')!.getBoundingClientRect()
          const total = row.querySelector('.sticky-total-left')!.getBoundingClientRect()
          const round = row.querySelector('.score-round-column')!.getBoundingClientRect()
          return { playerRight: player.right, totalLeft: total.left, totalRight: total.right, roundLeft: round.left }
        })
        return rowBounds
      })
      for (const position of positions) {
        expect(Math.abs(position.playerRight - position.totalLeft), JSON.stringify({ viewport, scrollLeft, position })).toBeLessThanOrEqual(1.5)
        if (scrollLeft === 0) {
          expect(position.roundLeft, JSON.stringify({ viewport, position })).toBeGreaterThanOrEqual(position.totalRight - 1.5)
        }
      }
    }
  }
})

test('Totals sorting is keyboard accessible and restores seating before focusing the next round', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()
  const rows = page.locator('tbody tr')
  await rows.nth(0).locator('input').first().fill('5')
  await rows.nth(1).locator('input').first().fill('-10')
  const sortButton = page.getByRole('button', { name: /^Totals:/ })
  await sortButton.focus()
  await sortButton.press('Enter')
  await expect(page.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'ascending')
  await expect(rows.locator('.player-name-full')).toHaveText(['Sam', 'Alex'])
  await expect(rows.nth(1).locator('[data-starter-control]')).toHaveAttribute('aria-label', /Alex starts/)

  await rows.nth(1).locator('input').first().fill('')
  await page.getByRole('button', { name: 'Next Round' }).click()
  await expect(page.getByText('All scores must be entered')).toBeVisible()
  await expect(rows.locator('.player-name-full')).toHaveText(['Sam', 'Alex'])
  await expect(page.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'ascending')
  await rows.nth(1).locator('input').first().fill('5')
  await page.getByRole('button', { name: 'Next Round' }).click()
  await expect(rows.locator('.player-name-full')).toHaveText(['Alex', 'Sam'])
  await expect(page.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'none')
  await expect(rows.nth(0).locator('input').nth(1)).toBeFocused()
  await expect(rows.nth(1).locator('[data-starter-indicator]')).toHaveAttribute('aria-label', 'Sam starts this round')

  await page.getByRole('button', { name: 'Game Settings' }).click()
  await page.getByLabel('Right of Players').check()
  await page.getByRole('button', { name: 'DONE' }).click()
  for (const viewport of [{ width: 390, height: 844 }, { width: 700, height: 390 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport)
    await sortButton.focus()
    await sortButton.press('Space')
    await expect(rows.locator('.player-name-full')).toHaveText(['Sam', 'Alex'])
    const fits = await sortButton.evaluate(button => {
      const bounds = button.getBoundingClientRect()
      const header = button.closest('th')!.getBoundingClientRect()
      return bounds.left >= header.left && bounds.right <= header.right && button.scrollWidth <= button.clientWidth
    })
    expect(fits).toBe(true)
    await sortButton.press('Enter')
    await expect(page.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'descending')
    await sortButton.press('Enter')
    await expect(rows.locator('.player-name-full')).toHaveText(['Alex', 'Sam'])
  }
  await sortButton.click()
  await page.getByRole('button', { name: 'Pause Game' }).click()
  await page.locator('.group').filter({ hasText: 'Paused' }).click()
  await expect(page.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'none')
  await expect(rows.locator('.player-name-full')).toHaveText(['Alex', 'Sam'])
})

test('starter selection locks after round one and the next player starts after deletion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  const inputs = page.getByPlaceholder('Player Name')
  await inputs.nth(0).fill('Alex')
  await inputs.nth(1).fill('Sam')
  await page.getByRole('button', { name: '+ Add Player' }).click()
  await inputs.nth(2).fill('Taylor')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const starter = page.locator('[data-starter-control]')
  await expect(starter).toHaveAttribute('aria-label', /Alex starts this round/)
  await starter.click()
  const dialog = page.getByRole('dialog', { name: 'Starting Player' })
  const selector = dialog.getByLabel('Round 1 starting player')
  await expect(selector).toBeFocused()
  await expect(selector).toHaveValue('1')
  await selector.selectOption({ label: 'Sam' })
  await page.keyboard.press('Escape')
  await expect(starter).toHaveAttribute('aria-label', /Alex starts this round/)

  await starter.click()
  await selector.selectOption({ label: 'Sam' })
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(starter).toHaveAttribute('aria-label', /Sam starts this round/)
  await expect(starter).toBeFocused()

  const rows = page.locator('tbody tr')
  await rows.nth(0).locator('input').nth(0).fill('-10')
  await rows.nth(1).locator('input').nth(0).fill('5')
  await rows.nth(2).locator('input').nth(0).fill('4')
  await page.getByRole('button', { name: 'Next Round' }).click()
  const indicator = page.locator('[data-starter-indicator]')
  await expect(starter).toHaveCount(0)
  await expect(indicator).toHaveAttribute('aria-label', 'Taylor starts this round')
  await indicator.click()
  await expect(dialog).toHaveCount(0)
  await page.getByRole('button', { name: 'Pause Game' }).click()
  await page.locator('.group').filter({ hasText: 'Paused' }).click()
  await expect(starter).toHaveCount(0)
  await expect(indicator).toHaveAttribute('aria-label', 'Taylor starts this round')

  await page.getByRole('button', { name: 'Update player Taylor' }).click()
  await page.getByRole('dialog', { name: 'Player update' }).getByRole('button', { name: 'Delete Player' }).click()
  await page.getByRole('dialog', { name: 'Delete this player?' }).getByRole('button', { name: 'Delete Player' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Alex now starts this round.' })).toBeVisible()
  await expect(indicator).toHaveAttribute('aria-label', 'Alex starts this round')
  await page.getByRole('button', { name: 'Pause Game' }).click()
  await page.locator('.group').filter({ hasText: 'Paused' }).click()
  await expect(indicator).toHaveAttribute('aria-label', 'Alex starts this round')
  await rows.nth(0).locator('input').nth(1).fill('-10')
  await rows.nth(1).locator('input').nth(1).fill('5')
  await page.getByRole('button', { name: 'Next Round' }).click()
  await expect(indicator).toHaveAttribute('aria-label', 'Sam starts this round')
  await expect(starter).toHaveCount(0)
})

test('player updates preserve scores, support first position, and confirm deletion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  const playerInputs = page.getByPlaceholder('Player Name')
  await playerInputs.nth(0).fill('Alexandria Montgomery')
  await playerInputs.nth(1).fill('Sam')
  await page.getByRole('button', { name: '+ Add Player' }).click()
  await playerInputs.nth(2).fill('Jordan')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const rows = page.locator('tbody tr')
  await rows.nth(0).locator('input').nth(0).fill('-10')
  await rows.nth(1).locator('input').nth(0).fill('5')
  await rows.nth(2).locator('input').nth(0).fill('2')
  await page.getByRole('button', { name: 'Next Round' }).click()

  await page.locator('main').getByRole('button', { name: '+ Add Player' }).click()
  const addDialog = page.getByRole('dialog', { name: 'Add player' })
  await addDialog.getByLabel('Player name').fill('Taylor')
  await addDialog.getByLabel('Add after').selectOption({ label: 'First player' })
  await addDialog.getByRole('button', { name: 'Add Player' }).click()
  await expect(rows.nth(0).getByRole('button', { name: 'Update player Taylor' })).toBeVisible()

  const fullNameButton = page.getByRole('button', { name: 'Update player Alexandria Montgomery' })
  await fullNameButton.click()
  const updateDialog = page.getByRole('dialog', { name: 'Player update' })
  await expect(updateDialog.getByText('Alexandria Montgomery')).toBeVisible()
  await expect(updateDialog.getByLabel('Player name')).toHaveValue('Alexandria Montgomery')
  await updateDialog.getByRole('button', { name: 'Cancel' }).click()

  await page.getByRole('button', { name: 'Update player Sam' }).click()
  await updateDialog.getByLabel('Player name').fill('Samantha')
  await updateDialog.getByLabel('Move player').selectOption({ label: 'First player' })
  await updateDialog.getByRole('button', { name: 'Update Player' }).click()
  await expect(rows.nth(0).getByRole('button', { name: 'Update player Samantha' })).toBeVisible()
  await expect(rows.nth(0).locator('input').nth(0)).toHaveValue('5')

  await page.getByRole('button', { name: 'Update player Jordan' }).click()
  await updateDialog.getByRole('button', { name: 'Delete Player' }).click()
  const confirmation = page.getByRole('dialog', { name: 'Delete this player?' })
  await expect(confirmation).toContainText('Jordan')
  await confirmation.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('button', { name: 'Update player Jordan' })).toBeVisible()
  await updateDialog.getByRole('button', { name: 'Delete Player' }).click()
  await confirmation.getByRole('button', { name: 'Delete Player' }).click()
  await expect(page.getByRole('button', { name: 'Update player Jordan' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Update player Taylor' }).click()
  await updateDialog.getByRole('button', { name: 'Delete Player' }).click()
  await confirmation.getByRole('button', { name: 'Delete Player' }).click()
  await page.getByRole('button', { name: 'Update player Samantha' }).click()
  await updateDialog.getByRole('button', { name: 'Delete Player' }).click()
  await expect(updateDialog.getByRole('alert')).toHaveText('At least two players must remain.')
  await updateDialog.getByRole('button', { name: 'Cancel' }).click()

  await page.getByRole('button', { name: 'Pause Game' }).click()
  await page.locator('.group').filter({ hasText: 'Paused' }).click()
  await expect(rows).toHaveCount(2)
  await expect(rows.nth(0).getByRole('button', { name: 'Update player Samantha' })).toBeVisible()
  await expect(rows.nth(0).locator('input').nth(0)).toHaveValue('5')
  await expect(rows.nth(1).locator('input').nth(0)).toHaveValue('-10')
})

test('full player names appear on hover and focus only when truncated', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alexandria Montgomery')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: '+ Add Player' }).click()
  await page.getByPlaceholder('Player Name').nth(2).fill('James')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const tooltip = page.locator('.player-name-tooltip')
  const shortName = page.getByRole('button', { name: 'Update player Sam' })
  const shortQuickFill = page.getByRole('button', { name: 'Choose Sam as winner' })
  await shortQuickFill.hover()
  await expect(tooltip).toHaveCount(0)
  await shortName.hover()
  await expect(tooltip).toHaveCount(0)
  await shortName.focus()
  await expect(tooltip).toHaveCount(0)
  await shortName.blur()

  const quickFill = page.getByRole('button', { name: 'Choose Alexandria Montgomery as winner' })
  await quickFill.hover()
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toHaveText('Alexandria Montgomery')
  await page.mouse.move(0, 0)
  await expect(tooltip).toHaveCount(0)

  const name = page.getByRole('button', { name: 'Update player Alexandria Montgomery' })
  expect(await name.locator('.player-name-full').evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true)
  await name.hover()
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toHaveText('Alexandria Montgomery')
  const tooltipBounds = await tooltip.boundingBox()
  expect(tooltipBounds!.x).toBeGreaterThanOrEqual(0)
  expect(tooltipBounds!.x + tooltipBounds!.width).toBeLessThanOrEqual(1280)
  expect(tooltipBounds!.y).toBeGreaterThanOrEqual(0)
  expect(tooltipBounds!.y + tooltipBounds!.height).toBeLessThanOrEqual(900)
  await page.mouse.move(0, 0)
  await expect(tooltip).toHaveCount(0)

  await name.focus()
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toHaveText('Alexandria Montgomery')
  await name.blur()
  await expect(tooltip).toHaveCount(0)

  const james = page.getByRole('button', { name: 'Update player James' })
  await james.hover()
  await expect(tooltip).toHaveCount(0)
  await page.setViewportSize({ width: 390, height: 844 })
  const compact = james.locator('.player-name-compact')
  await expect(compact).toHaveText('Jame...')
  expect(await compact.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  await james.hover()
  await expect(tooltip).toHaveText('James')
  await page.mouse.move(0, 0)
  await expect(tooltip).toHaveCount(0)
  await james.focus()
  await expect(tooltip).toHaveText('James')
  await james.blur()
  await expect(tooltip).toHaveCount(0)
})

test('standalone ACE validates names and moves a player after another player', async ({ page }) => {
  await page.goto('/ace?pad=adaptive')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const rows = page.locator('tbody tr')
  await rows.nth(0).locator('input').nth(0).fill('7')
  await rows.nth(1).locator('input').nth(0).fill('3')
  await page.getByRole('button', { name: 'Next Round' }).click()
  await expect(page.getByText('Round 2 of 8')).toBeVisible()

  await page.getByRole('button', { name: 'Update player Alex' }).click()
  const dialog = page.getByRole('dialog', { name: 'Player update' })
  await dialog.getByLabel('Player name').fill(' ')
  await dialog.getByRole('button', { name: 'Update Player' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Enter a player name.')
  await expect(rows.nth(0).getByRole('button', { name: 'Update player Alex' })).toBeVisible()
  await dialog.getByLabel('Player name').fill('Alexander')
  await dialog.getByLabel('Move player').selectOption({ label: 'After Sam' })
  await dialog.getByRole('button', { name: 'Update Player' }).click()
  await expect(rows.nth(1).getByRole('button', { name: 'Update player Alexander' })).toBeVisible()
  await expect(rows.nth(1).locator('input').nth(0)).toHaveValue('7')
})

test('custom single-input team names appear on the scorepad and survive pause', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/ace?pad=adaptive')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByRole('button', { name: 'TEAM SCORING' }).click()
  await page.getByRole('button', { name: 'SINGLE TEAM INPUT' }).click()
  await page.getByRole('button', { name: 'Edit Team 1 name' }).click()
  const teamName = page.getByRole('textbox', { name: 'Team name for Team 1' })
  await expect(teamName).toBeFocused()
  await teamName.fill('fire')
  await page.getByRole('button', { name: 'Save name for Team 1' }).click()
  await expect(page.getByRole('button', { name: 'Edit Fire name' })).toBeVisible()
  await page.getByRole('button', { name: 'Edit Team 2 name' }).click()
  await page.getByRole('textbox', { name: 'Team name for Team 2' }).fill('ice')
  await page.getByRole('button', { name: 'Save name for Team 2' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(2).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const names = page.locator('tbody .player-name-full')
  await expect(names.nth(0)).toHaveText('Team: Fire')
  await expect(names.nth(1)).toHaveText('Team: Ice')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('tbody .player-name-compact').nth(0)).toHaveText('Team: Fire')
  await expect(page.locator('tbody .player-name-compact').nth(1)).toHaveText('Team: Ice')
  await page.setViewportSize({ width: 1280, height: 900 })
  const rows = page.locator('tbody tr')
  await rows.nth(0).locator('input[type="number"]').first().fill('7')
  await rows.nth(1).locator('input[type="number"]').first().fill('3')
  await page.getByRole('button', { name: 'Next Round' }).click()
  await page.getByRole('button', { name: 'Pause Game' }).click()
  await page.locator('.group').filter({ hasText: 'Paused' }).click()
  await expect(names.nth(0)).toHaveText('Team: Fire')
  await expect(names.nth(1)).toHaveText('Team: Ice')
  await page.getByRole('button', { name: 'End Game' }).click()
  await page.getByRole('dialog', { name: 'End this score page?' }).getByRole('button', { name: 'End Game' }).click()
  const marquee = page.locator('.animate-marquee-roll')
  await expect(marquee).toContainText('Team: Fire')
  await expect(marquee).toContainText('Team: Ice')
  await expect(marquee).toContainText('Alex')
  await expect(marquee).toContainText('Sam')
  await expect(marquee).not.toContainText('Seat 1')
  await expect(marquee).not.toContainText('Scorekeeper')
})

test('adding a player can fill previous scores from the rounded average total', async ({ page }) => {
  await page.goto('/swipe?pad=swipe')
  await page.getByRole('button', { name: 'START NEW SCORING PAGE' }).click()
  await page.getByPlaceholder('Player Name').nth(0).fill('Alex')
  await page.getByPlaceholder('Player Name').nth(1).fill('Sam')
  await page.getByRole('button', { name: /START SCORING/ }).click()

  const addPlayer = page.locator('main').getByRole('button', { name: '+ Add Player' })
  const dialog = page.getByRole('dialog', { name: 'Add player' })
  await addPlayer.click()
  await dialog.getByLabel('Player name').fill('Taylor')
  await dialog.getByLabel('Fill with average scores').check()
  await dialog.getByRole('button', { name: 'Add Player' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Average scores are available after the first round.')
  await dialog.getByRole('button', { name: 'Cancel' }).click()

  const rows = page.locator('tbody tr')
  await rows.nth(0).locator('input').nth(0).fill('-10')
  await rows.nth(1).locator('input').nth(0).fill('5')
  await page.getByRole('button', { name: 'Next Round' }).click()
  await rows.nth(1).locator('input').nth(1).fill('4')

  await addPlayer.click()
  await dialog.getByLabel('Player name').fill('Taylor')
  await dialog.getByLabel('Fill with average scores').check()
  await dialog.getByRole('button', { name: 'Add Player' }).click()
  const addedRow = rows.filter({ has: page.getByRole('button', { name: 'Update player Taylor' }) })
  await expect(addedRow.locator('input').nth(0)).toHaveValue('-1')
  await expect(addedRow.locator('input').nth(1)).toHaveValue('')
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
      await expect(page.locator('tbody tr').first().locator('input[type="number"]').nth(5)).toBeFocused()
      await expect.poll(async () => nextRoundHeader.evaluate((header, scroller) => {
        const headerBounds = header.getBoundingClientRect()
        const scrollerBounds = scroller.getBoundingClientRect()
        return headerBounds.left >= scrollerBounds.left && headerBounds.right <= scrollerBounds.right
      }, await gridScroller.elementHandle())).toBe(true)
      await expect.poll(async () => page.locator('tbody tr').first().locator('input[type="number"]').nth(5).evaluate(input => {
        const bounds = input.getBoundingClientRect()
        const scrollerBounds = input.closest('.overflow-x-auto')!.getBoundingClientRect()
        const playerColumnBounds = input.closest('tr')!.cells[0]!.getBoundingClientRect()
        return bounds.left >= playerColumnBounds.right && bounds.right <= scrollerBounds.right
          && bounds.top >= 0 && bounds.bottom <= window.innerHeight
      })).toBe(true)
    } else {
      await page.getByRole('button', { name: 'Next Round' }).click()
      await expect(page.locator('tbody tr').first().locator('input[type="number"]').nth(roundNumber)).toBeFocused()
    }
  }
})
