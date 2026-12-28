import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { DisplayMode } from '../game/types.ts'
import { journeyCredits, creditsText as text } from '../text/castleCredits.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import { images } from './castleImages.ts'
import { beat, creditFrame, lastBeat } from './creditFrame.ts'
import { STORY_ART } from './sceneArt.ts'
import './castleCredits.css'

const staff = [
  { url: STORY_ART.leave.url, lines: [text.staff, text.title] },
  ...journeyCredits.map(([art, ...roles]) => ({
    url: art === 'castle' ? images.k0 : STORY_ART[art].url,
    focus: art === 'campfire' ? 'center 95%' : art === 'observatoryRoof' ? 'center 20%' : undefined,
    roles,
  })),
  { url: images.k10, lines: text.support },
  { url: images.k12, lines: text.fonts },
  { url: images.seal, lines: text.letter },
  { url: images.home, lines: ['', ...text.thanks] },
]

const intro = 2400
type Props = { mode: DisplayMode; paused: boolean; reduced: boolean; onFinish: () => void }

export function CastleCredits({ mode, paused, reduced, onFinish }: Props) {
  const [index, setIndex] = useState(-1)
  // 途中で動きを減らしたら、今回の上映は最後まで場面ごとに表示。
  const [still, setStill] = useState(reduced)
  useEffect(() => {
    if (reduced) setStill(true)
  }, [reduced])
  const reel = useRef<HTMLElement>(null)
  const elapsed = useRef(0)
  const final = index === staff.length - 1
  const finish = useRef(onFinish)
  useEffect(() => {
    finish.current = onFinish
  }, [onFinish])
  useLayoutEffect(() => {
    if (paused) return
    const roll = reel.current?.querySelector<HTMLElement>('.cq-roll')
    const list = roll?.querySelector<HTMLElement>('.cq-staff-list')
    const image = roll?.querySelector('figure')
    const duration = index < 0 ? intro : final && !still ? lastBeat : beat
    let last: number | undefined
    let frame: number
    let done = false
    // 画面に出ていた時間だけを数え、文字・絵・最後のフェードを同じ位置から描く。
    const paint = () => {
      if (!roll || !list || !image) return
      const pos = creditFrame(index, elapsed.current, final, still)
      list.style.transform = pos.offset === 0 ? 'none' : `translateY(${pos.offset}%)`
      image.style.opacity = String(pos.image)
      roll.style.opacity = String(pos.roll)
    }
    const tick = (now: number) => {
      if (document.hidden) return
      if (last !== undefined) elapsed.current += Math.max(0, now - last)
      last = now
      if (elapsed.current >= duration) {
        done = true
        elapsed.current = 0
        if (final) finish.current()
        else setIndex(index + 1)
        return
      }
      paint()
      frame = requestAnimationFrame(tick)
    }
    const resume = () => {
      cancelAnimationFrame(frame)
      last = undefined
      if (!document.hidden && !done) frame = requestAnimationFrame(tick)
    }
    paint()
    resume()
    document.addEventListener('visibilitychange', resume)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [index, final, paused, still])
  useEffect(() => {
    const url = staff[index + 1]?.url
    if (url) new Image().src = url
  }, [index])
  const card = staff[index]
  return (
    <section ref={reel} className="cq-reel" aria-label={text.label}>
      {card && (
        <div className="cq-roll" data-final={final}>
          <figure key={index}>
            {card.url && (
              <img
                src={card.url}
                style={{ objectPosition: 'focus' in card ? card.focus : undefined }}
                alt=""
                onError={(e) => {
                  e.currentTarget.hidden = true
                }}
              />
            )}
          </figure>
          <div className="cq-staff-window">
            <div className="cq-staff-list">
              {staff.map((group, i) => (
                <div
                  className="cq-staff-group"
                  key={group.url}
                  hidden={still || final ? i !== index : i === staff.length - 1}
                >
                  {'roles' in group
                    ? group.roles.map((role) => (
                        <div key={role} className="cq-staff-row">
                          <span>
                            <Ruby mode={mode} text={role} />
                          </span>
                          <span>{text.name}</span>
                        </div>
                      ))
                    : group.lines.map((line, j) =>
                        j === 0 ? (
                          line && (
                            <small key={line}>
                              <Ruby mode={mode} text={line} />
                            </small>
                          )
                        ) : (
                          <div key={line}>
                            <Ruby mode={mode} text={line} />
                          </div>
                        ),
                      )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {card && (
        <button type="button" onClick={onFinish}>
          {text.skip}
        </button>
      )}
    </section>
  )
}
