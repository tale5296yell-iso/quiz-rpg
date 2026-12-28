import { type CSSProperties, useEffect, useRef, useState } from 'react'
import type { DisplayMode } from '../game/types.ts'
import { journeyCredits, creditsText as text } from '../text/castleCredits.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import { images } from './castleImages.ts'
import { STORY_ART } from './sceneArt.ts'
import { afterVisible } from './visibleTimer.ts'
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
const beat = 6400
type Props = { mode: DisplayMode; paused: boolean; reduced: boolean; onFinish: () => void }

export function CastleCredits({ mode, paused, reduced, onFinish }: Props) {
  const [index, setIndex] = useState(-1)
  // 途中で動きを減らしたら、今回の上映は最後まで場面ごとに表示。
  // CSS のスクロールを再開すると、文字だけ最初に戻ってしまう。
  const [still, setStill] = useState(reduced)
  useEffect(() => {
    if (reduced) setStill(true)
  }, [reduced])
  const left = useRef(intro)
  const finish = useRef(onFinish)
  useEffect(() => {
    finish.current = onFinish
  }, [onFinish])
  useEffect(() => {
    if (paused) return
    let done = false
    return afterVisible(
      left.current,
      () => {
        done = true
        left.current = beat
        if (index === staff.length - 1) finish.current()
        else setIndex(index + 1)
      },
      (ms) => {
        if (!done) left.current = ms
      },
    )
  }, [index, paused])
  useEffect(() => {
    const url = staff[index + 1]?.url
    if (url) new Image().src = url
  }, [index])
  const card = staff[index]
  const final = index === staff.length - 1
  return (
    <section
      className="cq-reel"
      aria-label={text.label}
      style={
        {
          '--beat-time': `${beat}ms`,
          '--total-time': `${staff.length * beat}ms`,
          '--roll-end': `${(0.5 - staff.length) * 100}%`,
        } as CSSProperties
      }
    >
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
            <div className="cq-staff-list" data-still={still || final}>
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
