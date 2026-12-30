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
test('Narrow screens keep the archive, toolbar and close button inside the frame', async ({
  page,
}) => {
  await page.addInitScript(
    (seen) =>
      localStorage.setItem(
        'winter-room-2027',
        JSON.stringify({ seen, midnight: true }),
      ),
    ids,
  )
  await page.goto('./')
  await page.locator('.enter').click()
  const halos = await page
    .locator('.object .sprite')
    .evaluateAll(async (elements) =>
      Promise.all(
        elements.map(async (el) => {
          const image = new Image()
          image.src = getComputedStyle(el, '::before').backgroundImage.slice(
            5,
            -2,
          )
          await image.decode()
          return image.naturalWidth
        }),
      ),
    )
  expect(halos).toHaveLength(8)
  for (const width of [272, 280, 320, 344, 360, 390, 430]) {
    await page.setViewportSize({ width, height: width < 320 ? 548 : 754 })
    const archive = page.locator('.archive')
    const a = (await archive.boundingBox())!,
      z = (await page.locator('.zooms').boundingBox())!
    expect(a.x + a.width).toBeLessThan(z.x)
    await archive.click()
    const list = page.locator('.list button')
    await expect(list).toHaveCount(9)
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === 'running' &&
              a.effect?.getTiming().iterations === 1,
          )
          .map((a) => a.finished.catch(() => {})),
      ),
    )
    expect(
      await page
        .locator('dialog')
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBe(0)
    expect(
      await page
        .locator('article')
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBe(0)
    const close = (await page.locator('.close').boundingBox())!,
      trim = (await page.locator('article .trim').boundingBox())!
    expect(trim.x + trim.width).toBeLessThan(close.x)
    expect(
      Math.abs(trim.y + trim.height / 2 - close.y - close.height / 2),
    ).toBeLessThan(1)
    expect(Math.abs(trim.x + trim.width / 2 - width / 2)).toBeLessThan(2)
    expect(
      await page
        .locator('.world')
        .evaluate(
          (el) =>
            el
              .getAnimations({ subtree: true })
              .filter((a) => a.playState === 'running').length,
        ),
    ).toBe(0)
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog')).toHaveCount(0)
  }
})
test('Countdown leaves the dial visible on a narrow phone and after rotation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 272, height: 548 })
  await page.addInitScript(
    (seen) =>
      localStorage.setItem('winter-room-2027', JSON.stringify({ seen })),
    ids.filter((id) => id !== 'gift'),
  )
  await page.goto('./')
  await page.locator('.enter').click()
  const status = page.getByRole('status')
  await expect(status).toContainText(ui.ticking)
  for (const [width, height] of [
    [272, 548],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(740)
    const clock = (await page.locator('#clock').boundingBox())!,
      banner = (await status.boundingBox())!
    expect(clock.y + clock.height).toBeLessThan(banner.y)
    expect(clock.x).toBeGreaterThanOrEqual(0)
    expect(clock.x + clock.width).toBeLessThanOrEqual(width)
    expect(banner.y + banner.height).toBeLessThanOrEqual(height)
  }
})
