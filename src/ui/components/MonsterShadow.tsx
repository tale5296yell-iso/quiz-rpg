// 会っていないモンスターの影絵：絵の形の mask（filter は使わない）。絵がなければ、絵文字を影の色で塗った文字。
// 図鑑（M10 の C6）と、修行の札（M21 の D5）で使う。

import type { CSSProperties } from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { ArtCatalog, MonsterArt as MonsterArtData } from '../../data/schema.ts'
import { monsterArtView } from '../view/artView.ts'

export function MonsterShadow({
  art,
  catalog,
}: {
  readonly art: MonsterArtData
  readonly catalog: ArtCatalog
}) {
  const view = monsterArtView(art, catalog, ART_URLS, [])
  if (view.kind === 'emoji') {
    return (
      <span className="zk-shadow-emoji" aria-hidden="true">
        {view.emoji}
      </span>
    )
  }
  const mask = `url("${view.still}")`
  return (
    <span
      className="zk-shadow"
      aria-hidden="true"
      style={
        {
          aspectRatio: String(view.aspect),
          maskImage: mask,
          WebkitMaskImage: mask,
        } as CSSProperties
      }
    />
  )
}
