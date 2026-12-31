import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import {
  Settings,
  CircleHelp,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Mail,
  Minus,
  Plus,
  Scan,
  X,
  ChevronRight,
  Check,
} from 'lucide-react'
import '@fontsource/kurale/cyrillic.css'
import '@fontsource/kurale/latin.css'
import '@fontsource/pt-sans/cyrillic-400.css'
import '@fontsource/pt-sans/latin-400.css'
import './styles.css'
import { letters, ui, type Item } from './content'
import { W, H, scene, recordPlayer, complete, ids, art, motion } from './scene'
import { Atmosphere, type Level } from './Atmosphere'
import { Sprite, vars } from './Sprite'
import { useCamera } from './camera'
import { cue, fireplace } from './audio'
import { Garland, Viewer } from './Gallery'
import { photos, photoPath, framePath, garland, labels } from './photoConfig'

type Panel = Item | 'settings' | 'archive'
const key = 'winter-room-2027'
function read() {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') ?? {}
  } catch {
    return {}
  }
}
const saved = read()
const startingItems = ids.filter(
  (id) => Array.isArray(saved.seen) && saved.seen.includes(id),
)
const startingLevel: Level = ['full', 'lite', 'off'].includes(saved.level)
  ? saved.level
  : matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'off'
    : 'full'
