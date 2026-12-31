// Render tiny transparent lighting maps offline using the same browser as the tests.
import { chromium } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { scene, treeLights, ids, recordPlayer } from '../src/scene.ts'
const browser = await chromium.launch({
  channel: process.env.CHROME ? 'chrome' : undefined,
})
try {
  const page = await browser.newPage()
  await mkdir('public/fx', { recursive: true })
  async function save(name, url) {
    await writeFile(
      'public/fx/' + name + '.webp',
      Buffer.from(url.split(',')[1], 'base64'),
    )
  }
  for (const id of [...ids.filter((key) => key !== 'window'), 'vinyl']) {
    const src =
      'data:image/png;base64,' +
      (await readFile('public/art/' + id + '.png')).toString('base64')
    const [, , width, height] =
      id === 'vinyl'
        ? [0, 0, recordPlayer.width, recordPlayer.height]
        : scene[id]
    const map = await page.evaluate(
      async ({ src, width, height }) => {
        const image = new Image()
        image.src = src
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil((width + 48) / 2)
        canvas.height = Math.ceil((height + 48) / 2)
        const ctx = canvas.getContext('2d')
        // Place the original outside the canvas. Only its blurred alpha is drawn inside.
        ctx.shadowOffsetX = canvas.width
        for (const [blur, color] of [
          [11, '#ff991f'],
          [4, '#ffcd70'],
        ]) {
          ctx.shadowBlur = blur
          ctx.shadowColor = color
          ctx.drawImage(image, 12 - canvas.width, 12, width / 2, height / 2)
        }
        return canvas.toDataURL('image/webp', 0.88)
      },
      { src, width, height },
    )
    await save(id, map)
  }
  for (let group = 0; group < 3; group++) {
    const url = await page.evaluate(
      ({ treeLights, group }) => {
        const canvas = document.createElement('canvas')
        canvas.width = 175
        canvas.height = 251
        const c = canvas.getContext('2d')
        for (const [index, [left, top]] of treeLights.entries()) {
          if (index % 3 !== group) continue
          const x = (left * canvas.width) / 100,
            y = (top * canvas.height) / 100,
            r = index === 0 ? 20 : 10
          const g = c.createRadialGradient(x, y, 0, x, y, r)
          g.addColorStop(0, '#fff8bc')
          g.addColorStop(0.22, '#ffca53bf')
          g.addColorStop(1, '#ffae1300')
          c.fillStyle = g
          c.fillRect(x - r, y - r, 2 * r, 2 * r)
        }
        return canvas.toDataURL('image/webp', 0.95)
      },
      { treeLights, group },
    )
    await save('lights' + group, url)
  }
} finally {
  await browser.close()
}
