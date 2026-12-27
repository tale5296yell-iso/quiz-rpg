import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import { MonsterArt } from '../ui/components/MonsterArt.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { useInputGuard } from '../ui/effects/useInputGuard.ts'
import { useReducedMotion } from '../ui/effects/useReducedMotion.ts'
import { prepareBgm, setSceneBgm } from '../ui/sound/player.ts'
import type { StorySceneProps } from '../ui/story/types.ts'
import type { StoryScene } from '../ui/view/storyView.ts'
import { CastleLight } from './CastleLight.tsx'
import {
  castleActor,
  castleLetter,
  castlePages,
  interludeMs,
  type Page,
  questions,
} from './castleScript.ts'
import { storyText } from './glue.ts'
import { LetterPaper } from './LetterPaper.tsx'
import { readLetter } from './logEntries.ts'
import { Scene } from './Scene.tsx'
import { useStoryLog } from './StoryLog.tsx'
import { sceneBgm, sceneSteps } from './sceneSteps.ts'
import { TalkBox } from './TalkBox.tsx'
import './castle.css'

export { castleTalker } from './castleScript.ts'

import { images, sounds } from './castleImages.ts'

const landscapes = new Set([
  'b1',
  'b2',
  'b3',
  'b4',
  'b5',
  'b6',
  'b7',
  'b8',
  'b9',
  'forest',
  'ice',
  'island',
  'drawing',
])

