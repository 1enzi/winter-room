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
function glow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  alpha: number,
  color = '255,150,51',
) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, 'rgba(' + color + ',' + alpha + ')')
  g.addColorStop(1, 'rgba(' + color + ',0)')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function Atmosphere({
  level,
  celebrate,
  bright,
  windowOnly = false,
}: {
  level: Level
  celebrate: boolean
  bright: boolean
  windowOnly?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext('2d')!
    const lite = level === 'lite',
      still = level === 'off'
    const scale = lite
      ? 0.55
      : matchMedia('(pointer:coarse)').matches
        ? 0.78
        : 1
    canvas.width = Math.round(W * scale)
    canvas.height = Math.round(H * scale)
    c.scale(scale, scale)
    const mask = new Path2D()
    for (const polygon of panes) {
      const p = polygon.split(' ').map(Number)
      mask.moveTo(p[0], p[1])
      for (let i = 2; i < p.length; i += 2) mask.lineTo(p[i], p[i + 1])
      mask.closePath()
    }
    let frame = 0,
      last = 0,
      elapsed = 0
    const draw = (now: number) => {
      if (!still) frame = requestAnimationFrame(draw)
      if (last && now - last < 1000 / (lite ? 18 : motion.particleFps)) return
      elapsed += last ? (now - last) / 1000 : 0
      last = now
      const t = still ? 0 : now / 1000
      c.clearRect(0, 0, W, H)
      c.save()
      c.clip(mask)
      for (const [x, y, z, p] of flakes.slice(0, lite ? 68 : undefined)) {
        c.fillStyle = 'rgba(230,241,255,' + (0.32 + 0.6 * z) + ')'
        const s = 1.3 + z * 3
        c.fillRect(
          Math.round(x + Math.sin(t * 0.78 + p) * (5 + z * 13)),
          Math.round((y + (15 + z * 39) * t) % 550),
          s,
          s,
        )
      }
      if (celebrate)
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
      if (windowOnly) return
      c.globalCompositeOperation = 'lighter'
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
      for (let i = 0; i < 7; i++) {
        const h =
          24 +
          Math.sin(t * 6 + i) * 11 +
          Math.cos(t * 9 + i * 3) * 9 +
          (3 - Math.abs(i - 3)) * 13
        for (let j = 0; j < h; j += 4) {
          const w = 12 * (1 - j / h)
          c.fillStyle = 'rgba(255,134,30,.19)'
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
      for (const [x, p, z] of sparks) {
        const u = (t * (0.38 + z * 0.4) + p) % 1
        c.fillStyle = 'rgba(255,177,70,' + (1 - u) + ')'
        c.fillRect(x + Math.sin(u * 7 + p) * 11, 587 - u * 100, 2 + z, 5)
      }
      if (!lite)
        for (const [x, y, z, p] of dust) {
          const u = (t * (0.07 + 0.04 * z) + p) % 1
          c.fillStyle = 'rgba(255,187,80,' + 0.45 * Math.sin(u * Math.PI) + ')'
          c.fillRect(
            x + Math.sin(t * 0.5 + p) * 12,
            y - u * 90,
            1 + z * 2,
            1 + z * 2,
          )
        }
      c.globalCompositeOperation = 'source-over'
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
  }, [level, celebrate, bright, windowOnly])
  return <canvas ref={ref} aria-hidden="true" />
}
