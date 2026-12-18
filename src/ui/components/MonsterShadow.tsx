// 会っていないモンスターの影絵：絵の形の mask（filter は使わない）。絵がなければ、絵文字を影の色で塗った文字。
// 図鑑（M10 の C6）と、修行の札（M21 の D5）で使う。絵が読めなければ絵文字の影に戻る（M28 の前の案B）。

import { type CSSProperties, useEffect } from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { ArtCatalog, MonsterArt as MonsterArtData } from '../../data/schema.ts'
import { useBlockedArt } from '../art/encounterArt.tsx'
import { markArtFailed } from '../art/preload.ts'
import { monsterArtView } from '../view/artView.ts'

export function MonsterShadow({
  art,
  catalog,
}: {
  readonly art: MonsterArtData
  readonly catalog: ArtCatalog
}) {
  // 影絵は mask で出すので onError が取れない。読めなければ絵文字の影に戻す（M28 の前の案B の 4.5。
  // 前は空の枠になった）。同じ URL を画像として読んで確かめる
  const blocked = useBlockedArt()
  const view = monsterArtView(art, catalog, ART_URLS, blocked)
  const still = view.kind === 'image' ? view.still : null
  useEffect(() => {
    if (still === null) return
    const img = new Image()
    img.onerror = () => markArtFailed(still)
    img.src = still
  }, [still])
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
