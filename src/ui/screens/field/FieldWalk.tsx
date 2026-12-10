// 道中の演出（M10 の D2・D3）：次の戦闘の頭の cue（walkIn・walk・walkBoss → encounter・lair）の間、
// 戦闘画面の上に全面で一人称の道を出す。動かすのは transform と opacity だけ（field.css）。
// タップは戦闘画面の「タップで進む」ボタンが受ける（道の cue は1回のタップでまとめて飛ばす）。

import type { Save } from '../../../data/saveSchema.ts'
import type { GameContext } from '../../../game/context.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { Cue } from '../../effects/timeline.ts'
import { FieldStage } from './FieldStage.tsx'

type Props = {
  readonly save: Save
  readonly ctx: GameContext
  readonly cue: Cue
  readonly cueIndex: number
  readonly mode: DisplayMode
}

/** cue ごとの、道の絵の動き */
const MOTION: Readonly<Record<string, string>> = {
  walkIn: 'fw-walk-in',
  walk: 'fw-walk-long',
  walkBoss: 'fw-walk-long',
  encounter: 'fw-approach',
  lair: 'fw-plunge',
}

export function FieldWalk({ save, ctx, cue, cueIndex, mode }: Props) {
  const run = save.run
  if (run === null) return null
  const area = ctx.index.areaById.get(run.areaId)
  const kind = cue.kind
  const boss = kind === 'walkBoss' || kind === 'lair'
  return (
    <div className={`field-walk ${boss ? 'field-walk-boss' : ''}`}>
      <FieldStage
        // cue が変わったら、動きを最初から（同じ種類の cue が続いても）
        key={cueIndex}
        area={area}
        stageIndex={run.stageIndex}
        nextIndex={run.defeatedCount}
        catalog={ctx.content.art}
        mode={mode}
        motion={MOTION[kind] ?? ''}
        focus={kind === 'encounter' ? 'encounter' : 'vanish'}
        overlay={({ vanish, encounter }) => (
          <>
            {boss ? (
              <span
                className="fw-redeyes"
                aria-hidden="true"
                style={{ left: `${vanish[0] * 100}%`, top: `${vanish[1] * 100}%` }}
              >
                <i />
                <i />
              </span>
            ) : null}
            {kind === 'encounter' ? (
              <span
                className={cue.rare ? 'fw-bush fw-rare' : 'fw-bush'}
                aria-hidden="true"
                style={{ left: `${encounter[0] * 100}%`, top: `${encounter[1] * 100}%` }}
              >
                <span className="fw-leaf fw-leaf-1" />
                <span className="fw-leaf fw-leaf-2" />
                <span className="fw-leaf fw-leaf-3" />
                <span className="fw-leaf fw-leaf-4" />
                <span className="fw-eyes">
                  <i />
                  <i />
                </span>
                <b className="fw-bang">！</b>
                {/* レアモンスター（M16 の D3）：金の「！」と、まわりのきらめき */}
                {cue.rare ? (
                  <span className="fw-sparkles" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                ) : null}
                {/* 出会いの位置を中心に丸く閉じる → 次の cue（appear）で丸く開く */}
                <span className="fw-close" />
              </span>
            ) : null}
          </>
        )}
      >
        {kind === 'encounter' ? <div className="fw-flash" aria-hidden="true" /> : null}
        {kind === 'lair' ? <div className="fw-redflash" aria-hidden="true" /> : null}
        <div className="field-hud">
          <Window className="msg field-msg" boss={boss} ariaLive="polite">
            <p className="msg-body ruby-lines">
              <Ruby text={cue.text} mode={mode} />
            </p>
          </Window>
        </div>
      </FieldStage>
    </div>
  )
}
