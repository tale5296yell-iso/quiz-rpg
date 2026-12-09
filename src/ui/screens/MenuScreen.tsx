// 地図から開く画面（ステータス・図鑑）と、タイトルの外の画面（プレイヤーの選択・作成）の土台（M10 の D7・D9）：
// 1枚絵（地図かタイトル）を暗くして後ろに敷き、その上に見出しと窓を縦に並べる。いちばん下に［戻る］など。

import type { ReactNode } from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { ArtCatalog } from '../../data/schema.ts'
import type { DisplayMode } from '../../game/types.ts'
import { Ruby } from '../components/Ruby.tsx'
import { backdropUrl } from '../view/artView.ts'
import { worldMap } from '../view/mapView.ts'

/** 敷く絵：地図（なければタイトル） */
export function menuBackdropUrl(catalog: ArtCatalog, kind: 'map' | 'title'): string | null {
  if (kind === 'map') {
    const map = worldMap(catalog)
    if (map !== null) return backdropUrl(map.name, ART_URLS)
  }
  const title = Object.entries(catalog.backdrops).find(([, b]) => b.kind === 'title')
  return title === undefined ? null : backdropUrl(title[0], ART_URLS)
}

type Props = {
  readonly catalog: ArtCatalog
  readonly kind?: 'map' | 'title'
  /** ふりがな記法つきの見出し（なければ出さない） */
  readonly heading?: string
  readonly mode: DisplayMode
  readonly children: ReactNode
  /** いちばん下に固定するもの（［戻る］など） */
  readonly footer?: ReactNode
  readonly className?: string
  /** 右上に置くもの（選択・作成の画面の「おんがく」の切り替え。M11 の D7） */
  readonly corner?: ReactNode
}

export function MenuScreen({
  catalog,
  kind = 'map',
  heading,
  mode,
  children,
  footer,
  className = '',
  corner,
}: Props) {
  const url = menuBackdropUrl(catalog, kind)
  return (
    <main className={`q-screen q-root menu-screen ${className}`}>
      <div className="menu-bg" aria-hidden="true">
        {url !== null ? <img src={url} alt="" draggable={false} /> : null}
      </div>
      <div className="menu-body">
        {heading !== undefined ? (
          <h1 className="menu-head ruby-lines">
            <Ruby text={heading} mode={mode} />
          </h1>
        ) : null}
        <div className="menu-content">{children}</div>
        {footer !== undefined ? <div className="menu-foot">{footer}</div> : null}
      </div>
      {corner !== undefined ? <div className="menu-corner">{corner}</div> : null}
    </main>
  )
}
