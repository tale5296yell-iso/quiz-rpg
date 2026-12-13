// ステージに入ったときの札（看板のように出て、消える）。歩く演出（FieldWalk）と、物語の道中の会話の前の歩き（M22）が使う。
// エリアの窓と同じ絵を敷く（エリアの雰囲気に合わせる。M16 の実機の指摘）

import type { CSSProperties } from 'react'
import { ART_URLS } from '../../../data/load.ts'
import type { Area, ArtCatalog } from '../../../data/schema.ts'
import { isLastStage, stageAt } from '../../../game/stages.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { STAGE, TRAINING } from '../../../text/screens.ts'
import { Ruby } from '../../components/Ruby.tsx'
import { areaSheetArt } from '../../view/artView.ts'
import { themeOf } from '../map/AreaSheet.tsx'

type Props = {
  readonly area: Area | undefined
  /** 今のステージ（0 始まり。修行なら null） */
  readonly index: number | null
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
}

export function StageCard({ area, index, catalog, mode }: Props) {
  const theme = area === undefined ? null : themeOf(area.id)
  const art = areaSheetArt(area, catalog, ART_URLS)
  const last = area !== undefined && index !== null && isLastStage(area, index)
  const name = area === undefined || index === null ? undefined : stageAt(area, index)?.name
  const label =
    index === null
      ? say(TRAINING.name)
      : last
        ? say(STAGE.bossStage)
        : say(STAGE.name, { n: index + 1 })
  return (
    <div
      className={`fw-stage-card ${last ? 'fw-stage-card-boss' : ''} ${
        art === null || theme === null ? '' : `fw-card-art at-${theme}`
      }`}
      style={art === null ? undefined : ({ '--sheet-url': `url(${art.url})` } as CSSProperties)}
    >
      <span className="fw-stage-card-no">
        <Ruby text={label} mode={mode} />
      </span>
      {name !== undefined ? (
        <span className="fw-stage-card-name">
          <Ruby text={name} mode={mode} />
        </span>
      ) : null}
    </div>
  )
}
