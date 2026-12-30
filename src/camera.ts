import { useState, useRef, useLayoutEffect } from 'react'
import type { PointerEvent as PE } from 'react'
import { W, H, motion } from './scene'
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
export function useCamera(welcome: boolean) {
  const initial = () => ({ k: base(welcome), x: 0, y: 0 })
  const [view, set] = useState<View>(initial)
  const pointers = useRef(new Map<number, Point>()).current
  const tapTimer = useRef<number | undefined>(undefined)
  const drag = useRef(false),
    start = useRef({ x: 0, y: 0 })
  const [moving, movingSet] = useState(false)
  useLayoutEffect(() => {
    function reset() {
      set({ k: base(welcome), x: 0, y: 0 })
      pointers.clear()
      movingSet(false)
    }
    reset()
    window.addEventListener('resize', reset)
    return () => window.removeEventListener('resize', reset)
  }, [welcome, pointers])
  const zoom = (factor: number, p = { x: 0, y: 0 }, delta = { x: 0, y: 0 }) =>
    set((old) => {
      const k = Math.min(
        Math.max(base(false), fit()) * motion.maximum,
        Math.max(fit(), old.k * factor),
      )
      return clamp({
        k,
        x: p.x + ((old.x - p.x) * k) / old.k + delta.x,
        y: p.y + ((old.y - p.y) * k) / old.k + delta.y,
      })
    })
  function up(e: PE) {
    pointers.delete(e.pointerId)
    if (!pointers.size) movingSet(false)
  }
  const events = {
    onPointerDown(e: PE<HTMLDivElement>) {
      clearTimeout(tapTimer.current)
      if (welcome || e.button !== 0) return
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
      movingSet(true)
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
          ? e.target.closest<HTMLButtonElement>('.object')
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
      if (drag.current && e.detail) e.stopPropagation()
    },
    onWheel(e: React.WheelEvent) {
      if (!welcome && !e.ctrlKey)
        zoom(Math.exp(-e.deltaY * 0.001), {
          x: e.clientX - innerWidth / 2,
          y: e.clientY - innerHeight / 2,
        })
    },
  }
  const center = (x: number, y: number) =>
    set((v) => clamp({ ...v, x: (W / 2 - x) * v.k, y: (H / 2 - y) * v.k }))
  return {
    view,
    events,
    moving,
    zoom,
    center,
    reset: () => set({ x: 0, y: 0, k: fit() }),
  }
}
