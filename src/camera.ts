import { useRef, useLayoutEffect } from 'react'
import type { PointerEvent as PE } from 'react'
import { W, H, motion, scene } from './scene'
type Point = { x: number; y: number }
type View = Point & { k: number }
const bound = (x: number, n: number) => Math.max(-n, Math.min(n, x))
const fit = () => Math.min(innerWidth / W, innerHeight / H)
const base = (welcome: boolean) =>
  welcome
    ? Math.max(innerWidth / W, innerHeight / H)
    : innerWidth < innerHeight
      ? Math.max(fit(), (innerHeight * motion.portraitScale) / H)
      : fit()
function clamp({ x, y, k }: View) {
  return {
    x: bound(x, Math.max(0, (W * k - innerWidth) / 2)),
    y: bound(y, Math.max(0, (H * k - innerHeight) / 2)),
    k,
  }
}
function position(points: Map<number, Point>) {
  const [a, b] = [...points.values()]
  return b
    ? {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        d: Math.hypot(a.x - b.x, a.y - b.y),
      }
    : { ...a, d: 0 }
}
export function useCamera(welcome: boolean, counting: boolean) {
  const world = useRef<HTMLDivElement>(null)
  const view = useRef<View>({ x: 0, y: 0, k: 1 })
  const frame = useRef(0)
  function paint() {
    frame.current = 0
    const node = world.current
    if (!node) return
    const { x, y, k } = view.current
    node.style.transform =
      'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) scale(' + k + ')'
    if (!node.classList.contains('moving'))
      node.style.setProperty('--hit', 44 / k + 'px')
  }
  function set(v: View, batch = false) {
    view.current = v
    if (batch) {
      if (!frame.current) frame.current = requestAnimationFrame(paint)
    } else {
      cancelAnimationFrame(frame.current)
      paint()
    }
  }
  function frameClock() {
    const k = base(false)
    const [x, b, , h] = scene.clock
    set(
      clamp({
        x: (W / 2 - x) * k,
        y: (H / 2 - b + h / 2) * k - innerHeight * 0.18,
        k,
      }),
    )
  }
  const pointers = useRef(new Map<number, Point>()).current
  const tapTimer = useRef<number | undefined>(undefined)
  const drag = useRef(false),
    start = useRef({ x: 0, y: 0 })
  const countingNow = useRef(counting)
  useLayoutEffect(() => {
    countingNow.current = counting
  }, [counting])
  useLayoutEffect(() => {
    function reset() {
      pointers.clear()
      world.current?.classList.remove('moving')
      if (countingNow.current) frameClock()
      else set({ k: base(welcome), x: 0, y: 0 })
    }
    reset()
    window.addEventListener('resize', reset)
    return () => {
      window.removeEventListener('resize', reset)
      cancelAnimationFrame(frame.current)
      frame.current = 0
      clearTimeout(tapTimer.current)
    }
  }, [welcome, pointers])
  const zoom = (factor: number, p = { x: 0, y: 0 }, delta = { x: 0, y: 0 }) => {
    const old = view.current
    const k = Math.min(
      Math.max(base(false), fit()) * motion.maximum,
      Math.max(fit(), old.k * factor),
    )
    set(
      clamp({
        k,
        x: p.x + ((old.x - p.x) * k) / old.k + delta.x,
        y: p.y + ((old.y - p.y) * k) / old.k + delta.y,
      }),
      true,
    )
  }
  function up(e: PE) {
    pointers.delete(e.pointerId)
    if (!pointers.size && drag.current) {
      if (frame.current) {
        cancelAnimationFrame(frame.current)
        paint()
      }
      world.current?.classList.remove('moving')
      paint()
    }
  }
  const events = {
    onPointerDown(e: PE<HTMLDivElement>) {
      clearTimeout(tapTimer.current)
      if (welcome || counting || e.button !== 0) return
      const p = { x: e.clientX, y: e.clientY }
      if (!pointers.size) {
        drag.current = false
        start.current = p
      }
      pointers.set(e.pointerId, p)
      if (pointers.size > 1) drag.current = true
    },
    onPointerMove(e: PE<HTMLDivElement>) {
      if (!pointers.has(e.pointerId)) return
      if (
        !drag.current &&
        Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) < 7
      )
        return
      drag.current = true
      world.current?.classList.add('moving')
      e.currentTarget.setPointerCapture(e.pointerId)
      const prev = position(pointers)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const next = position(pointers)
      zoom(
        prev.d && next.d ? next.d / prev.d : 1,
        { x: prev.x - innerWidth / 2, y: prev.y - innerHeight / 2 },
        { x: next.x - prev.x, y: next.y - prev.y },
      )
    },
    onPointerUp(e: PE) {
      // Chrome can suppress the first synthetic click immediately after a swipe.
      const target =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>('.object,.print')
          : null
      if (
        e.pointerType === 'touch' &&
        target &&
        !drag.current &&
        pointers.size === 1
      ) {
        tapTimer.current = window.setTimeout(() => target.click(), 110)
      }
      up(e)
    },
    onPointerCancel: up,
    onPointerLeave: up,
    onClickCapture(e: React.MouseEvent) {
      clearTimeout(tapTimer.current)
      if (drag.current && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
    onWheel(e: React.WheelEvent) {
      if (!welcome && !counting && !e.ctrlKey)
        zoom(Math.exp(-e.deltaY * 0.001), {
          x: e.clientX - innerWidth / 2,
          y: e.clientY - innerHeight / 2,
        })
    },
  }
  const center = (x: number, y: number) =>
    set(
      clamp({
        k: view.current.k,
        x: (W / 2 - x) * view.current.k,
        y: (H / 2 - y) * view.current.k,
      }),
    )
  return {
    world,
    frameClock,
    events,
    zoom,
    center,
    reset: () => set({ x: 0, y: 0, k: fit() }),
  }
}
