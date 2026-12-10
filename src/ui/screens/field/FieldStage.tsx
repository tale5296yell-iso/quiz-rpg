// 一人称の道（M10 の D2）：道の絵・夕暮れ・エリアの名札と進み具合（看板に文字は載せない。絵の板からはみ出すため。ユーザーの指摘）。歩く演出（FieldWalk）と、
// 再開したときのフィールド（FieldScreen）が使う。絵がなければ道の色のグラデーション。

import type { CSSProperties, ReactNode } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import type { Area, ArtCatalog } from '../../../data/schema.ts'
import { isLastStage, stageAt } from '../../../game/stages.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { OUTCOME, STAGE } from '../../../text/screens.ts'
import { Icon } from '../../components/Icon.tsx'
import { PlacedArt } from '../../components/PlacedArt.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { backdropUrl } from '../../view/artView.ts'
import {
  FIELD_INSETS,
  FIELD_MARGIN,
  fieldDepthScale,
  fieldSceneFor,
  placeField,
} from '../../view/fieldView.ts'
import { type ArtPoint, placeArt } from '../../view/placeView.ts'

/** 絵がないときの道（縦長）と、その消失点・出会いの位置 */
const NO_ART_ASPECT = 0.5625
export const NO_ART_VANISH: ArtPoint = [0.5, 0.5]
export const NO_ART_ENCOUNTER: ArtPoint = [0.72, 0.52]

/** CSS 変数で、上の帯とメッセージの窓の高さを画面と共有する（fieldView.FIELD_INSETS） */
export const FIELD_VARS = {
  '--field-top': `${FIELD_INSETS.top}px`,
  '--field-bottom': `${FIELD_INSETS.bottom}px`,
} as CSSProperties

type Props = {
  readonly area: Area | undefined
  /** 今のステージ（0 始まり） */
  readonly stageIndex: number
  /** 次に戦うザコの番号（そのステージで倒した数）。最後のステージで zakoCount 以上ならボスの手前 */
  readonly nextIndex: number
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  /** 絵の枠の動き（CSS のクラス） */
  readonly motion?: string
  /** 動きの中心：消失点か出会いの位置 */
  readonly focus?: 'vanish' | 'encounter'
  /** 絵の上に重ねるもの（引数は消失点と出会いの位置。0〜1） */
  readonly overlay?: (points: { vanish: ArtPoint; encounter: ArtPoint }) => ReactNode
  readonly children?: ReactNode
  /** 上の帯の右（ミッションの王冠の札と「たっせい！」の知らせ。M13 の 7.2） */
  readonly topRight?: ReactNode
}

export function FieldStage({
  area,
  stageIndex,
  nextIndex,
  catalog,
  mode,
  motion = '',
  focus = 'vanish',
  overlay,
  children,
  topRight,
}: Props) {
  const scene = fieldSceneFor(area, stageIndex, nextIndex, catalog)
  const backdrop = scene.backdrop
  const url = backdrop === null ? null : backdropUrl(scene.name ?? undefined, ART_URLS)
  const vanish = backdrop?.vanish ?? NO_ART_VANISH
  const encounter = backdrop?.encounter ?? NO_ART_ENCOUNTER
  const place =
    backdrop === null
      ? (box: { width: number; height: number }) =>
          placeArt(box, NO_ART_ASPECT, [vanish, encounter], FIELD_INSETS, FIELD_MARGIN)
      : (box: { width: number; height: number }) => placeField(box, backdrop)
  const stages = (area === undefined ? undefined : stageAt(area, stageIndex))?.zakoCount ?? 0
  const last = area === undefined || isLastStage(area, stageIndex)
  return (
    <div className={`field-stage ${scene.boss ? 'field-boss' : ''}`} style={FIELD_VARS}>
      <PlacedArt
        url={url}
        place={place}
        className="field-art"
        frameClassName={`${backdrop === null ? 'field-noart' : ''} ${motion}`}
        origin={focus === 'encounter' ? encounter : vanish}
        depth={{ scale: fieldDepthScale(scene.step), origin: vanish }}
      >
        {scene.tint === 'noon' ? <div className="field-noon" aria-hidden="true" /> : null}
        {scene.tint === 'dusk' ? <div className="field-dusk" aria-hidden="true" /> : null}
        {scene.boss ? <div className="field-night" aria-hidden="true" /> : null}
        {overlay?.({ vanish, encounter })}
      </PlacedArt>

      {/* 上の帯：エリアの名札と進み具合（倒したザコは金、次の位置は白、最後に王冠） */}
      {area !== undefined ? (
        <div className="field-top">
          <div className="plate field-plate">
            <span className="plate-name">
              <Ruby text={area.name} mode={mode} />
            </span>
          </div>
          <div
            className="prog prog-field"
            role="img"
            aria-label={`${Math.min(nextIndex, stages)}/${stages} ${toPlainText(say(last ? OUTCOME.boss : STAGE.clearMark))}`}
          >
            {Array.from({ length: stages }, (_, i) => (
              <i
                // biome-ignore lint/suspicious/noArrayIndexKey: ステージの位置そのものが識別子
                key={i}
                className={i < nextIndex ? 'done' : i === nextIndex ? 'now' : ''}
              />
            ))}
            {last ? <Icon name="crown" /> : <Icon name="flag" />}
          </div>
          {topRight}
        </div>
      ) : null}
      {children}
    </div>
  )
}
