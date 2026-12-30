import { test, expect } from '@playwright/test'
import { letters, ui } from '../src/content'
import { ids } from '../src/scene'
test('All letters, midnight, gift, local progress and rereading', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('./')
  const enter = page.locator('.enter')
  await expect(enter).toBeVisible()
  await enter.click()
  const message = page.locator('dialog')
  const close = async () => {
    await page.keyboard.press('Escape')
    await expect(message).toHaveCount(0)
  }
  await page.locator('#gift').click()
  await expect(message).toContainText(ui.wait)
  await close()
  for (const id of ids.filter((id) => id !== 'gift')) {
    await page.locator('#' + id).click()
    await expect(message).toContainText(letters[id].title)
    await close()
  }
  await expect(page.getByRole('status')).toContainText(ui.ticking)
  await expect(page.getByRole('status')).toContainText(ui.midnight, {
    timeout: 8500,
  })
  await expect(page.locator('#gift')).toHaveClass(/ready/)
  await page.locator('#gift').click()
  await expect(message).toContainText(letters.gift.body.split('\n')[0])
  await close()
  await page.reload()
  await expect(enter).toHaveText(ui.resume)
  await expect(enter).toBeVisible()
  await enter.click()
  await page.locator('.archive').click()
  await expect(page.locator('.list button')).toHaveCount(9)
  await page.locator('.list button').last().click()
  await expect(message).toContainText(letters.gift.title)
  await close()
  expect(errors).toEqual([])
})
test('Portrait pan and pinch, single tap and landscape layout', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    baseURL,
  })
  const page = await context.newPage()
  await page.goto('./')
  await page.locator('.enter').tap()
  await page.waitForTimeout(650)
  const world = page.locator('.world')
  const width = async () => (await world.boundingBox())!.width
  const initial = await width()
  const client = await context.newCDPSession(page)
  const finger = (x: number, id = 1) => ({ x, y: 385, id })
  const touch = (
    type: 'touchStart' | 'touchEnd' | 'touchMove',
    ...points: ReturnType<typeof finger>[]
  ) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await touch('touchStart', finger(140), finger(250, 2))
  await touch('touchMove', finger(95), finger(295, 2))
  await touch('touchEnd')
  await expect.poll(width).toBeGreaterThan(initial * 1.3)
  await expect(page.locator('dialog')).toHaveCount(0)
  await page.getByLabel(ui.fit).tap()
  await page.waitForTimeout(650)
  expect(await width()).toBeCloseTo(390, 0)
  await page.setViewportSize({ width: 392, height: 844 })
  await page.waitForTimeout(650)
  for (let i = 0; i < 3; i++) {
    await touch('touchStart', finger(32))
    await touch('touchMove', finger(370))
    await touch('touchEnd')
  }
  await expect(page.locator('#lantern')).toBeInViewport()
  await page.locator('#lantern').tap()
  await expect(page.locator('dialog')).toContainText(letters.lantern.title)
  await page.getByLabel(ui.close).tap()
  await expect(page.locator('dialog')).toHaveCount(0)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForTimeout(700)
  await expect(world).toBeInViewport({ ratio: 0.99 })
  await page.locator('#book').tap()
  await expect(page.locator('.portrait .book')).toBeVisible()
  expect(
    await page
      .locator('.portrait .book')
      .evaluate((el) => getComputedStyle(el, '::after').content),
  ).toBe('none')
  await expect(page.locator('dialog')).toContainText(letters.book.title)
  await context.close()
})
test('Audio, reduced motion and keyboard', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel(ui.enable).click()
  await page.getByLabel(ui.settings).click()
  await page.getByText(ui.lite, { exact: true }).click()
  await expect(page.locator('main')).toHaveClass(/lite/)
  await page.getByText(ui.off, { exact: true }).click()
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.locator('main')).toHaveClass(/off/)
  await expect(page.getByLabel(ui.mute)).toBeVisible()
  await page.locator('.enter').press('Enter')
  await page.locator('#window').press('Enter')
  await expect(page.locator('dialog')).toContainText(letters.window.title)
})
