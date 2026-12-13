// 会話の場面（M22 の D2）。プロローグ・エリアの入り口・道中は、道の絵を背景にした全面の場面。
// 知恵比べとぬしの前は、戦闘の画面の上に会話の窓だけを重ねる（相手はもう立っている）。
// 画面のどこを押しても次へ。文字送りの途中で押すと全部出す。何を出すかは sceneSteps（純粋関数）。

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import { ART_URLS } from '../data/load.ts'
import type { Monster } from '../data/schema.ts'
import type { GameContext } from '../game/context.ts'
import { stageAt } from '../game/stages.ts'
import type { DisplayMode } from '../game/types.ts'
import { say } from '../text/entry.ts'
import { TITLE } from '../text/screens.ts'
import {
  ART_TEXT,
  STORY_LABEL,
  type StoryArt,
  type StoryLetter,
  type StoryLine,
} from '../text/story.ts'
import { MonsterArt } from '../ui/components/MonsterArt.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { TypeText } from '../ui/components/TypeText.tsx'
import { INPUT_GUARD_MS } from '../ui/effects/playback.ts'
import { useInputGuard } from '../ui/effects/useInputGuard.ts'
import { useReducedMotion } from '../ui/effects/useReducedMotion.ts'
import { setSceneBgm } from '../ui/sound/player.ts'
import type { StorySceneProps } from '../ui/story/types.ts'
import { backdropUrl, battleBackdrop } from '../ui/view/artView.ts'
import type { StoryScene } from '../ui/view/storyView.ts'
import { typeDurationMs } from '../ui/view/typewriter.ts'
import { storyText } from './glue.ts'
import { LetterPaper, LetterSheet } from './LetterPaper.tsx'
import { ROAD_WALK_MS, RoadWalk } from './RoadWalk.tsx'
import { faceOf, STORY_ART } from './sceneArt.ts'
import {
  artKey,
  artOf,
  COMPANION,
  canSkip,
  dawnLevel,
  lightOf,
  onStage,
  resumeIndex,
  roadTalker,
  sceneBgm,
  sceneSteps,
  skipTo,
  veilBefore,
  walksOn,
} from './sceneSteps.ts'
import { playCue, setAmbience } from './sound.ts'
import { viewTransform } from './storyViews.ts'
import { TalkBox } from './TalkBox.tsx'

/** 白い霧が、画面をおおうまで（story.css の st-mist） */
const MIST_IN_MS = 1100
/**
 * 道中の会話の終わり（いその指摘 2026-12-14「ぶつ切り感」）：窓が閉じる → 話していた子が、はねて
 * 道のわきへ下がる → ひと呼吸 → 歩きだす。だれも立っていなければ、窓が閉じるだけ（story.css の st-part）
 */
const PART_MS = { withMonster: 1100, windowOnly: 520, reduced: 200, gone: 300 } as const
/** 章の終わりは、白い光や暗がりから、ゆっくり地図が見えてくる（story.css の st-part[data-scene="ending"]） */
const ENDING_OUT_MS = 900

