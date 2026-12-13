// 道中の会話の前に歩く道（M22。いその指摘 2026-12-14「ステージに入るとすぐ会話。少し歩く方がリアル」）。
// 戦闘の前の歩き（FieldWalk）と同じ道・同じ置き方・同じ動きで、着いた所で止まり、そのまま会話の背景になる。
// 会話の間も外さない（外すと、歩く動きが頭からやり直しになる）。

import type { GameContext } from '../game/context.ts'
import { stageAt } from '../game/stages.ts'
import type { DisplayMode } from '../game/types.ts'
import { say } from '../text/entry.ts'
import { FIELD } from '../text/field.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import { Window } from '../ui/components/Window.tsx'
import { FieldStage } from '../ui/screens/field/FieldStage.tsx'
import { StageCard } from '../ui/screens/field/StageCard.tsx'
import type { StoryScene } from '../ui/view/storyView.ts'

/** 歩きだしてから会話が始まるまで（歩く動きは 3 秒。止まりかけで、相手が出てくる） */
export const ROAD_WALK_MS = 2700

type Props = {
  readonly scene: Extract<StoryScene, { kind: 'road' }>
  readonly ctx: GameContext
  readonly mode: DisplayMode
  /** 歩いている間か（着いたら、札と窓を消す） */
  readonly walking: boolean
  /** 1体目に勝った後か（次の相手へ歩きだす前の道を、止まったまま見せる） */
  readonly beaten: boolean
}

export function RoadWalk({ scene, ctx, mode, walking, beaten }: Props) {
  const area = ctx.index.areaById.get(scene.areaId)
  const stage = area === undefined ? undefined : stageAt(area, scene.stageIndex)
  return (
    <div className="st-road">
      <FieldStage
        area={area}
        stageIndex={scene.stageIndex}
        zakoCount={stage?.zakoCount ?? 0}
        nextIndex={beaten ? 1 : 0}
        catalog={ctx.content.art}
        mode={mode}
        motion={beaten ? '' : 'fw-walk-in'}
      >
        {walking ? (
          <>
            <StageCard area={area} index={scene.stageIndex} catalog={ctx.content.art} mode={mode} />
            {stage?.name === undefined ? null : (
              <div className="field-hud">
                <Window className="msg field-msg" ariaLive="polite">
                  <p className="msg-body ruby-lines">
                    <Ruby text={say(FIELD.walkStage, { stage: stage.name })} mode={mode} />
                  </p>
                </Window>
              </div>
            )}
          </>
        ) : null}
      </FieldStage>
    </div>
  )
}