function picture(art: string) {
  return images[art]
}
function isCastle(scene: StoryScene) {
  return 'areaId' in scene && scene.areaId === 'castle'
}
export function hasStory(s: StoryScene) {
  return isCastle(s) ? castlePages(s).length > 0 : sceneSteps(s).length > 0
}
export function StoryPlayer(props: StorySceneProps) {
  return isCastle(props.scene) ? <CastlePlayer {...props} /> : <Scene {...props} />
}
function useFoley(name: string | undefined, enabled: boolean, wait = 0) {
  useEffect(() => {
    if (!name || !enabled) return
    const url = sounds[name]
    if (!url) return
    const clip = new Audio(url)
    clip.loop = name === 'leaves'
    clip.volume =
      name === 'distant' || name === 'farewell'
        ? 0.15
        : name === 'leaves'
          ? 0.48
          : name === 'horn' || name === 'reply'
            ? 0.29
            : name === 'spin' || name === 'cup'
              ? 0.75
              : 0.5
    const play = () => {
      if (document.hidden) clip.pause()
      else if (!clip.ended) void clip.play().catch(() => undefined)
    }
    // 森からの返事を待つ間に画面へ戻っても、声を先に鳴らさない。
    const begin = () => {
      document.addEventListener('visibilitychange', play)
      play()
    }
    const timer = wait ? window.setTimeout(begin, wait) : undefined
    if (!wait) begin()
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', play)
      clip.pause()
    }
  }, [name, enabled, wait])
}
function CastlePlayer({
  scene,
  ctx,
  mode,
  onDone,
  guard,
  seenArt,
  onArt,
  onLetterRead,
  gallery,
  sound,
  startAt,
}: StorySceneProps) {
  const [pages] = useState(() => castlePages(scene))
  const [index, setIndex] = useState(() => {
    if (startAt)
      return Math.max(
        0,
        pages.findIndex((p) => p.id === startAt),
      )
    const found = pages.findLastIndex((p) => seenArt?.(String(p.id)) === true)
    return found < 0 ? 0 : pages.findIndex((p) => p.id === pages[found]?.id)
  })
  const reduced = useReducedMotion()
  const [arriving, setArriving] = useState(!reduced && index === 0 && scene.kind === 'road')
  const [hint, setHint] = useState(false)
  const page = pages[index]
  const id = page?.id ?? 0
  const [forward, setForward] = useState(false)
  const [shown, setShown] = useState(false)
  const delay = !reduced && pages.length > 1 ? page?.delay : undefined
  const holding = !!delay && !shown
  const checkpoint = useRef(0)
  const [quiet, setQuiet] = useState(false)
  const isEnding = scene.kind === 'won' || scene.kind === 'ending'
  const log = useStoryLog(index, mode)
  const input = useInputGuard(
    `${index}:${log.open}:${holding}`,
    log.open,
    !reduced && id === 275
      ? 1420
      : page?.kind === 'pause' && id === 340
        ? 1450
        : page?.kind === 'pause' || id === 158 || id === 160 || (id >= 337 && id <= 343)
          ? 650
          : 270,
  )
  const press = (fn: () => void) => input(guard(fn, { silent: true }), { silent: true })
  const q = page?.question === undefined ? undefined : questions[page.question]
  const last = page?.kind === 'end'
  const voice = page?.who === '-' ? '' : page?.who
  const speaker = !voice ? 'narration' : voice === 'いそ' ? 'iso' : voice
  const clip = page?.sound
  const sfx = (sound ?? true) && !quiet
  useFoley(clip, sfx, id === 276 && !reduced ? 830 : 0)
  useFoley(page?.art !== 'black' && id >= 146 && id <= 204 ? 'leaves' : undefined, sfx)
  useEffect(() => {
    if (!isEnding || !page || checkpoint.current === id || !onArt) return
    if (
      pages[index - 1]?.scene !== page.scene ||
      q ||
      [159, 168, 247, 251, 253, 340, 367, 372].includes(id)
    ) {
      checkpoint.current = id
      onArt(String(id))
    }
  }, [isEnding, page, index, id, onArt, pages, q])
  // 初対面では会話の曲を使い、読み終えたときも飛ばしたときも戦闘の曲に戻す。
  const bgm = scene.kind === 'boss' ? sceneBgm(scene, undefined) : isEnding ? null : undefined
  useEffect(() => {
    if (bgm === undefined) return
    setSceneBgm(bgm)
    if (bgm === 'meet') prepareBgm('boss')
    return () => setSceneBgm(undefined)
  }, [bgm])
  useEffect(() => {
    const next = pages[index + 1]
    if (next && next.art !== page?.art) {
      const url = picture(next.art)
      if (url) new Image().src = url
    }
  }, [index, pages, page])
  const currentLine = () =>
    page?.text ? { speaker: voice || null, text: storyText(page.text, mode) } : null
  function move() {
    // 登場中のタップは最初の文を表示するだけ。読み飛ばさない。
    if (arriving && !reduced) {
      setArriving(false)
      return
    }
    if (holding) {
      setShown(true)
      return
    }
    setForward(true)
    setShown(false)
    log.remember(page?.kind === 'letter' ? readLetter(castleLetter) : currentLine())
    if (page?.kind === 'letter') onLetterRead?.()
    setHint(false)
    if (index + 1 < pages.length) setIndex(index + 1)
    else onDone()
  }
  const duration = page && interludeMs(page, reduced)
  const departing = page?.kind === 'pause' && id === 8
  const advance = useEffectEvent((from: number) => {
    if (index === from && !log.open && !document.hidden) move()
  })
  useEffect(() => {
    if (!duration || log.open) return
    let remaining = duration
    let start = performance.now()
    let timer: number | undefined
    const schedule = () => {
      if (timer !== undefined) {
        window.clearTimeout(timer)
        remaining -= performance.now() - start
        timer = undefined
      }
      if (!document.hidden) {
        start = performance.now()
        timer = window.setTimeout(() => advance(index), remaining)
      }
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [duration, index, log.open])
  if (!page) return null
  const url = picture(page.art)
  const landscape = landscapes.has(page.art)
  const film = !!url && !landscape && page.art !== 'box' && !last
  // 再開時や一覧で戻ったときは、直前の場面を再生しない。
  const previous = pages[index - 1]
  const dissolve =
    film &&
    forward &&
    !reduced &&
    previous &&
    previous.art !== page.art &&
    previous.kind !== 'letter' &&
    !landscapes.has(previous.art) &&
    previous.art !== 'box' &&
    picture(previous.art)
  const box = page.art === 'box'
  const guide = castleActor(id)
  const actor = guide && ctx.content.monsters.find((m) => m.baseId === guide)
  const night = id >= 367 && id <= 371
  const castleEnd = last && gallery
  // 一覧の「戻る」で自動のカットに戻ると同じ台詞との往復になってしまう。
  const back = gallery
    ? pages.findLastIndex((p, i) => i < index && interludeMs(p, reduced) === null)
    : -1
  const stage =
    page.kind === 'letter' ? null : (
      <div
        className="cq-frame"
        data-film={film}
        key={page.art}
        data-night={night}
        data-art={page.art}
        data-landscape={landscape}
      >
        {url && <img className="cq-bleed" src={url} alt="" draggable={false} />}
        {url ? (
          <div className="cq-picture">
            <img src={url} alt="" draggable={false} />
            {box && (page.kind === 'light' || id >= 247) ? (
              <CastleLight moving={page.kind === 'light'} />
            ) : null}
          </div>
        ) : null}
        {dissolve && (
          <div className="cq-previous" data-art={previous.art} aria-hidden="true">
            <img className="cq-bleed" src={dissolve} alt="" />
            <div className="cq-picture">
              <img src={dissolve} alt="" />
            </div>
          </div>
        )}
        {actor && (
          <div className="cq-guide" data-far={id === 9 || id === 34 || id === 304}>
            <MonsterArt
              art={actor.art}
              catalog={ctx.content.art}
              label={toPlainText(actor.name)}
              className="cq-guide-art"
              still={id === 18}
            />
          </div>
        )}
      </div>
    )
  return (
    <section
      className={departing ? 'cq cq-depart' : arriving && !reduced ? 'cq st-arrive' : 'cq'}
      role="dialog"
      aria-label="魔王の城"
      aria-modal="true"
      data-line={id}
      data-hold={holding}
      data-close={id >= 94 && id <= 98}
      style={
        departing
          ? ({ '--journey': `${duration}ms` } as CSSProperties)
          : delay
            ? ({ '--beat': `${delay}ms` } as CSSProperties)
            : undefined
      }
      data-kind={page.kind}
      data-question={q ? 'yes' : 'no'}
    >
      {gallery && (
        <button className="cq-exit" type="button" onClick={onDone}>
          閉じる
        </button>
      )}
      {page.kind === 'letter' ? (
        <LetterPaper
          letter={castleLetter}
          heading="いそへ"
          mode={mode}
          logButton={log.button(currentLine)}
          onClose={press(move)}
        />
      ) : last ? (
        <div className="cq-finish">
          {stage}
          <h2>おしまい</h2>
          <button type="button" className="cq-to-map" onClick={press(move)}>
            {castleEnd ? (
              'お話の一覧へ'
            ) : (
              <Ruby mode={mode} text="{冒険|ぼうけん}の{地図|ちず}へ" />
            )}
          </button>
        </div>
      ) : (
        <>
          {stage}
          {departing && <div className="cq-dawn" aria-hidden="true" />}
          {page.kind === 'address' && <div className="cq-address">いそへ</div>}
          {page.kind === 'pause' && film && (
            <div className="cq-copy cq-reserve" aria-hidden="true">
              <TalkBox who="narration">
                <p className="st-text" />
              </TalkBox>
            </div>
          )}
          {page.text && (
            <div
              className="cq-copy"
              data-beat={delay !== undefined}
              aria-live="polite"
              key={index}
              onAnimationEnd={(e) => {
                if (e.target !== e.currentTarget) return
                if (holding) setShown(true)
                setArriving(false)
              }}
            >
              <TalkBox who={speaker}>
                {voice && (
                  <strong className="st-name">
                    <Ruby text={voice} mode={mode} />
                  </strong>
                )}
                <p className="st-text ruby-lines">
                  <Ruby text={storyText(page.text, mode)} mode={mode} />
                </p>
                {!q && (
                  <i className="st-cue" aria-hidden="true">
                    ▼
                  </i>
                )}
              </TalkBox>
            </div>
          )}
          {q ? (
            <div className="cq-question">
              <div className="cq-options">
                {q.art.map((art, i) => (
                  <button
                    type="button"
                    key={art}
                    onClick={press(() => {
                      if (i === q.answer) move()
                      else setHint(true)
                    })}
                  >
                    <img src={picture(art)} alt="" />
                    <Ruby text={q.labels[i] ?? ''} mode={mode} />
                  </button>
                ))}
              </div>
              <div className="cq-hint" aria-live="polite">
                {hint ? (
                  <Ruby text={q.hint} mode={mode} />
                ) : (
                  <button type="button" onClick={() => setHint(true)}>
                    ヒントをもらう
                  </button>
                )}
              </div>
            </div>
          ) : departing ? null : (
            <button type="button" className="cq-next" aria-label="つぎへ" onClick={press(move)} />
          )}
          {!isEnding && !departing && (
            <button type="button" className="cq-skip" onClick={press(onDone)}>
              とばす
            </button>
          )}
          {gallery && (
            <div className="cq-dev">
              <button
                type="button"
                disabled={back < 0}
                onClick={() => {
                  setForward(false)
                  setShown(false)
                  setHint(false)
                  setIndex(back)
                }}
              >
                戻る
              </button>
              <button type="button" onClick={() => setQuiet(!quiet)}>
                {quiet ? '音なし' : '音あり'}
              </button>
            </div>
          )}
        </>
      )}
      {!departing && page.kind !== 'letter' && log.button(holding ? () => null : currentLine)}
      {log.dialog}
    </section>
  )
}

export type { Page }
