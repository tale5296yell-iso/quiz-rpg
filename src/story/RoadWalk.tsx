// 道中の会話の背景の道（M22）。1体目に勝った後、次の相手へ歩きだす前の道を、止まったまま見せる。
// 戦闘の前の歩き（FieldWalk）と同じ道・同じ置き方なので、会話の後に同じ景色のまま歩きだせる。

import { ART_URLS } from '../data/load.ts'
import type { GameContext } from '../game/context.ts'
import { stageAt } from '../game/stages.ts'
import type { DisplayMode } from '../game/types.ts'
import { FieldStage } from '../ui/screens/field/FieldStage.tsx'
import { backdropUrl } from '../ui/view/artView.ts'
import { fieldSceneFor } from '../ui/view/fieldView.ts'
import type { StoryScene } from '../ui/view/storyView.ts'
import { artOf, type SceneStep } from './sceneSteps.ts'

type Props = {
  readonly scene: Extract<StoryScene, { kind: 'road' }>
  readonly ctx: GameContext
  readonly mode: DisplayMode
  readonly reflect: boolean
  readonly returning?: boolean
}

function roadOf(scene: Props['scene'], ctx: GameContext) {
  const area = ctx.index.areaById.get(scene.areaId)
  const stage = area === undefined ? undefined : stageAt(area, scene.stageIndex)
  // ヨーヨンと遊ぶうちに日が暮れる。挿絵に替わる前の会話では初戦の昼を保つ。
  const beforeDusk = stage?.fields?.[0] === 'festival-field-7'
  return { area, stage, beforeDusk }
}

/** 挿絵の途中で飛ばした場合も、歩き始める位置・時刻の道へ溶かす。 */
export function returnToRoad(scene: StoryScene, step: SceneStep, ctx: GameContext): boolean {
  return (
    scene.kind === 'road' &&
    (artOf(step) !== null ||
      step.kind === 'card' ||
      step.act === 'reflect' ||
      roadOf(scene, ctx).beforeDusk)
  )
}

/** 先読みでも、次の相手へ歩き出すときの絵を選ぶ。 */
export function nextRoadUrl(scene: Props['scene'], ctx: GameContext): string | null {
  const { area } = roadOf(scene, ctx)
  const field = fieldSceneFor(area, scene.stageIndex, 1, ctx.content.art)
  return backdropUrl(field.name ?? undefined, ART_URLS)
}

export function RoadWalk({ scene, ctx, mode, reflect, returning = false }: Props) {
  const { area, stage, beforeDusk } = roadOf(scene, ctx)
  return (
    <div className="st-road">
      <FieldStage
        area={area}
        stageIndex={scene.stageIndex}
        zakoCount={stage?.zakoCount ?? 0}
        nextIndex={beforeDusk && !returning ? 0 : 1}
        catalog={ctx.content.art}
        mode={mode}
        motion=""
        overlay={reflect ? () => <span className="st-ray-mirror" aria-hidden="true" /> : undefined}
      />
    </div>
  )
}