export function Scene({ scene, ctx, mode, guard, seenArt, onArt, onDone }: StorySceneProps) {
  const reduced = useReducedMotion()
  const steps = sceneSteps(scene)
  const [index, setIndex] = useState(() =>
    seenArt === undefined ? 0 : resumeIndex(steps, seenArt),
  )
  const [shownAt, setShownAt] = useState(() => performance.now())
  const [revealed, setRevealed] = useState(false)
  // 終わり方の間（ミリ秒）。プロローグは白い霧に包まれてから閉じ（その霧が晴れて、地図になる。
  // MapArrival）、道中は話していた子と別れてから歩きだす
  const [leaveMs, setLeaveMs] = useState<number | null>(null)
  const leaving = leaveMs !== null
  // 相手のいない道中は、会話の前に少し歩く（押せばすぐ会話に。道の動きは、そのまま止まるまで続く）。
  // モンスターが話す道中は、その子に勝った後なので、その場ですぐ話す
  const rival = scene.kind === 'road' ? roadTalker(scene.areaId, scene.stageIndex) : null
  const beaten = rival !== null
  const [walking, setWalking] = useState(scene.kind === 'road' && !beaten)
  const arrive = useCallback(() => {
    setWalking(false)
    setShownAt(performance.now())
  }, [])
  useEffect(() => {
    if (!walking) return
    const timer = window.setTimeout(arrive, ROAD_WALK_MS)
    return () => window.clearTimeout(timer)
  }, [walking, arrive])
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (leaveMs === null) return
    const timer = window.setTimeout(() => done.current(), leaveMs)
    return () => window.clearTimeout(timer)
  }, [leaveMs])
  const step = steps[index]
  const stage = onStage(steps, index, rival)
  // 見ている絵を知らせる（続きから読めるように、App が印を付ける）
  const shownArt = artKey(steps, index)
  const artSeen = useRef(onArt)
  artSeen.current = onArt
  useEffect(() => {
    if (shownArt !== null) artSeen.current?.(shownArt)
  }, [shownArt])
  // 場面の曲。静かな窓では止め、決めていなければ画面の曲のまま。戻すのは場面が終わったときだけ
  // （曲が替わるたびに戻すと、間に画面の曲が一瞬 入ってしまう）
  const bgm = sceneBgm(scene, step)
  useEffect(() => setSceneBgm(bgm), [bgm])
  useEffect(() => () => setSceneBgm(undefined), [])
  // 背景の音。場面の間は鳴らし続け、終わったら消す（押すたびに呼ぶのは、まだ鳴らせなかったときに鳴らし直すため）
  const sound = step?.sound ?? null
  // biome-ignore lint/correctness/useExhaustiveDependencies: 窓が替わるたびに確かめる
  useEffect(() => setAmbience(sound), [sound, index])
  useEffect(() => () => setAmbience(null), [])
  // 1回だけの音。会話の窓では文が出終わってから、絵だけの間と暗い画面では出たときに
  const cue = step?.cue
  const cueAt =
    step?.kind === 'talk' && !revealed
      ? typeDurationMs(storyText(step.line.text, mode), reduced)
      : 0
  const cued = useRef(-1)
  useEffect(() => {
    if (cue === undefined || cued.current === index) return
    const timer = window.setTimeout(() => {
      cued.current = index
      playCue(cue)
    }, cueAt)
    return () => window.clearTimeout(timer)
  }, [cue, index, cueAt])
  // 絵だけを見せる間は、時間で次へ進む
  const forward = useRef(() => {})
  const stillMs = step?.kind === 'still' ? step.ms : null
  // biome-ignore lint/correctness/useExhaustiveDependencies: 窓が替わるたびに数え直す
  useEffect(() => {
    if (stillMs === null) return
    const timer = window.setTimeout(() => forward.current(), stillMs)
    return () => window.clearTimeout(timer)
  }, [stillMs, index])
  // 会話から手紙に替わった直後の連打で、手紙を閉じてしまわないように
  const stepGuard = useInputGuard(`${step?.kind}:${walking}`, false, INPUT_GUARD_MS)
  if (step === undefined) return null

  // 別れ終わる時。入り口の会話は、そのあとステージ一覧へふわっと移る
  const goneAt = partMs(stage !== null, reduced)
  const go = (to: number | null) => {
    // 終わり方の間は、プロローグの霧なら待ち、道中なら押せばすぐ歩きだす
    if (leaving) {
      if (scene.kind !== 'prologue') onDone()
      return
    }
    if (to === null || to >= steps.length) {
      if (scene.kind === 'prologue') setLeaveMs(MIST_IN_MS)
      // 飛ばした人（to が null）は待たせない
      else if (to !== null && walksOn(scene))
        setLeaveMs(goneAt + (scene.kind === 'entry' && !reduced ? PART_MS.gone : 0))
      else if (to !== null && scene.kind === 'ending' && !reduced) setLeaveMs(ENDING_OUT_MS)
      else onDone()
      return
    }
    setIndex(to)
    setShownAt(performance.now())
    setRevealed(false)
  }
  forward.current = () => {
    if (!leaving) go(index + 1)
  }
  if (step.kind === 'letter')
    return (
      <LetterPaper
        letter={step.letter}
        mode={mode}
        heading={STORY_LABEL.letterGot}
        onClose={stepGuard(
          guard(() => go(index + 1)),
          { silent: true },
        )}
      />
    )

  if (step.kind === 'card')
    return (
      <div className="st st-full st-card" role="dialog" aria-modal="true" data-scene={scene.kind}>
        {veilBefore(steps, index) === 'white' ? <i className="st-from-white" /> : null}
        <p key={index} className="st-card-text ruby-lines" aria-live="polite">
          {/* 文ごとに行を分ける（「今日は、」が前の文の行に残らないように） */}
          {storyText(step.line.text, mode)
            .split('\n')
            .map((sentence) => (
              <span key={sentence} className="block">
                <Ruby text={sentence} mode={mode} />
              </span>
            ))}
        </p>
        <i className="st-next" aria-hidden="true">
          ▼
        </i>
        <button
          type="button"
          className="st-tap"
          onClick={stepGuard(
            guard(() => go(index + 1), { silent: true }),
            { silent: true },
          )}
          aria-label={toPlainText(STORY_LABEL.next)}
        />
        <button type="button" className="st-skip" onClick={guard(() => go(skipTo(steps, index)))}>
          <Ruby text={STORY_LABEL.skip} mode={mode} />
          <span aria-hidden="true">▶▶</span>
        </button>
        {leaving ? <div className="st-mist" /> : null}
      </div>
    )

  const line = step.kind === 'talk' ? step.line : null
  const { art } = step
  const picture = art === null ? null : STORY_ART[art]
  const text = line === null ? '' : storyText(line.text, mode)
  const typeMs = revealed ? 0 : typeDurationMs(text, reduced)
  const onTap = stepGuard(
    guard(
      () => {
        if (walking) {
          arrive()
          return
        }
        const typed = performance.now() - shownAt >= typeMs
        if (line === null || revealed || typed) go(index + 1)
        else setRevealed(true)
      },
      { silent: true },
    ),
    { silent: true },
  )
  const face = faceOf(step)
  const speaker = line === null ? undefined : monsterOf(line.who, ctx)
  const standing = stage === null ? undefined : monsterOf(stage, ctx)
  const parting = leaving && scene.kind !== 'prologue'
  const over = scene.kind === 'tutorial' || scene.kind === 'boss'
  // 仲間になったばかりの子は、戦闘の画面ではもう仲間の帯へ移っている。会話の間は、相手のいた所に立たせておく
  const joined = scene.kind === 'tutorial' && scene.part === 'after'
  const bg = over ? null : backgroundOf(scene, art, ctx)
  // 暗い画面・夜明け前の次の絵は、ゆっくり明るくする（その絵が出ている間は付けたまま。外すと動きがやり直しになる）
  const before =
    steps[steps.slice(0, index).findLastIndex((s) => artOf(s) !== art || s.kind === 'card')]
  const slowIn =
    before?.kind === 'card' ||
    (before?.kind === 'still' && before.veil !== null) ||
    (art === 'sunrise' && artOf(before) === 'dawn')
  const light = over ? lightOf(steps, index) : null
  return (
    <div
      className={`st ${over ? 'st-over' : 'st-full'} ${index === 0 ? 'st-first' : ''} ${parting ? 'st-part' : ''} ${walking ? 'st-walk' : ''}`}
      role="dialog"
      aria-modal="true"
      data-scene={scene.kind}
      style={{ '--gone-at': `${goneAt}ms` } as CSSProperties}
    >
      {over ? null : scene.kind === 'road' ? (
        <RoadWalk
          key="road"
          scene={scene}
          ctx={ctx}
          mode={mode}
          walking={walking}
          beaten={beaten}
        />
      ) : (
        <div
          key={art ?? bg ?? 'none'}
          className={`st-bg ${picture === null ? '' : 'st-page'} ${picture?.url === null && picture.night === true ? 'st-night' : ''} ${slowIn ? 'st-dawn' : ''}`}
          aria-hidden="true"
        >
          {art === 'dawn' ? <Daybreak level={dawnLevel(steps, index)} /> : null}
          {bg === null ? null : (
            <>
              {/* 横長の画面では、縦長の物語の絵を丸ごと見せ、左右は同じ絵を暗く敷いて埋める */}
              {picture !== null ? (
                <img className="st-page-back" src={bg} alt="" draggable={false} />
              ) : null}
              <div className="st-page-frame">
                <img
                  className="st-page-art"
                  src={bg}
                  alt=""
                  draggable={false}
                  style={
                    picture === null
                      ? undefined
                      : ({
                          '--focus-x': picture.focusX ?? '50%',
                          '--focus-y': picture.focusY ?? '50%',
                          transform: viewTransform(step.view ?? 'whole'),
                        } as CSSProperties)
                  }
                />
              </div>
            </>
          )}
        </div>
      )}
      {light === null ? null : (
        <div className={`st-light st-light-${light}`} aria-hidden="true">
          <i className="st-light-shade" />
          <i className="st-light-beam" />
        </div>
      )}
      {standing !== undefined && !walking && (!over || joined) ? (
        <div
          key={standing.id}
          className={`st-mon ${joined ? 'st-mon-joined' : scene.kind === 'won' ? 'st-mon-boss' : stage === COMPANION ? 'st-mon-with' : ''}`}
        >
          <MonsterArt
            art={standing.art}
            catalog={ctx.content.art}
            label={toPlainText(standing.name)}
            className="st-mon-art"
            emojiClassName="text-8xl"
          />
        </div>
      ) : null}
      {step.kind === 'still' && step.title ? <GameTitle ctx={ctx} /> : null}
      {step.kind === 'still' && step.veil !== null ? (
        <i
          className={`st-veil st-veil-${step.veil}`}
          style={{ animationDuration: `${step.ms * 0.8}ms` }}
        />
      ) : null}
      {step.kind === 'still' && step.letters.length > 0 ? (
        <LetterRow letters={step.letters} mode={mode} />
      ) : null}
      {line === null || walking ? null : (
        <div aria-live="polite">
          <TalkBox who={line.who}>
            {/* 紙に書いてある字は絵の中にあるので、読み上げ用に文でも置く */}
            {art !== null && ART_TEXT[art] !== undefined ? (
              <p className="sr-only">{ART_TEXT[art]}</p>
            ) : null}
            {face === null ? null : (
              <img key={face} className="st-face" src={face} alt="" draggable={false} />
            )}
            <SpeakerName line={line} name={speaker?.name} mode={mode} />
            <p className="st-text ruby-lines">
              <TypeText
                key={index}
                text={text}
                mode={mode}
                startedAt={shownAt}
                revealed={revealed}
              />
            </p>
            {/* 続きの印は、文が出そろってから */}
            <i
              key={`${index}-${revealed}`}
              className="st-next"
              style={{ animationDelay: `${typeMs}ms, ${typeMs}ms` }}
              aria-hidden="true"
            >
              ▼
            </i>
          </TalkBox>
        </div>
      )}
      <button
        type="button"
        className="st-tap"
        onClick={onTap}
        aria-label={toPlainText(STORY_LABEL.next)}
      />
      {leaving && !parting ? <div className="st-mist" /> : null}
      {!parting && !walking && canSkip(scene) && skippable(scene, index, steps.length) ? (
        <button type="button" className="st-skip" onClick={guard(() => go(skipTo(steps, index)))}>
          <Ruby text={STORY_LABEL.skip} mode={mode} />
          <span aria-hidden="true">▶▶</span>
        </button>
      ) : null}
    </div>
  )
}