function Star() {
  return (
    <svg
      viewBox="0 0 17 17"
      aria-hidden="true"
      className="star"
      fill="currentColor"
    >
      <path d="M8 0h1v4h1v2h1v1h2v1h4v1h-4v1h-2v1h-1v2H9v4H8v-4H7v-2H6v-1H4V9H0V8h4V7h2V6h1V4h1Z" />
      <path d="M8 5h1v7H8zM5 8h7v1H5z" fill="#fff5cb" />
    </svg>
  )
}
function Trim() {
  return (
    <div className="trim">
      <b />
      <Star />
      <b />
    </div>
  )
}
function App() {
  const [load, setLoad] = useState<'wait' | 'ok' | 'err'>('wait')
  const [welcome, setWelcome] = useState(true)
  const [seen, setSeen] = useState<Item[]>(startingItems)
  const [sound, setSound] = useState(saved.sound === true)
  const soundStarted = useRef(false)
  const [level, setLevel] = useState<Level>(startingLevel)
  const [panel, open] = useState<Panel | null>(null)
  const [closing, setClosing] = useState(false)
  const [phase, phaseSet] = useState<'room' | 'count' | 'show' | 'done'>(
    saved.midnight && complete(startingItems) ? 'done' : 'room',
  )
  const [hint, hintSet] = useState(false)
  const [photo, setPhoto] = useState<number | null>(null)
  const [gallerySeen, seeGallery] = useState(saved.gallerySeen === true)
  const [vinylSeen, seeVinyl] = useState(saved.vinylSeen === true)
  const [help, setHelp] = useState(false)
  const [full, setFull] = useState(false)
  const [paused, pause] = useState(document.hidden)
  const camera = useCamera(welcome, phase === 'count')
  const dialog = useRef<HTMLDialogElement>(null),
    portrait = useRef<HTMLDivElement>(null)
  const locked = phase === 'room' || phase === 'count',
    count = phase === 'count',
    show = phase === 'show'
  const item =
    panel && panel !== 'settings' && panel !== 'archive' ? panel : null
  const waiting = item === 'gift' && locked
  const lastButton = useRef<HTMLElement | null>(null)
  const fly = level === 'off' ? 0 : motion.flight
  const viewing = !!panel || photo !== null
  const available = (id: Item) =>
    !seen.includes(id) && (id !== 'gift' || !locked)
  const allSeen = gallerySeen && vinylSeen && !ids.some(available)
  const doneNotice = help && allSeen && !viewing && phase === 'done'
  useEffect(() => {
    if (!doneNotice) return
    const timer = setTimeout(() => setHelp(false), motion.hint)
    return () => clearTimeout(timer)
  }, [doneNotice])
  const data = { seen, sound, level, midnight: !locked, gallerySeen, vinylSeen }
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(data))
    } catch {
      /* Session-only progress */
    }
  }, [seen, sound, level, locked, gallerySeen, vinylSeen])
  useEffect(() => {
    const urls = new Set([
      ...ids.map(art),
      recordPlayer.image,
      garland.cord,
      ...photos.map((_, i) => framePath(i)),
      ...photos.map((_, i) => photoPath(i)),
    ])
    Promise.all([
      ...Array.from(urls, (url) => {
        const img = new Image()
        img.src = url
        return img.decode()
      }),
      document.fonts.load('40px Kurale', 'Место'),
    ]).then(
      () => setLoad('ok'),
      () => setLoad('err'),
    )
    function visibility() {
      pause(document.hidden)
    }
    function fullscreen() {
      setFull(!!document.fullscreenElement)
    }
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('fullscreenchange', fullscreen)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('fullscreenchange', fullscreen)
    }
  }, [])
  useEffect(() => {
    if (soundStarted.current) void fireplace(sound && !paused)
  }, [sound, paused])
  useEffect(() => {
    if (!hint) return
    const id = setTimeout(() => hintSet(false), motion.hint)
    return () => clearTimeout(id)
  }, [hint])
  useEffect(() => {
    if (!welcome && !viewing && phase === 'room' && complete(seen)) {
      camera.frameClock()
      phaseSet('count')
    }
  }, [welcome, viewing, phase, seen])
  useEffect(() => {
    if (paused || (!count && !show)) return
    if (count) cue('tick', sound)
    const interval = count
      ? setInterval(() => cue('tick', sound), 1000)
      : undefined
    const timer = setTimeout(
      () => {
        if (count) {
          camera.center(700, 430)
          phaseSet('show')
          cue('bell', sound)
        } else {
          phaseSet('done')
          camera.center(897, 557)
        }
      },
      count ? (level === 'off' ? 1200 : motion.midnight) : motion.fireworks,
    )
    return () => {
      clearInterval(interval)
      clearTimeout(timer)
    }
  }, [phase, paused])
  function select(p: Panel) {
    if (closing || count) return
    if (!panel) lastButton.current = document.activeElement as HTMLElement
    if (
      p !== 'settings' &&
      p !== 'archive' &&
      !(p === 'gift' && locked) &&
      !seen.includes(p)
    )
      setSeen([...seen, p])
    cue('tap', sound)
    hintSet(false)
    open(p)
  }
  function close() {
    if (closing) return
    setClosing(true)
    setTimeout(
      () => {
        dialog.current?.close()
        open(null)
        setClosing(false)
        lastButton.current?.focus({ preventScroll: true })
      },
      item ? fly : Math.min(220, fly),
    )
  }
  useLayoutEffect(() => {
    if (!panel) return
    const d = dialog.current!
    if (!d.open) d.showModal()
    d.scrollTop = 0
    const target = portrait.current
    if (!item || !target || !fly) return
    const origin = document.getElementById(item)!.getBoundingClientRect()
    const dest = target.getBoundingClientRect()
    const scale = Math.min(
      origin.width / dest.width,
      origin.height / dest.height,
    )
    const x = origin.x + origin.width / 2 - dest.x - dest.width / 2
    const y = origin.y + origin.height / 2 - dest.y - dest.height / 2
    target.animate(
      [
        {
          transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')',
        },
        { transform: 'none' },
      ],
      {
        duration: fly,
        easing: 'cubic-bezier(.22,.68,.24,1)',
        direction: closing ? 'reverse' : 'normal',
        fill: 'both',
      },
    )
  }, [panel, closing])
  function toggleSound() {
    soundStarted.current = true
    void fireplace(!sound)
    setSound(!sound)
    cue('tap', !sound)
  }
  function enter() {
    soundStarted.current = true
    void fireplace(sound)
    setWelcome(false)
    hintSet(!seen.length && !gallerySeen && !vinylSeen)
    cue('tap', sound)
  }

  const title = waiting
    ? ui.wait
    : item
      ? letters[item].title
      : panel === 'settings'
        ? ui.settings
        : ui.archive
  return (
    <main
      className={[
        level,
        welcome ? 'welcome' : 'playing',
        paused ? 'paused' : '',
        viewing ? 'reading' : '',
        count ? 'count' : '',
        show ? 'show' : '',
      ].join(' ')}
      style={vars({
        '--flight': fly + 'ms',
        '--hover': motion.hover + 'ms',
        '--steam': motion.steam + 's',
        '--pendulum': motion.pendulum + 's',
        '--midnight': motion.midnight + 'ms',
      })}
    >
      <div className="viewport" {...camera.events}>
        <div
          ref={camera.world}
          className="world"
          style={{ width: W, height: H }}
        >
          <Atmosphere
            level={level}
            bright={!locked}
            celebrate={show}
            frozen={viewing || paused}
          />
          <Garland
            disabled={welcome || count}
            opened={photo}
            center={camera.center}
            highlight={help && !gallerySeen}
            onOpen={(index) => {
              hintSet(false)
              seeGallery(true)
              setPhoto(index)
              cue('tap', sound)
            }}
          />
          <a
            id="vinyl"
            onClick={() => {
              seeVinyl(true)
              hintSet(false)
            }}
            className={'object' + (help && !vinylSeen ? ' marked' : '')}
            href={welcome || count ? undefined : recordPlayer.url}
            inert={welcome || count}
            draggable={false}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={recordPlayer.name}
            style={vars({
              width: recordPlayer.width,
              height: recordPlayer.height,
              left: recordPlayer.x - recordPlayer.width / 2,
              top: recordPlayer.bottom - recordPlayer.height,
              zIndex: recordPlayer.z,
              '--period': '5.5s',
              '--delay': '-1s',
            })}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible') && !panel)
                camera.center(
                  recordPlayer.x,
                  recordPlayer.bottom - recordPlayer.height / 2,
                )
            }}
          >
            <span className="sprite vinyl">
              <img src={recordPlayer.image} alt="" draggable={false} />
            </span>
            <span className="tooltip">{recordPlayer.name}</span>
          </a>
          {ids.map((id) => {
            const [cx, b, w, h, z, period] = scene[id]
            return (
              <button
                key={id}
                type="button"
                id={id}
                aria-label={letters[id].name}
                disabled={welcome || count}
                className={
                  'object ' +
                  (help && available(id) ? 'marked ' : '') +
                  (seen.includes(id) ? 'seen ' : '') +
                  (id === 'gift' && !locked && !seen.includes(id)
                    ? 'ready '
                    : '') +
                  (item === id && id !== 'window' ? 'hidden' : '')
                }
                style={vars({
                  width: w,
                  height: h,
                  left: cx - w / 2,
                  top: b - h,
                  zIndex: z,
                  '--period': period + 's',
                  '--delay': -z * 0.87 + 's',
                })}
                onClick={() => select(id)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible') && !panel)
                    camera.center(cx, b - h / 2)
                }}
              >
                <Sprite
                  id={id}
                  level={level}
                  midnight={!locked}
                  opened={!locked}
                />
                <span className="tooltip">{letters[id].name}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="shade" />
      {load !== 'ok' ? (
        <div className="loader">
          <Star />
          {load === 'wait' ? ui.loading : ui.failure}
          {load === 'err' && (
            <button className="action" onClick={() => location.reload()}>
              {ui.retry}
            </button>
          )}
        </div>
      ) : (
        <>
          {welcome && (
            <header>
              <Trim />
              <h1>
                {ui.title[0]}
                <br />
                {ui.title[1]}
              </h1>
              <button className="action enter" onClick={enter}>
                <span>
                  {seen.length || gallerySeen || vinylSeen
                    ? ui.resume
                    : ui.enter}
                </span>
                <ChevronRight />
              </button>
            </header>
          )}
          <nav>
            {!welcome && (
              <button
                className="help-mode"
                aria-pressed={help}
                aria-label={labels.hints}
                title={labels.hints}
                onClick={() => {
                  hintSet(false)
                  setHelp(!help)
                }}
              >
                <CircleHelp />
              </button>
            )}
            <button
              aria-label={sound ? ui.mute : ui.enable}
              aria-pressed={sound}
              onClick={toggleSound}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button aria-label={ui.settings} onClick={() => select('settings')}>
              <Settings />
            </button>
          </nav>
          <footer>
            <button
              aria-label={ui.archive}
              className="archive"
              onClick={() => select('archive')}
            >
              <Mail />
              <span>{ui.archive}</span>
            </button>
            <aside>
              {!welcome && (
                <div className="zooms">
                  <button
                    aria-label={ui.less}
                    onClick={() => camera.zoom(1 / motion.zoom)}
                  >
                    <Minus />
                  </button>
                  <button aria-label={ui.fit} onClick={camera.reset}>
                    <Scan />
                  </button>
                  <button
                    aria-label={ui.zoom}
                    onClick={() => camera.zoom(motion.zoom)}
                  >
                    <Plus />
                  </button>
                </div>
              )}
              {document.fullscreenEnabled && (
                <button
                  aria-label={full ? ui.shrink : ui.expand}
                  onClick={() => {
                    void (
                      full
                        ? document.exitFullscreen()
                        : document.documentElement.requestFullscreen()
                    ).catch(() => {})
                  }}
                >
                  {full ? <Minimize /> : <Maximize />}
                </button>
              )}
            </aside>
          </footer>
          {doneNotice && (
            <div className="hint" role="status">
              {labels.done}
            </div>
          )}
          {hint && (
            <div className="hint">
              {ui.hint}
              <small>{ui.gestures}</small>
            </div>
          )}
          {!viewing && (show || count) && (
            <div role="status" className="banner">
              <Star />
              {count ? ui.ticking : ui.midnight}
              {show && <small>{ui.finale}</small>}
            </div>
          )}
        </>
      )}
      {photo !== null && (
        <Viewer
          index={photo}
          setIndex={setPhoto}
          flight={fly}
          finish={() => setPhoto(null)}
        />
      )}
      {panel && (
        <dialog
          ref={dialog}
          className={(closing ? 'closing ' : '') + (item ? 'message' : 'menu')}
          aria-labelledby="title"
          onCancel={(e) => {
            e.preventDefault()
            close()
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close()
          }}
        >
          <section>
            {item && (
              <div
                className={'portrait view-' + item}
                ref={portrait}
                style={{ aspectRatio: scene[item][2] / scene[item][3] }}
              >
                <Sprite
                  id={item}
                  level={level}
                  focus
                  midnight={!locked}
                  opened={!locked}
                />
              </div>
            )}
            <article>
              <div className="letter-head">
                <button className="close" aria-label={ui.close} onClick={close}>
                  <X />
                </button>
                <Trim />
              </div>
              <h2 id="title">{title}</h2>
              {item ? (
                <>
                  <p>{waiting ? ui.locked : letters[item].body}</p>
                  <button className="action back" onClick={close}>
                    {ui.back}
                  </button>
                </>
              ) : panel === 'archive' ? (
                seen.length ? (
                  <div className="list">
                    {seen.map((id) => (
                      <button key={id} onClick={() => select(id)}>
                        <img
                          alt=""
                          className={id + '-thumbnail'}
                          src={art(id)}
                        />
                        <span>{letters[id].name}</span>
                        <ChevronRight />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p>{ui.empty}</p>
                )
              ) : (
                <>
                  <button
                    className="sound"
                    role="switch"
                    aria-checked={sound}
                    onClick={toggleSound}
                  >
                    {ui.sound}
                    <span>{sound && <Check size={18} />}</span>
                  </button>
                  <div className="choices">
                    {ui.motion}
                    <div>
                      {(['full', 'lite', 'off'] as const).map((l) => (
                        <button
                          key={l}
                          aria-pressed={level === l}
                          onClick={() => setLevel(l)}
                        >
                          {ui[l]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <h3>{ui.help}</h3>
                  <p>
                    {ui.how} {ui.gestures}
                  </p>
                </>
              )}
            </article>
          </section>
        </dialog>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
