import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import { bedside, farewell } from '../text/castleStory.ts'
import { MonsterArt } from '../ui/components/MonsterArt.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { useInputGuard } from '../ui/effects/useInputGuard.ts'
import { useReducedMotion } from '../ui/effects/useReducedMotion.ts'
import { prepareBgm, setSceneBgm } from '../ui/sound/player.ts'
import type { StorySceneProps } from '../ui/story/types.ts'
import type { StoryScene } from '../ui/view/storyView.ts'
import { CastleChallenge, duelTiming, prepareChallenge } from './CastleChallenge.tsx'
import { CastleCredits } from './CastleCredits.tsx'
import { CastleLight } from './CastleLight.tsx'
import {
  castleActor,
  castleGuardMs,
  castleLetter,
  castlePages,
  departureMs,
  finaleMusic,
  gardenBirds,
  HAND_FADE_MS,
  interludeMs,
  type Page,
  questions,
} from './castleScript.ts'
import { victoryStage, waitForHand } from './castleVictory.ts'
import { castleText } from './glue.ts'
import { LetterPaper, LetterSheet } from './LetterPaper.tsx'
import { readLetter } from './logEntries.ts'
import { Scene } from './Scene.tsx'
import { useStoryLog } from './StoryLog.tsx'
import { sceneBgm, sceneSteps } from './sceneSteps.ts'
import { TalkBox } from './TalkBox.tsx'
import './castle.css'

export { castleTalker } from './castleScript.ts'

