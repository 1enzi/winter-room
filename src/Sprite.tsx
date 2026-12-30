import { type CSSProperties } from 'react'
import type { Item } from './content'
import { art, treeLights, motion } from './scene'
import { Atmosphere, type Level } from './Atmosphere'
export const vars = (v: Record<string, string | number>) => v as CSSProperties
export function Sprite({
  id,
  focus = false,
  midnight = false,
  level,
  opened = false,
}: {
  id: Item
  focus?: boolean
  midnight?: boolean
  level: Level
  opened?: boolean
}) {
  if (id === 'window')
    return focus ? (
      <span className="panorama">
        <span>
          <img src={art(id)} alt="" />
          <Atmosphere
            level={level}
            bright={false}
            celebrate={false}
            windowOnly
          />
        </span>
      </span>
    ) : (
      <span className="glass" />
    )
  const count =
    id === 'globe'
      ? focus
        ? 40
        : 12
      : id === 'gift' && opened && focus
        ? 22
        : 0
  return (
    <span
      className={
        'sprite ' + id + (focus ? ' focus' : '') + (opened ? ' opened' : '')
      }
    >
      <img src={art(id)} alt="" draggable={false} />
      {id === 'mugs' &&
        Array.from({ length: 6 }, (_, i) => (
          <i
            className="steam"
            key={i}
            style={vars({
              left: (i < 3 ? 23 : 62) + (i % 3) * 5 + '%',
              animationDelay: -i * 0.638 + 's',
            })}
          />
        ))}
      {id === 'tree' &&
        treeLights.map(([x, y], i) => (
          <i
            key={i}
            style={vars({
              left: x + '%',
              top: y + '%',
              animationDelay: (focus ? i * 0.065 + 0.34 : -i * 0.7) + 's',
              animationDuration: motion.breath + (i % 4) * 0.36 + 's',
            })}
          />
        ))}
      {id === 'clock' && (
        <>
          <span className="pendulum">
            <i />
          </span>
          <span className={'face' + (midnight ? ' midnight' : '')}>
            <i />
            <i />
            <i />
          </span>
        </>
      )}
      {count > 0 && (
        <span className="particles">
          {Array.from({ length: count }, (_, i) => (
            <i
              key={i}
              style={vars({
                left: ((i * 37) % 97) + '%',
                animationDelay:
                  (id === 'gift' ? 0.5 + i * 0.035 : -i * 0.377) + 's',
                '--drift': ((i % 5) - 2) * 4 + 'cqw',
                animationDuration:
                  (id === 'gift' ? 1.3 : (focus ? 1.6 : 3.2) + (i % 3) * 0.38) +
                  's',
              })}
            />
          ))}
        </span>
      )}
      {id === 'gift' && opened && focus && <span className="lid" />}
    </span>
  )
}
