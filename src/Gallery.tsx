import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { ui } from './content'
import { vars } from './Sprite'
import { garland, photos, photoPath, framePath, labels } from './photoConfig'
import './gallery.css'

const percent = (v: number, size: number) => (100 * v) / size + '%'
export function Garland({
  disabled,
  highlight,
  opened,
  onOpen,
  center,
}: {
  disabled: boolean
  highlight: boolean
  opened: number | null
  onOpen: (index: number) => void
  center: (x: number, y: number) => void
}) {
  return (
    <div
      className={'garland' + (highlight ? ' outlined' : '')}
      role="group"
      aria-label={labels.gallery}
      style={{
        left: garland.left,
        top: garland.top,
        width: garland.width,
        height: garland.height,
        zIndex: garland.layer,
      }}
    >
      <img className="cord" src={garland.cord} alt="" />
      {garland.lights.map(([x, y], i) => (
        <i
          key={i}
          style={{
            left: percent(x, 2172),
            top: percent(y, 724),
            animationDelay: -i * 0.83 + 's',
            animationDuration: 2.1 + (i % 3) * 0.38 + 's',
          }}
        />
      ))}
      {photos.map(
        (
          {
            box: [x, y, w, h],
            pivot,
            center: [cx, cy],
            square,
            angle,
            crop,
            period,
          },
          i,
        ) => (
          <button
            key={i}
            disabled={disabled}
            aria-label={labels.photo(i)}
            id={'print-' + i}
            className={'print' + (opened === i ? ' lifted' : '')}
            style={{
              left: percent(x, 2172),
              top: percent(y, 724),
              width: percent(w, 2172),
              height: percent(h, 724),
            }}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible') && opened === null)
                center(
                  garland.left + (cx * garland.width) / 2172,
                  garland.top + (cy * garland.height) / 724,
                )
            }}
            onClick={() => onOpen(i)}
          >
            <span
              className="swing"
              style={vars({
                transformOrigin:
                  percent(pivot[0] - x, w) + ' ' + percent(pivot[1] - y, h),
                animationDuration: period + 's',
                animationDelay: -(i + 1) * 1.73 + 's',
              })}
            >
              <span className="paper">
                <img
                  className="snapshot"
                  alt=""
                  src={photoPath(i)}
                  draggable={false}
                  style={{
                    left: percent(cx - x, w),
                    top: percent(cy - y, h),
                    width: percent(square, w),
                    objectPosition: crop,
                    transform: 'translate(-50%,-50%) rotate(' + angle + 'deg)',
                  }}
                />
                <img
                  className="frame"
                  src={framePath(i)}
                  draggable={false}
                  alt=""
                />
              </span>
            </span>
          </button>
        ),
      )}
    </div>
  )
}

export function Viewer({
  index,
  setIndex,
  flight,
  finish,
}: {
  index: number
  setIndex: (i: number) => void
  flight: number
  finish: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const picture = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const go = (delta: number) => {
    if (!closing) setIndex((index + delta + photos.length) % photos.length)
  }
  function close() {
    if (!closing) setClosing(true)
  }
  useLayoutEffect(() => {
    // Chrome sometimes drops the synthetic click following a swipe.
    // Handle a tap ending inside its button once, without a delayed second click.
    const modal = dialog.current!
    function tap(event: TouchEvent) {
      if (
        !event.cancelable ||
        event.touches.length ||
        event.changedTouches.length !== 1
      )
        return
      const button =
        event.target instanceof Element && event.target.closest('button')
      if (!button) return
      const { clientX, clientY } = event.changedTouches[0]
      event.preventDefault()
      if (button.contains(document.elementFromPoint(clientX, clientY)))
        button.click()
    }
    modal.addEventListener('touchend', tap, { passive: false })
    return () => modal.removeEventListener('touchend', tap)
  }, [])
  // Only the first and last frames travel to the cord. Paging stays in place.
  useLayoutEffect(() => {
    const modal = dialog.current!
    if (!modal.open) modal.showModal()
    const target = picture.current!
    const origin = document
      .querySelector('#print-' + index + ' .snapshot')!
      .getBoundingClientRect()
    const dest = target.getBoundingClientRect()
    const dx = origin.left + origin.width / 2 - dest.left - dest.width / 2
    const dy = origin.top + origin.height / 2 - dest.top - dest.height / 2
    const small = {
      transform:
        'translate(' +
        dx +
        'px,' +
        dy +
        'px) rotate(' +
        photos[index].angle +
        'deg) scale(' +
        origin.width / dest.width +
        ')',
      opacity: 0.72,
    }
    const animation = target.animate(
      [small, { transform: 'none', opacity: 1 }],
      {
        duration: flight,
        direction: closing ? 'reverse' : 'normal',
        easing: 'cubic-bezier(.22,.68,.24,1)',
        fill: 'both',
      },
    )
    if (closing)
      animation.onfinish = () => {
        modal.close()
        finish()
      }
    return () => animation.cancel()
  }, [closing])
  return (
    <dialog
      ref={dialog}
      aria-label={labels.gallery}
      className={'viewer' + (closing ? ' closing' : '')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1)
        if (e.key === 'ArrowRight') go(1)
      }}
    >
      <div
        className="photo-card"
        ref={picture}
        onTouchStart={(e) => {
          const t = e.touches[0]
          touch.current =
            e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
        }}
        onTouchCancel={() => {
          touch.current = null
        }}
        onTouchEnd={(e) => {
          const from = touch.current
          touch.current = null
          if (!from) return
          const dx = e.changedTouches[0].clientX - from.x,
            dy = e.changedTouches[0].clientY - from.y
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4)
            go(dx > 0 ? -1 : 1)
        }}
      >
        <img
          key={index}
          alt={labels.photo(index)}
          src={photoPath(index)}
          draggable={false}
        />
      </div>
      <button className="photo-close" onClick={close} aria-label={ui.close}>
        <X />
      </button>
      <div className="photo-controls">
        <button onClick={() => go(-1)} aria-label={labels.previous}>
          <ChevronLeft />
        </button>
        <span aria-live="polite" aria-label={labels.photo(index)}>
          {photos.map((_, i) => (
            <i key={i} className={index === i ? 'active' : ''} />
          ))}
        </span>
        <button onClick={() => go(1)} aria-label={labels.next}>
          <ChevronRight />
        </button>
      </div>
    </dialog>
  )
}
