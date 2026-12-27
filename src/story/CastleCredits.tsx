import { useEffect, useRef, useState } from 'react'
import type { DisplayMode } from '../game/types.ts'
import { farewell } from '../text/castleStory.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import { images } from './castleImages.ts'
import { STORY_ART } from './sceneArt.ts'
import { afterVisible } from './visibleTimer.ts'
import './castleCredits.css'

// 場所の説明ではなく、いそが帰ってから母さんに話せる思い出を、出会った順に。
const memories = [
  [STORY_ART.campfire.url, 'はじめてのたき{火|び}', 'キノコン　クマゴン'],
  [STORY_ART.sunrise.url, '{金色|きんいろ}のしぶき', 'エイゴン'],
  [STORY_ART.isoDrawing.url, 'ずっと{大事|だいじ}にしてくれた{絵|え}', 'トロピケラ'],
  [
    STORY_ART.festivalLantern.url,
    '{灯籠|とうろう}の{中|なか}のふたり',
    'お{父|とう}さん　お{母|かあ}さん',
  ],
  [STORY_ART.observatoryRoof.url, '{僕|ぼく}の{名前|なまえ}がついた{星|ほし}', 'テンモン'],
  [STORY_ART.toylandTop.url, 'ふたりで、おっとっと', 'ニコペリ'],
  [images.k11, '{隣|となり}に{座|すわ}ってくれた{友達|ともだち}', '{魔王|まおう}'],
  [STORY_ART.reviewHatTable.url, '{企画|きかく}・{構成|こうせい}', 'いそ（パパ）'],
  [images.blank, 'お{父|とう}さんから、いそへ', farewell[1].replace('、', '、\n')],
] as const
const beat = 5500
type Props = { mode: DisplayMode; paused: boolean; onFinish: () => void }

export function CastleCredits({ mode, paused, onFinish }: Props) {
  const [index, setIndex] = useState(-1)
  const left = useRef(2500)
  const card = memories[index]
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
        if (index === memories.length - 1) finish.current()
        else setIndex(index + 1)
      },
      (ms) => {
        if (!done) left.current = ms
      },
    )
  }, [index, paused])
  useEffect(() => {
    const url = memories[index + 1]?.[0]
    if (url) new Image().src = url
  }, [index])
  return (
    <section className="cq-reel" aria-label="旅の思い出">
      {card && (
        <div className="cq-roll" data-final={index === memories.length - 1}>
          <figure
            key={index}
            data-wide={card[0] === images.k11 || card[0] === images.blank}
            style={{ animationDuration: beat + 'ms' }}
          >
            {card[0] && (
              <img
                src={card[0]}
                alt=""
                onError={(e) => {
                  e.currentTarget.hidden = true
                }}
              />
            )}
            <figcaption>
              <small>
                <Ruby mode={mode} text={card[1]} />
              </small>
              <span>
                <Ruby mode={mode} text={card[2]} />
              </span>
            </figcaption>
          </figure>
        </div>
      )}
      {card && (
        <button type="button" onClick={onFinish}>
          とばす
        </button>
      )}
    </section>
  )
}