/** 最後の1窓では、押せば終わるので［とばす］を出さない（プロローグは、どこでも飛ばせる） */
function skippable(scene: StoryScene, index: number, total: number): boolean {
  return scene.kind === 'prologue' || index < total - 1
}

function monsterOf(who: string, ctx: GameContext): Monster | undefined {
  return ctx.content.monsters.find((m) => m.baseId === who)
}

function partMs(withMonster: boolean, reduced: boolean): number {
  if (reduced) return PART_MS.reduced
  return withMonster ? PART_MS.withMonster : PART_MS.windowOnly
}

/** 人の名前（モンスターの名前はコンテンツから） */
const PERSON_NAME: Readonly<Record<string, string | undefined>> = {
  iso: STORY_LABEL.iso,
  mother: STORY_LABEL.mother,
  father: STORY_LABEL.father,
}

/** 名前の札。地の文は付けない */
function SpeakerName({
  line,
  name,
  mode,
}: {
  readonly line: StoryLine
  readonly name: string | undefined
  readonly mode: StorySceneProps['mode']
}) {
  const text = PERSON_NAME[line.who] ?? name ?? null
  if (text === null) return null
  return (
    <span className="st-name">
      <Ruby text={text} mode={mode} />
    </span>
  )
}

/** 夜明け前の海：暗い画面の真ん中の細い線が、白、うす赤、金色と明るくなる */
function Daybreak({ level }: { readonly level: number }) {
  return (
    <div className="st-daybreak">
      {[0, 1, 2].map((i) => (
        <i key={i} className={`st-daybreak-${i}`} style={{ opacity: level >= i ? 1 : 0 }} />
      ))}
    </div>
  )
}

