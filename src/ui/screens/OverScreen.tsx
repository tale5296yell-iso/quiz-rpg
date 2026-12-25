// 勝利・敗北・クリア・止まるフィールドの土台（M9 の D11・D15）：戦闘の背景を暗くして後ろに敷き、
// その上に見出しと窓を縦に並べる。クリアでは光の筋を回す。

import type { ReactNode } from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { Area, ArtCatalog } from '../../data/schema.ts'
import { tapAdvances } from '../effects/tapAnywhere.ts'
import { backdropUrl, battleBackdrop } from '../view/artView.ts'

type Props = {
  readonly area: Area | undefined
  readonly isBoss: boolean
  /** ステージの番号（修行は null）。戦闘の背景がないエリアで、どの道の絵を敷くかに使う（M26 の D12） */
  readonly stageIndex?: number | null
  readonly catalog: ArtCatalog
  readonly children: ReactNode
  /** 負け（見出しを青白く） */
  readonly lose?: boolean
  /** 光の筋（クリア） */
  readonly ray?: boolean
  readonly stageField?: string
  /** ［次へ］が1つだけの画面：どこを押しても進む（ボタン・窓の中は除く。tapAnywhere.ts） */
  readonly onTap?: () => void
}

export function OverScreen({
  area,
  isBoss,
  stageIndex = null,
  catalog,
  children,
  lose = false,
  ray = false,
  stageField,
  onTap,
}: Props) {
  const backdrop = battleBackdrop(area, isBoss, catalog, stageIndex)
  const url = backdropUrl(stageField, ART_URLS) ?? backdropUrl(backdrop.name, ART_URLS)
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: キーボードでは画面の［次へ］のボタンを使う（ここは押せる場所を広げる補い）
    <main
      className={`q-screen q-root over-screen ${isBoss ? 'q-boss' : ''}`}
      onClick={
        onTap === undefined
          ? undefined
          : (e) => {
              if (tapAdvances(e.target instanceof Element ? e.target : null)) onTap()
            }
      }
    >
      <div className="over-bg" aria-hidden="true">
        {url !== null ? (
          <img
            src={url}
            alt=""
            draggable={false}
            style={{ objectPosition: `50% ${Math.round(backdrop.focusY * 100)}%` }}
          />
        ) : null}
      </div>
      {ray ? <div className="over-ray" aria-hidden="true" /> : null}
      <div className={`over ${lose ? 'over-lose' : ''}`}>{children}</div>
    </main>
  )
}
