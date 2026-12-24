// 道中の会話の背景の道（M22）。1体目に勝った後、次の相手へ歩きだす前の道を、止まったまま見せる。
// 戦闘の前の歩き（FieldWalk）と同じ道・同じ置き方なので、会話の後に同じ景色のまま歩きだせる。

import type { GameContext } from '../game/context.ts'
import { stageAt } from '../game/stages.ts'
import type { DisplayMode } from '../game/types.ts'
import { FieldStage } from '../ui/screens/field/FieldStage.tsx'
import type { StoryScene } from '../ui/view/storyView.ts'

type Props = {
  readonly scene: Extract<StoryScene, { kind: 'road' }>
  readonly ctx: GameContext
  readonly mode: DisplayMode
  readonly reflect: boolean
}

export function RoadWalk({ scene, ctx, mode, reflect }: Props) {
  const area = ctx.index.areaById.get(scene.areaId)
  const stage = area === undefined ? undefined : stageAt(area, scene.stageIndex)
  // ヨーヨンと遊ぶうちに日が暮れる。挿絵に替わる前の会話では初戦の昼を保つ。
  const beforeDusk = stage?.fields?.[0] === 'festival-field-7'
  return (
    <div className="st-road">
      <FieldStage
        area={area}
        stageIndex={scene.stageIndex}
        zakoCount={stage?.zakoCount ?? 0}
        nextIndex={beforeDusk ? 0 : 1}
        catalog={ctx.content.art}
        mode={mode}
        motion=""
        overlay={reflect ? () => <span className="st-ray-mirror" aria-hidden="true" /> : undefined}
      />
    </div>
  )
}