/** 旅の始まりに、ゲームの題を出す */
function GameTitle({ ctx }: { readonly ctx: GameContext }) {
  const logo = Object.entries(ctx.content.art.backdrops).find(([, b]) => b.kind === 'logo')
  const url = logo === undefined ? null : backdropUrl(logo[0], ART_URLS)
  return url === null ? null : (
    <img className="st-title" src={url} alt={toPlainText(say(TITLE.gameName))} draggable={false} />
  )
}

/** これまでに読んだ手紙を、左から順に並べる（字の太さの違いに、気づく人だけが気づく） */
function LetterRow({
  letters,
  mode,
}: {
  readonly letters: readonly StoryLetter[]
  readonly mode: DisplayMode
}) {
  return (
    <div className="st-letters" aria-hidden="true">
      {letters.map((letter) => (
        <div key={letter.lines.join()} className="st-letters-one">
          <LetterSheet letter={letter} mode={mode} />
        </div>
      ))}
    </div>
  )
}

/** 背景：物語の1枚絵（届くまでは代わりの絵）。なければ、そのステージの道の絵（笛の前は、はじめの土地） */
function backgroundOf(scene: StoryScene, art: StoryArt | null, ctx: GameContext): string | null {
  if (art !== null) return STORY_ART[art].url ?? STORY_ART[art].stand ?? null
  if (scene.kind === 'prologue') return null
  const area =
    scene.kind === 'whistle' ? ctx.content.areas[0] : ctx.index.areaById.get(scene.areaId)
  if (area === undefined) return null
  // 勝った後は、戦っていた ぬしの部屋のまま
  if (scene.kind === 'won')
    return backdropUrl(battleBackdrop(area, true, ctx.content.art).name, ART_URLS)
  return backdropUrl(stageAt(area, 0)?.fields?.[0], ART_URLS)
}
