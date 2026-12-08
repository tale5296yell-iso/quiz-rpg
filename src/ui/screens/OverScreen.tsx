// 勝利・敗北・クリア・止まるフィールドの土台（M9 の D11・D15）：戦闘の背景を暗くして後ろに敷き、
// その上に見出しと窓を縦に並べる。クリアでは光の筋を回す。

import type { ReactNode } from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { Area, ArtCatalog } from '../../data/schema.ts'
import { backdropUrl, battleBackdrop } from '../view/artView.ts'

type Props = {
  readonly area: Area | undefined
  readonly isBoss: boolean
  readonly catalog: ArtCatalog
  readonly children: ReactNode
  /** 負け（見出しを青白く） */
  readonly lose?: boolean
  /** 光の筋（クリア） */
  readonly ray?: boolean
}

export function OverScreen({ area, isBoss, catalog, children, lose = false, ray = false }: Props) {
  const backdrop = battleBackdrop(area, isBoss, catalog)
  const url = backdropUrl(backdrop.name, ART_URLS)
  return (
    <main className={`q-screen q-root over-screen ${isBoss ? 'q-boss' : ''}`}>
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
