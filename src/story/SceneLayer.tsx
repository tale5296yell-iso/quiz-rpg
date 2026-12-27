// 場面の後ろの1枚（物語の絵・道・暗い画面）。絵が替わるときは、前の1枚を下に残したまま、次の1枚を上から
// ゆっくり出す（M22。いその指摘 2026-12-14「ぱっと切り替わるのがぶつ切り感」）。重ねるのは2枚まで。
// 層には必ず不透明な地を敷く（story.css の st-layer）。前の絵がすぐ消えると、暗く落ちて見える。

import { type CSSProperties, type Ref, useEffect, useRef } from 'react'
import { ART_URLS } from '../data/load.ts'
import type { GameContext } from '../game/context.ts'
import { stageAt } from '../game/stages.ts'
import type { DisplayMode } from '../game/types.ts'
import type { StoryArt } from '../text/story.ts'
import { backdropUrl, battleBackdrop } from '../ui/view/artView.ts'
import type { StoryScene } from '../ui/view/storyView.ts'
import { RoadWalk } from './RoadWalk.tsx'
import { ROOM_LAYERS, roomShown } from './roomLight.ts'
import { SeasonDrift } from './SeasonDrift.tsx'
import { STORY_ART } from './sceneArt.ts'
import { artOf, dawnLevel, lightOf, type SceneStep } from './sceneSteps.ts'
import { type Box, viewTransform } from './storyViews.ts'

// ごく小さな色面を一度だけ描く。端末で画面全体を毎フレームぼかさない。
function PictureColors({ url }: { readonly url: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const image = new Image()
    image.onload = () => {
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
    }
    image.src = url
    return () => {
      image.onload = null
    }
  }, [url])
  return <canvas ref={ref} className="st-page-back" width={9} height={14} inert />
}

type Props = {
  readonly scene: StoryScene
  readonly steps: readonly SceneStep[]
  readonly index: number
  readonly ctx: GameContext
  readonly mode: DisplayMode
  readonly screen: Box
  /** 前の1枚の上に、溶けるように出す長さ（ミリ秒）。下の1枚・替わっていないときは null */
  readonly meltMs: number | null
  readonly onMelted: () => void
  readonly ref: Ref<HTMLDivElement> | undefined
}

/** 目が隠れて暗くなるまで */
const BLIND_MS = 500

export function SceneLayer(props: Props) {
  const { steps, index, meltMs, onMelted, ref } = props
  const step = steps[index]
  return (
    <div
      ref={ref}
      className={`st-layer ${step?.kind === 'card' ? 'st-dark' : ''} ${meltMs === null ? '' : 'st-melt'}`}
      style={meltMs === null ? undefined : ({ '--melt': `${meltMs}ms` } as CSSProperties)}
      onAnimationEnd={(e) => {
        // 中の絵や道の動きの終わりも届くので、この層の分だけを見る
        if (meltMs !== null && e.target === e.currentTarget) onMelted()
      }}
      aria-hidden="true"
    >
      {step === undefined || step.kind === 'card' ? null : <Picture {...props} step={step} />}
      {step?.kind === 'card' && step.drift === true ? <SeasonDrift /> : null}
      {step?.blind === true ? (
        <i className="st-veil st-veil-black" style={{ animationDuration: `${BLIND_MS}ms` }} />
      ) : step?.kind === 'still' && step.veil !== null ? (
        <i
          className={`st-veil st-veil-${step.veil}`}
          style={{ animationDuration: `${step.ms * 0.8}ms` }}
        />
      ) : null}
    </div>
  )
}

function Picture({
  scene,
  steps,
  index,
  step,
  ctx,
  mode,
  screen,
}: Props & { readonly step: SceneStep }) {
  if (scene.kind === 'road' && artOf(step) === null)
    return <RoadWalk scene={scene} ctx={ctx} mode={mode} reflect={step.act === 'reflect'} />
  const art = artOf(step)
  const picture = art === null ? null : STORY_ART[art]
  const focus = [picture?.focusX ?? 50, picture?.focusY ?? 50] as const
  const bg = backgroundOf(scene, art, ctx)
  const light = art === null ? lightOf(steps, index) : null
  const memory =
    art !== null &&
    scene.kind !== 'prologue' &&
    ((scene.kind === 'boss' && art === 'reviewOasisCane') ||
      (scene.kind === 'road' && scene.areaId === 'forest' && art !== 'reviewFlower') ||
      (scene.kind === 'ending' && scene.areaId === 'forest' && art !== 'campfire') ||
      art === 'reviewPouch' ||
      art === 'windowMother' ||
      art === 'reviewBird' ||
      art === 'homeCake')
  return (
    <div
      data-art={art}
      data-wide={picture?.wide}
      data-memory={memory || undefined}
      className={`st-bg ${picture === null ? '' : 'st-page'} ${picture?.url === null && picture.night === true ? 'st-night' : ''}`}
    >
      {art === 'dawn' ? <Daybreak level={dawnLevel(steps, index)} /> : null}
      {bg === null ? null : (
        <>
          {/* 絵を切らずに残したいときは、上下や左右を同じ絵のぼかしでつなぐ */}
          {picture !== null ? <PictureColors key={bg} url={bg} /> : null}
          <div className="st-page-frame">
            {art === 'reviewOasisCane' ? (
              <div className="st-page-art st-oasis" style={{ borderImageSource: `url("${bg}")` }} />
            ) : (
              <img
                className="st-page-art"
                src={bg}
                alt=""
                draggable={false}
                decoding="sync"
                style={
                  picture === null
                    ? undefined
                    : ({
                        '--focus-x': `${focus[0]}%`,
                        '--focus-y': `${focus[1]}%`,
                        transform: viewTransform(
                          step.view ?? picture.rest ?? 'whole',
                          screen,
                          focus,
                        ),
                      } as CSSProperties)
                }
              />
            )}
          </div>
          {light === null
            ? null
            : ROOM_LAYERS.map(({ url, from }) => (
                <img
                  key={from}
                  className={`st-room ${roomShown(from, light) ? 'st-room-on' : ''}`}
                  src={url}
                  alt=""
                  draggable={false}
                />
              ))}
        </>
      )}
    </div>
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

/** その窓の後ろの絵の URL（先読みにも使う）。暗い画面・戦闘の画面の上の会話では null */
export function pictureUrl(
  scene: StoryScene,
  step: SceneStep | undefined,
  ctx: GameContext,
): string | null {
  if (step === undefined || step.kind === 'card') return null
  if (scene.kind === 'tutorial' || (scene.kind === 'road' && artOf(step) === null)) return null
  if (scene.kind === 'boss' && !scene.first) return null
  return backgroundOf(scene, artOf(step), ctx)
}

/** 背景：物語の1枚絵（届くまでは代わりの絵）。なければ、そのステージの道の絵（笛の前は、はじめの土地） */
function backgroundOf(scene: StoryScene, art: StoryArt | null, ctx: GameContext): string | null {
  if (art !== null) return STORY_ART[art].url ?? STORY_ART[art].stand ?? null
  if (scene.kind === 'prologue') return null
  const area =
    scene.kind === 'whistle' ? ctx.content.areas[0] : ctx.index.areaById.get(scene.areaId)
  if (area === undefined) return null
  // ぬしの前と勝った後は、ぬしの部屋
  if (scene.kind === 'won' || scene.kind === 'boss')
    return backdropUrl(battleBackdrop(area, true, ctx.content.art).name, ART_URLS)
  return backdropUrl(stageAt(area, 0)?.fields?.[0], ART_URLS)
}