import { images, sounds } from './castleImages.ts'
import { afterVisible } from './visibleTimer.ts'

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
function usesCastlePlayer(scene: StoryScene) {
  return 'areaId' in scene && scene.areaId === 'castle' && (scene.kind !== 'boss' || scene.first)
}
export function hasStory(s: StoryScene) {
  return usesCastlePlayer(s) ? castlePages(s).length > 0 : sceneSteps(s).length > 0
}
export function StoryPlayer(props: StorySceneProps) {
  return usesCastlePlayer(props.scene) ? <CastlePlayer {...props} /> : <Scene {...props} />
}
const foleyLevels: Readonly<Record<string, number>> = {
  distant: 0.14,
  farewell: 0.15,
  songbirds: 0.09,
  cup: 0.23,
  steps: 0.2,
  climb: 0.2,
}
function useFoley(name: string | undefined, enabled: boolean, wait = 0, cut?: number) {
  useEffect(() => {
    if (!name || !enabled) return
    const url = sounds[name]
    if (!url) return
    const clip = new Audio(url)
    clip.loop = name === 'songbirds'
    clip.volume = foleyLevels[name] ?? 0.28
    const soften = () => {
      if (!clip.loop && Number.isFinite(clip.duration)) {
        const end = Math.min(clip.duration, cut ? cut / 1000 : Infinity)
        clip.volume =
          (foleyLevels[name] ?? 0.28) * Math.min(1, Math.max(0, (end - clip.currentTime) / 0.45))
      }
    }
    clip.addEventListener('timeupdate', soften)
    const play = () => {
      if (document.hidden) clip.pause()
      else if (!clip.ended) void clip.play().catch(() => undefined)
    }
    // 森からの返事を待つ間に画面へ戻っても、声を先に鳴らさない。
    const begin = () => {
      document.addEventListener('visibilitychange', play)
      play()
    }
    const cancel = wait ? afterVisible(wait, begin) : undefined
    if (!wait) begin()
    return () => {
      cancel?.()
      clip.removeEventListener('timeupdate', soften)
      document.removeEventListener('visibilitychange', play)
      clip.pause()
    }
  }, [name, enabled, wait, cut])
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
  onVictoryShown,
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
  const [exit, setExit] = useState<'duel' | 'home' | 'letter' | 'journey' | null>(null)
  const exiting = exit !== null
  const duel = exit === 'duel' && scene.kind === 'boss' ? duelTiming(scene.first, reduced) : null
  const departure = departureMs(page, pages[index + 1], reduced)
  const exitMs =
    exit === 'journey'
      ? departure
      : (duel?.duration ?? (reduced ? 180 : exit === 'letter' ? 330 : 900))
  const log = useStoryLog(index, mode)
  const [handReady, setHandReady] = useState<boolean | null>(null)
  const victory = victoryStage(page, !!onVictoryShown, handReady)
  const overBattle = victory === 'battle'
  const waiting = victory === 'waiting'
  const entering = victory === 'hand'
  const portrait = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (!waiting) return
    if (!portrait.current) {
      setHandReady(false)
      return
    }
    return waitForHand(portrait.current, setHandReady)
  }, [waiting])
  useEffect(() => {
    if (!victory) onVictoryShown?.()
  }, [victory, onVictoryShown])
  const input = useInputGuard(
    `${index}:${log.open}:${holding}:${waiting}`,
    log.open || exiting || waiting,
    castleGuardMs(page, reduced, entering),
  )
  const press = (fn: () => void) => input(guard(fn, { silent: true }), { silent: true })
  const q = page?.question === undefined ? undefined : questions[page.question]
  const last = page?.kind === 'end'
  const [rolled, setRolled] = useState(false)
  const rolling = last && !rolled
  const voice = page?.who === '-' ? '' : page?.who
  const speaker = !voice ? 'narration' : voice === 'いそ' ? 'iso' : voice
  const clip = page?.sound
  const sfx = (sound ?? true) && !quiet
  const duration = waiting || !page ? null : interludeMs(page, reduced)
  useFoley(gardenBirds(page), sfx)
  useFoley(
    clip,
    sfx,
    id === 276 && !reduced ? 830 : 0,
    clip === 'steps' || clip === 'climb' || clip === 'horn' ? (duration ?? undefined) : undefined,
  )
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
  const [challenged, setChallenged] = useState(false)
  useEffect(() => {
    if (duel && !challenged) return afterVisible(duel.cue, () => setChallenged(true))
  }, [duel, challenged])
  const bgm = quiet
    ? null
    : duel && scene.kind === 'boss' && scene.first
      ? challenged
        ? 'boss'
        : null
      : isEnding
        ? rolling
          ? 'reel'
          : id === 342 && !page?.text.startsWith('……')
            ? null
            : finaleMusic(id)
        : sceneBgm(scene, undefined)
  useEffect(() => {
    if (id === 106 || id === 183 || id === 307) prepareBgm('bond')
    if (id === 254) prepareBgm('observatory')
    if (id === 276) prepareBgm('snow')
    if (id === 340 || id === 372) prepareBgm('home')
  }, [id])
  useEffect(() => {
    if (bgm === undefined) return
    if (bgm === 'reel') setSceneBgm('home', 'soft')
    else if (bgm === 'garden') setSceneBgm('bond', 'garden')
    else if (bgm === 'starlight') setSceneBgm('observatory', 'soft')
    else if (bgm === 'journey') setSceneBgm('snow', 'soft')
    else setSceneBgm(bgm)
    if (bgm === 'meet') prepareBgm('boss')
    return () => setSceneBgm(undefined)
  }, [bgm])
  useEffect(() => {
    const next = pages[index + 1]
    if (page?.id === 105 && !next) prepareChallenge(picture('b9'))
    if (next && next.art !== page?.art) {
      const url = picture(next.art)
      if (url) new Image().src = url
    }
  }, [index, pages, page])
  const currentLine = () =>
    page?.text ? { speaker: voice || null, text: castleText(page.text, mode) } : null
  const finish = useEffectEvent(() => {
    if (exit === 'letter' || exit === 'journey') {
      if (exit === 'letter') onLetterRead?.()
      setShown(false)
      setExit(null)
      setIndex(index + 1)
    } else onDone()
  })
  const sceneRoot = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!exiting && !entering && !duration && !rolling) return
    // 画面を離れても、戦闘画面だけ先に現れないよう暗転と操作の待ち時間をそろえる。
    const root = sceneRoot.current
    const sync = () => root?.toggleAttribute('data-paused', document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    const cancel = exiting ? afterVisible(exitMs, finish) : undefined
    return () => {
      cancel?.()
      document.removeEventListener('visibilitychange', sync)
      root?.removeAttribute('data-paused')
    }
  }, [exiting, entering, exitMs, duration, rolling])
  function move(automatic = false) {
    if (exiting) return
    // 別タブで経過した時間は入力制限に含めず、実際の重なりが終わるまで待つ。
    if (
      !automatic &&
      entering &&
      !reduced &&
      sceneRoot.current?.getAnimations().some((a) => a.playState !== 'finished')
    )
      return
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
    log.remember(page?.kind === 'letter' ? readLetter(castleLetter) : currentLine())
    if (page?.kind === 'letter') {
      setExit('letter')
      return
    }
    if (departure) {
      setExit('journey')
      return
    }
    setHint(false)
    if (index + 1 < pages.length) {
      setShown(false)
      setIndex(index + 1)
    } else if (scene.kind === 'boss') setExit('duel')
    else if (last) setExit('home')
    else onDone()
  }
  const departing = page?.kind === 'pause' && id === 8
  const openingBox = page?.kind === 'pause' && id === 249
  const advance = useEffectEvent((from: number) => {
    if (index === from && !log.open && !document.hidden) move(true)
  })
  // ログを閉じたら、小箱の光と同じところから自動送りも再開する。
  const pause = useRef<{ index: number; duration: number; left: number } | null>(null)
  useEffect(() => {
    if (!duration || log.open) {
      if (!duration) pause.current = null
      return
    }
    const saved = pause.current
    const ms = saved?.index === index && saved.duration === duration ? saved.left : duration
    return afterVisible(
      ms,
      () => advance(index),
      (left) => {
        pause.current = { index, duration, left }
      },
    )
  }, [duration, index, log.open])
  if (!page) return null
  const url = picture(page.art)
  const landscape = landscapes.has(page.art)
  const film = (!!url || id === 263) && !landscape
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
    !(handReady === false && previous.art === 'k4') &&
    picture(previous.art)
  const address = id === 251
  const guide = overBattle ? null : castleActor(id)
  const actor = guide && ctx.content.monsters.find((m) => m.baseId === guide)
  // ラッパの間も台詞の高さを残し、橋と足元を同じ位置に保つ。
  const keepGuide = page.kind === 'pause' && !!actor
  const night = id >= 367 && id <= 371
  const castleEnd = last && gallery
  // 一覧の「戻る」で自動のカットに戻ると同じ台詞との往復になってしまう。
  const back = gallery
    ? pages.findLastIndex((p, i) => i < index && interludeMs(p, reduced) === null)
    : -1
  const stage =
    overBattle || page.kind === 'letter' ? null : (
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
            <img ref={portrait} src={url} alt="" draggable={false} />
            {page.art === 'box' && <CastleLight />}
          </div>
        ) : null}
        {dissolve && (
          <div className="cq-previous" data-art={previous.art} aria-hidden="true">
            <img className="cq-bleed" src={dissolve} alt="" />
            <div className="cq-picture">
              <img src={dissolve} alt="" />
              {previous.art === 'box' && <CastleLight />}
            </div>
          </div>
        )}
        {id >= 252 && id <= 256 && (
          <div className="cq-signed" key={id < 254 ? 'hand' : 'map'} aria-hidden="true">
            <LetterSheet
              letter={castleLetter}
              mode={mode}
              excerpt={
                id < 254 ? { from: bedside[0], count: bedside.length } : { from: farewell[0] }
              }
            />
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
      ref={sceneRoot}
      className={
        overBattle
          ? 'st st-over'
          : departing
            ? 'cq cq-depart'
            : arriving && !reduced
              ? 'cq st-arrive'
              : 'cq'
      }
      data-maou-talk={overBattle || undefined}
      role="dialog"
      aria-label="魔王の城"
      aria-modal="true"
      data-line={id}
      data-return={id >= 279 && id <= 319}
      data-exit={exit}
      data-short={duel?.short}
      data-intro={id === 106 && index === 0 && !forward}
      data-victory={victory}
      data-reading={log.open}
      data-dark={id >= 369 && id <= 371}
      inert={exiting || waiting}
      data-hold={holding}
      data-close={id >= 94 && id <= 98}
      style={
        entering
          ? ({ '--hand-ms': `${HAND_FADE_MS}ms` } as CSSProperties)
          : exiting
            ? ({ '--exit-ms': `${exitMs}ms` } as CSSProperties)
            : departing
              ? ({ '--journey': `${duration}ms` } as CSSProperties)
              : delay
                ? ({ '--beat': `${delay}ms` } as CSSProperties)
                : undefined
      }
      data-guide-pause={keepGuide || undefined}
      data-kind={page.kind}
      data-question={q ? 'yes' : 'no'}
    >
      {gallery && (
        <button className="cq-exit" type="button" onClick={onDone}>
          閉じる
        </button>
      )}
      {stage}
      {duel && <CastleChallenge mode={mode} title={page.who} room={picture('b9')} />}
      {page.kind === 'letter' ? (
        <LetterPaper
          closing={exit === 'letter'}
          letter={castleLetter}
          heading="いそへ"
          hideHeading
          mode={mode}
          logButton={log.button(currentLine)}
          onClose={press(move)}
        />
      ) : last ? (
        <div className="cq-finish">
          <div className="cq-copy cq-reserve" aria-hidden="true">
            <TalkBox who="narration">
              <p className="st-text" />
            </TalkBox>
          </div>
          {!rolling && (
            <div className="cq-credits">
              <h2>おしまい</h2>
              <button type="button" className="cq-to-map" onClick={press(move)}>
                {castleEnd ? (
                  'お話の一覧へ'
                ) : (
                  <Ruby mode={mode} text="{冒険|ぼうけん}の{地図|ちず}へ" />
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {departing && <div className="cq-dawn" aria-hidden="true" />}
          {address && (
            <div className="cq-address">
              いそへ
              {page.kind === 'address' && (
                <i className="st-cue st-cue-foot" aria-hidden="true">
                  ▼
                </i>
              )}
            </div>
          )}
          {(page.kind === 'pause' || page.kind === 'light') && (film || keepGuide) && (
            <div className="cq-copy cq-reserve" aria-hidden="true">
              <TalkBox who="narration">
                <p className="st-text" />
              </TalkBox>
            </div>
          )}
          {page.text && (
            <div
              className={overBattle ? 'st-box' : 'cq-copy'}
              data-beat={delay !== undefined}
              aria-live="polite"
              key={index}
              onAnimationEnd={(e) => {
                if (exiting || e.target !== e.currentTarget) return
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
                  <Ruby text={castleText(page.text, mode)} mode={mode} />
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
          ) : departing || openingBox || exiting ? null : (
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
      {rolling && (
        <CastleCredits
          reduced={reduced}
          mode={mode}
          paused={log.open}
          onFinish={() => setRolled(true)}
        />
      )}
      {!departing && page.kind !== 'letter' && log.button(holding ? () => null : currentLine)}
      {log.dialog}
    </section>
  )
}

export type { Page }
