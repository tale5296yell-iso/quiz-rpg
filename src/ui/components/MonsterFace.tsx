// 顔の丸（仲間の顔の欄・仲間の窓・ステージの札の顔ぶれ・ごほうびの印など）。M19 の D11。
// 今の絵から顔のあたりを切り出して出す（画像は増やさない）。何を出すかは monsterFaceView（純粋関数）が決める。
// 絵が読めなければ絵文字に戻る。動き（まばたき・息）はない。

import { type CSSProperties, useEffect, useState } from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { ArtCatalog, MonsterArt } from '../../data/schema.ts'
import { failedArtUrls, markArtFailed } from '../art/preload.ts'
import { monsterFaceView } from '../view/artView.ts'

type Props = {
  readonly art: MonsterArt
  readonly catalog: ArtCatalog
  /** 読み上げの名前 */
  readonly label: string
  /** 顔（ぬしのやられた顔。その絵がなければ normal と同じ） */
  readonly face?: 'normal' | 'defeated'
  readonly className?: string
}

export function MonsterFace({ art, catalog, label, face = 'normal', className = '' }: Props) {
  const [broken, setBroken] = useState<readonly string[]>([])
  const view = monsterFaceView(art, catalog, ART_URLS, [...failedArtUrls(), ...broken], face)
  const url = view.kind === 'image' ? view.url : null
  // 背景の絵は onError が取れないので、同じ URL を画像として読んで確かめる
  useEffect(() => {
    if (url === null) return
    const img = new Image()
    img.onerror = () => {
      markArtFailed(url)
      setBroken((now) => (now.includes(url) ? now : [...now, url]))
    }
    img.src = url
  }, [url])

  if (view.kind === 'emoji') {
    return (
      <span
        className={`monster-face monster-face-emoji ${className}`}
        role="img"
        aria-label={label}
      >
        {view.emoji}
      </span>
    )
  }
  const style = {
    backgroundImage: `url(${view.url})`,
    backgroundSize: `${view.sizePct}% auto`,
    backgroundPosition: `${view.xPct}% ${view.yPct}%`,
  } as CSSProperties
  return (
    <span className={`monster-face ${className}`} role="img" aria-label={label} style={style} />
  )
}
