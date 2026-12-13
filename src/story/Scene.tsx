// 会話の場面（M22 の D2）。プロローグ・エリアの入り口・道中は、道の絵を背景にした全面の場面。
// 知恵比べとぬしの前は、戦闘の画面の上に会話の窓だけを重ねる（相手はもう立っている）。
// 画面のどこを押しても次へ。文字送りの途中で押すと全部出す。何を出すかは sceneSteps（純粋関数）。

import { type CSSProperties, useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import { ART_URLS } from '../data/load.ts'
import type { Monster } from '../data/schema.ts'
import type { GameContext } from '../game/context.ts'
import { stageAt } from '../game/stages.ts'
import { PROLOGUE_MEMO, STORY_LABEL, type StoryLine } from '../text/story.ts'
import { MonsterArt } from '../ui/components/MonsterArt.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { TypeText } from '../ui/components/TypeText.tsx'
import { Window } from '../ui/components/Window.tsx'
import { INPUT_GUARD_MS } from '../ui/effects/playback.ts'
import { useInputGuard } from '../ui/effects/useInputGuard.ts'
import { useReducedMotion } from '../ui/effects/useReducedMotion.ts'
import type { StorySceneProps } from '../ui/story/types.ts'
import { backdropUrl } from '../ui/view/artView.ts'
import type { StoryScene } from '../ui/view/storyView.ts'
import { typeDurationMs } from '../ui/view/typewriter.ts'
import { glueRuby } from './glue.ts'
import { LetterPaper } from './LetterPaper.tsx'
import { PROLOGUE_ART } from './prologueArt.ts'
import { canSkip, sceneSteps, skipTo } from './sceneSteps.ts'

export function Scene({ scene, ctx, mode, guard, onDone }: StorySceneProps) {
  const reduced = useReducedMotion()
  const steps = sceneSteps(scene)
  const [index, setIndex] = useState(0)
  const [shownAt, setShownAt] = useState(() => performance.now())
  const [revealed, setRevealed] = useState(false)
  const step = steps[index]
  // 会話から手紙に替わった直後の連打で、手紙を閉じてしまわないように
  const stepGuard = useInputGuard(step?.kind ?? '-', false, INPUT_GUARD_MS)
  if (step === undefined) return null

  const go = (to: number | null) => {
    if (to === null || to >= steps.length) {
      onDone()
      return
    }
    setIndex(to)
    setShownAt(performance.now())
    setRevealed(false)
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

  const { line, page } = step
  const text = glueRuby(line.text)
  const onTap = stepGuard(
    guard(
      () => {
        const typed = performance.now() - shownAt >= typeDurationMs(text, reduced)
        if (revealed || typed) go(index + 1)
        else setRevealed(true)
      },
      { silent: true },
    ),
    { silent: true },
  )
  const speaker = monsterOf(line, ctx)
  const over = scene.kind === 'tutorial' || scene.kind === 'boss'
  const bg = over ? null : backgroundOf(scene, page, ctx)
  return (
    <div
      className={`st ${over ? 'st-over' : 'st-full'}`}
      role="dialog"
      aria-modal="true"
      data-scene={scene.kind}
    >
      {over ? null : (
        <div
          key={bg ?? 'none'}
          className={`st-bg ${scene.kind === 'prologue' ? 'st-page' : ''}`}
          aria-hidden="true"
        >
          {bg === null ? null : (
            <>
              {/* 横長の画面では、縦長の紙芝居の絵を丸ごと見せ、左右は同じ絵を暗く敷いて埋める */}
              {scene.kind === 'prologue' ? (
                <img className="st-page-back" src={bg} alt="" draggable={false} />
              ) : null}
              <img
                className="st-page-art"
                src={bg}
                alt=""
                draggable={false}
                style={
                  scene.kind === 'prologue'
                    ? ({ '--focus-x': PROLOGUE_ART[page]?.focusX ?? '50%' } as CSSProperties)
                    : undefined
                }
              />
            </>
          )}
        </div>
      )}
      {!over && speaker !== undefined ? (
        <div key={speaker.id} className="st-mon">
          <MonsterArt
            art={speaker.art}
            catalog={ctx.content.art}
            label={toPlainText(speaker.name)}
            className="st-mon-art"
            emojiClassName="text-8xl"
          />
        </div>
      ) : null}
      <Window className="st-win" ariaLive="polite">
        {/* 紙に書いてある字は絵の中にあるので、読み上げ用に文でも置く */}
        {scene.kind === 'prologue' && page === PROLOGUE_MEMO.page ? (
          <p className="sr-only">{PROLOGUE_MEMO.text}</p>
        ) : null}
        <SpeakerName line={line} name={speaker?.name} mode={mode} />
        <p className="st-text ruby-lines">
          <TypeText key={index} text={text} mode={mode} startedAt={shownAt} revealed={revealed} />
        </p>
        <i className="st-next" aria-hidden="true">
          ▼
        </i>
      </Window>
      <button
        type="button"
        className="st-tap"
        onClick={onTap}
        aria-label={toPlainText(STORY_LABEL.next)}
      />
      {canSkip(scene) && skippable(scene, index, steps.length) ? (
        <button type="button" className="st-skip" onClick={guard(() => go(skipTo(steps, index)))}>
          <Ruby text={STORY_LABEL.skip} mode={mode} />
          <span aria-hidden="true">▶▶</span>
        </button>
      ) : null}
    </div>
  )
}

/** ぬしの前の最後の1窓（手紙の後の「勝負だ！」）では、押せば終わるので［とばす］を出さない */
function skippable(scene: StoryScene, index: number, total: number): boolean {
  return scene.kind !== 'boss' || index < total - 1
}

function monsterOf(line: StoryLine, ctx: GameContext): Monster | undefined {
  return ctx.content.monsters.find((m) => m.baseId === line.who)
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
  const text =
    line.who === 'iso'
      ? STORY_LABEL.iso
      : line.who === 'mother'
        ? STORY_LABEL.mother
        : (name ?? null)
  if (text === null) return null
  return (
    <span className="st-name">
      <Ruby text={text} mode={mode} />
    </span>
  )
}

/** 背景：プロローグは紙芝居の絵（届くまでは今ある絵）、入り口と道中は、そのステージの道の絵 */
function backgroundOf(scene: StoryScene, page: number, ctx: GameContext): string | null {
  if (scene.kind === 'prologue') {
    const art = PROLOGUE_ART[page]
    if (art === undefined) return null
    return art.url ?? backdropUrl(art.stand, ART_URLS)
  }
  const area = ctx.index.areaById.get(scene.areaId)
  if (area === undefined) return null
  const stage = stageAt(area, scene.kind === 'road' ? scene.stageIndex : 0)
  return backdropUrl(stage?.fields?.[0], ART_URLS)
}
