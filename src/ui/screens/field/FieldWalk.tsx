// 道中の演出（M10 の D2・D3）：次の戦闘の頭の cue（walkIn・walk・walkBoss → encounter・lair）の間、
// 戦闘画面の上に全面で一人称の道を出す。動かすのは transform と opacity だけ（field.css）。
// タップは戦闘画面の「タップで進む」ボタンが受ける（道の cue は1回のタップでまとめて飛ばす）。

import type { CSSProperties } from 'react'
import { ART_URLS } from '../../../data/load.ts'
import type { Save } from '../../../data/saveSchema.ts'
import type { GameContext } from '../../../game/context.ts'
import { runHasBoss, stageNumber, stageOfRun } from '../../../game/stages.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { FIELD } from '../../../text/field.ts'
import { STAGE, TRAINING } from '../../../text/screens.ts'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { Cue } from '../../effects/timeline.ts'
import { areaSheetArt, monsterArtView } from '../../view/artView.ts'
import { themeOf } from '../map/AreaSheet.tsx'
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
  const stage = area === undefined ? undefined : stageOfRun(area, run)
  const index = stageNumber(run)
  const lastStage = area !== undefined && runHasBoss(area, run)
  // ステージの札は、エリアの窓と同じ絵を使う（エリアの雰囲気に合わせる。M16 の実機の指摘）
  const theme = area === undefined ? null : themeOf(area.id)
  const cardArt = areaSheetArt(area, ctx.content.art, ART_URLS)
  const stageLabel =
    index === null
      ? say(TRAINING.name)
      : lastStage
        ? say(STAGE.bossStage)
        : say(STAGE.name, { n: index + 1 })
  // 出会いの影絵（M16 の実機の指摘：光る目をやめ、出てくるモンスター本人の形の影を見せる）
  const monster = ctx.index.monsterById.get(
    run.battle?.monsterId ?? (boss && area !== undefined ? area.bossId : ''),
  )
  const art =
    monster === undefined ? null : monsterArtView(monster.art, ctx.content.art, ART_URLS, [])
  const shadow =
    art === null || art.kind === 'emoji'
      ? null
      : { mask: `url("${art.still}")`, aspect: art.aspect }
  return (
    <div className={`field-walk ${boss ? 'field-walk-boss' : ''}`}>
      <FieldStage
        // cue が変わったら、動きを最初から（同じ種類の cue が続いても）
        key={cueIndex}
        area={area}
        stageIndex={index}
        zakoCount={run.zakoIds.length}
        nextIndex={run.defeatedCount}
        catalog={ctx.content.art}
        mode={mode}
        motion={MOTION[kind] ?? ''}
        focus={kind === 'encounter' ? 'encounter' : 'vanish'}
        overlay={({ vanish, encounter }) => (
          <>
            {boss ? (
              // ぬしの気配（いその指摘 2026-12-11：赤い目は安っぽい）。靄が足もとから満ち、空が暗くなり、
              // 道の先の靄の向こうに ぬしの大きな影が浮かび上がる。すみかに ふみこむ（lair）で影が迫る
              <>
                <span
                  className={`fw-dusk ${kind === 'lair' ? 'fw-dusk-lair' : ''}`}
                  aria-hidden="true"
                />
                <span
                  className={`fw-boss ${kind === 'lair' ? 'fw-boss-lair' : ''}`}
                  aria-hidden="true"
                  style={{ left: `${vanish[0] * 100}%`, top: `${vanish[1] * 100}%` }}
                >
                  {shadow !== null ? (
                    <span
                      className="fw-boss-sil"
                      style={
                        {
                          aspectRatio: String(shadow.aspect),
                          maskImage: shadow.mask,
                          WebkitMaskImage: shadow.mask,
                        } as CSSProperties
                      }
                    />
                  ) : null}
                </span>
                <span
                  className={`fw-mist ${kind === 'lair' ? 'fw-mist-lair' : ''}`}
                  aria-hidden="true"
                >
                  <i className="fw-mist-a" />
                  <i className="fw-mist-b" />
                </span>
              </>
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
                {/* 集中線（出会いの位置に向かう線） */}
                <span className="fw-speedlines" />
                {/* モンスターの影絵が跳ね出す（絵がなければ「？」の影） */}
                {shadow !== null ? (
                  <span
                    className="fw-shadow"
                    style={
                      {
                        aspectRatio: String(shadow.aspect),
                        maskImage: shadow.mask,
                        WebkitMaskImage: shadow.mask,
                      } as CSSProperties
                    }
                  />
                ) : (
                  <b className="fw-shadow fw-shadow-emoji">？</b>
                )}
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
        {/* いまのステージ（エリアの名札の下。M16 の実機の指摘） */}
        {area !== undefined && stage !== undefined ? (
          <div className="fw-progress" aria-hidden="true">
            <span className="fw-progress-label">
              <Ruby
                text={
                  index === null
                    ? say(TRAINING.name)
                    : say(FIELD.stageProgress, { n: index + 1, total: area.stages.length })
                }
                mode={mode}
              />
            </span>
          </div>
        ) : null}
        {/* ステージに入ったときの札（看板のように出て、消える） */}
        {kind === 'walkIn' ? (
          <div
            className={`fw-stage-card ${lastStage ? 'fw-stage-card-boss' : ''} ${
              cardArt === null || theme === null ? '' : `fw-card-art at-${theme}`
            }`}
            style={
              cardArt === null
                ? undefined
                : ({ '--sheet-url': `url(${cardArt.url})` } as CSSProperties)
            }
          >
            <span className="fw-stage-card-no">
              <Ruby text={stageLabel} mode={mode} />
            </span>
            {stage?.name !== undefined ? (
              <span className="fw-stage-card-name">
                <Ruby text={stage.name} mode={mode} />
              </span>
            ) : null}
          </div>
        ) : null}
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
