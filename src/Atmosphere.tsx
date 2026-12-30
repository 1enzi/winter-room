import { useEffect, useRef } from 'react'
import { W, H, lights, candles, motion, panes } from './scene'
export type Level = 'full' | 'lite' | 'off'
const rand = (n: number) => Math.random() * n
const flakes = Array.from({ length: motion.snow }, () => [
  330 + rand(650),
  rand(550),
  rand(1),
  rand(6),
])
const dust = Array.from({ length: motion.dust }, (_, i) => [
  i % 3 === 0 ? 1440 + rand(110) : 90 + rand(1460),
  310 + rand(490),
  rand(1),
  rand(6),
])
const sparks = Array.from({ length: motion.sparks }, () => [
  1462 + rand(56),
  rand(6),
  rand(1),
])
const shows = Array.from({ length: 15 }, (_, i) => ({
  x: 475 + rand(308),
  y: 270 + rand(146),
  color: ['#ffb47a', '#ffe6a1', '#a9faff', '#ff9490'][i % 4],
  delay: i * 0.69,
  size: 56 + rand(61),
}))
// Built once. Reuse a single light texture and cached pane coverage for each snowflake.
function texture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const c = canvas.getContext('2d')!
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, '#ff9633')
  g.addColorStop(1, '#ff963300')
  c.fillStyle = g
  c.fillRect(0, 0, 96, 96)
  return canvas
}
function paneMask() {
  const path = new Path2D()
  for (const polygon of panes) {
    const p = polygon.split(' ').map(Number)
    path.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], p[i + 1])
    path.closePath()
  }
  const canvas = document.createElement('canvas')
  canvas.width = 660
  canvas.height = 510
  const c = canvas.getContext('2d')!
  c.translate(-330, 0)
  c.fill(path)
  const bits = c.getImageData(0, 0, 660, 510).data
  const inside = new Uint8Array(660 * 510)
  for (let i = 0; i < inside.length; i++)
    inside[i] = bits[i * 4 + 3] === 255 ? 1 : 0
  return { path, inside }
}
const orb = texture()
const { path, inside } = paneMask()
function glow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  alpha: number,
) {
  c.globalAlpha = alpha
  c.drawImage(orb, x - r, y - r, 2 * r, 2 * r)
  c.globalAlpha = 1
}
export function Atmosphere({
  level,
  celebrate,
  bright,
  frozen = false,
  windowOnly = false,
}: {
  level: Level
  celebrate: boolean
  bright: boolean
  frozen?: boolean
  windowOnly?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (frozen) return
    const canvas = ref.current!,
      c = canvas.getContext('2d')!
    const lite = level === 'lite',
      still = level === 'off'
    const mobile = matchMedia('(pointer:coarse)').matches
    const scale = lite ? 0.33 : windowOnly ? 0.5 : mobile ? 0.46 : 0.6
    const left = windowOnly ? 330 : 60,
      width = windowOnly ? 660 : 1600,
      height = windowOnly ? 510 : 800
    const interval = 1000 / (lite ? 12 : mobile ? 20 : motion.particleFps)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    c.scale(canvas.width / width, canvas.height / height)
    c.translate(-left, 0)
    const snow = flakes.slice(0, lite ? 60 : mobile ? 128 : flakes.length)
    let frame = 0,
      last = 0,
      elapsed = 0
    const draw = (now: number) => {
      if (!still) frame = requestAnimationFrame(draw)
      if (last && now - last < interval - 1) return
      elapsed += last ? (now - last) / 1000 : 0
      last = now
      const t = still ? 0 : now / 1000
      c.clearRect(left, 0, width, height)
      c.fillStyle = '#e6f1ff'
      for (const [x, y, z, p] of snow) {
        const px = Math.round(x + Math.sin(t * 0.78 + p) * (5 + z * 13))
        const py = Math.round((y + (15 + z * 39) * t) % 550)
        // Test the four corners of the 4px flake against the window mask.
        const i = py * 660 + px - 330
        if (
          px < 330 ||
          px > 983 ||
          !inside[i] ||
          !inside[i + 4 * 660 + 4] ||
          !inside[i + 4] ||
          !inside[i + 4 * 660]
        )
          continue
        c.globalAlpha = 0.32 + 0.6 * z
        const s = 1.3 + z * 3
        c.fillRect(px, py, s, s)
      }
      c.globalAlpha = 1
      if (celebrate) {
        c.save()
        c.clip(path)
        for (const { x, y, color, delay, size } of shows) {
          const age = still ? (delay < 2 ? 0.47 : 2) : elapsed - delay
          if (age < 0 || age > 1.45) continue
          glow(c, x, y, size, 0.25 * (1 - age / 1.45))
          c.fillStyle = color
          for (let i = 0; i < (lite ? 18 : 42); i++) {
            const a = i * 2.4,
              s = size * (i % 4 === 0 ? 0.62 : 1)
            for (let j = 0; j < (lite ? 2 : 5); j++) {
              const dt = Math.max(0, age - j * 0.04),
                r = s * (1 - Math.exp(-3 * dt))
              c.globalAlpha =
                Math.max(0, 1 - Math.pow(age / 1.45, 2)) * (1 - j / 5)
              c.fillRect(
                Math.round(x + Math.cos(a) * r),
                Math.round(y + Math.sin(a) * r + 28 * dt * dt),
                4,
                4,
              )
            }
          }
          c.globalAlpha = 1
        }
        c.restore()
      }
      if (windowOnly) return

      lights.forEach(([x, y], i) =>
        glow(
          c,
          x,
          y,
          bright ? 30 : 21,
          (bright ? 0.45 : 0.25) +
            0.18 * Math.sin(t * (1.37 + (i % 4) * 0.22) + i * 2.4),
        ),
      )
      candles.forEach(([x, y], i) => {
        const f = Math.sin(8 * t + i * 2) * 0.15 + Math.sin(13 * t + i) * 0.09
        glow(c, x, y, 36, 0.32 + f)
        glow(c, x + f * 6, y - 3, 9, 0.65 + f)
      })
      const flicker =
        0.5 +
        0.26 * Math.sin(t * 7) +
        0.16 * Math.sin(t * 12) +
        0.08 * Math.sin(t * 27)
      glow(c, 1487, 560, 146, 0.12 + flicker * 0.17)
      c.save()
      c.translate(1480, 710)
      c.scale(1.3, 0.52)
      glow(c, 0, 0, 123, 0.09 + 0.12 * flicker)
      c.restore()
      c.fillStyle = 'rgba(255,157,30,.26)'
      for (let i = 0; i < 7; i++) {
        const h =
          24 +
          Math.sin(t * 6 + i) * 11 +
          Math.cos(t * 9 + i * 3) * 9 +
          (3 - Math.abs(i - 3)) * 13
        for (let j = 0; j < h; j += 4) {
          const w = 12 * (1 - j / h)

          c.fillRect(
            1444 +
              i * 12 +
              Math.round(Math.sin(t * 8 + j * 0.1 + i) * j * 0.11),
            582 - j,
            w,
            4,
          )
        }
      }
      c.fillStyle = '#ffb146'
      for (const [x, p, z] of sparks) {
        const u = (t * (0.38 + z * 0.4) + p) % 1
        c.globalAlpha = 1 - u
        c.fillRect(x + Math.sin(u * 7 + p) * 11, 587 - u * 100, 2 + z, 5)
      }
      c.fillStyle = '#ffbb50'
      if (!lite)
        for (const [x, y, z, p] of dust) {
          const u = (t * (0.07 + 0.04 * z) + p) % 1
          c.globalAlpha = 0.45 * Math.sin(u * Math.PI)
          c.fillRect(
            x + Math.sin(t * 0.5 + p) * 12,
            y - u * 90,
            1 + z * 2,
            1 + z * 2,
          )
        }
      c.globalAlpha = 1
    }
    function resume() {
      cancelAnimationFrame(frame)
      last = 0
      if (!document.hidden) draw(performance.now())
    }
    resume()
    document.addEventListener('visibilitychange', resume)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [level, celebrate, bright, windowOnly, frozen])
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={
        windowOnly
          ? {
              left: (330 / W) * 100 + '%',
              width: (660 / W) * 100 + '%',
              height: (510 / H) * 100 + '%',
            }
          : { left: 60, width: 1600, height: 800 }
      }
    />
  )
}
