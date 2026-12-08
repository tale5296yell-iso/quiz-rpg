// モンスターの絵（M8 の D6）。待機の動き（呼吸・まばたき・腕の上げ下げ）つき。
// 判断は artView.ts の純粋関数。ここは表示に徹する。絵がない・読めないときは絵文字に戻る。
// 箱の幅と高さは呼び出し側（className）が決める。絵は箱の両方に収め、下の中央にそろえる。

import { type CSSProperties, useState } from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { ArtCatalog, MonsterArt as MonsterArtData } from '../../data/schema.ts'
import { failedArtUrls, markArtFailed } from '../art/preload.ts'
import { type ArmView, monsterArtView } from '../view/artView.ts'
import '../art/monsterArt.css'

type Props = {
  readonly art: MonsterArtData
  readonly catalog: ArtCatalog
  /** 読み上げの名前（ふりがなを外したもの） */
  readonly label: string
  /** 動きを止める（倒れた見た目など。M9 で被弾・倒れるにも使う） */
  readonly still?: boolean
  /** 箱の大きさ（幅と高さを必ず決める） */
  readonly className?: string
  /** 絵文字に戻ったときの字の大きさ */
  readonly emojiClassName?: string
  /** 開発用：座標を重ねて出す（?art の画面） */
  readonly showGuides?: boolean
}

const pct = (v: number) => `${(v * 100).toFixed(2)}%`

function armStyle(arm: ArmView): CSSProperties {
  return {
    clipPath: `polygon(${arm.poly.map(([x, y]) => `${pct(x)} ${pct(y)}`).join(', ')})`,
    transformOrigin: `${pct(arm.pivot[0])} ${pct(arm.pivot[1])}`,
  }
}

export function MonsterArt({
  art,
  catalog,
  label,
  still = false,
  className = '',
  emojiClassName = 'text-5xl',
  showGuides = false,
}: Props) {
  const [broken, setBroken] = useState<readonly string[]>([])
  const view = monsterArtView(art, catalog, ART_URLS, [...failedArtUrls(), ...broken])
  const onError = (url: string) => () => {
    markArtFailed(url)
    setBroken((now) => (now.includes(url) ? now : [...now, url]))
  }

  if (view.kind === 'emoji') {
    return (
      <span className={`monster-art ${className}`} role="img" aria-label={label}>
        <span className={`monster-emoji ${still ? '' : 'fx-idle'} ${emojiClassName}`}>
          {view.emoji}
        </span>
      </span>
    )
  }

  const vars = { '--art-aspect': view.aspect, '--art-scale': view.scale } as CSSProperties
  return (
    <span
      className={`monster-art ${className}`}
      data-still={still ? '' : undefined}
      role="img"
      aria-label={label}
      style={vars}
    >
      <span className="monster-art-frame">
        {/* 影は動かない層（M8 の D6） */}
        <span className="monster-art-shadow" />
        <span className="monster-art-pic">
          <img src={view.base} alt="" draggable={false} onError={onError(view.base)} />
          {view.full !== null
            ? view.arms.map((arm) => (
                <img
                  key={arm.side}
                  className={`monster-art-arm monster-art-arm-${arm.side}`}
                  src={view.full ?? undefined}
                  alt=""
                  draggable={false}
                  style={armStyle(arm)}
                  onError={onError(view.full ?? '')}
                />
              ))
            : null}
          {view.blink !== null ? (
            <img
              className="monster-art-blink"
              src={view.blink.url}
              alt=""
              draggable={false}
              style={
                {
                  '--eye-x': pct(view.blink.eyes.x),
                  '--eye-y': pct(view.blink.eyes.y),
                  '--eye-rx': pct(view.blink.eyes.rx),
                  '--eye-ry': pct(view.blink.eyes.ry),
                } as CSSProperties
              }
              onError={onError(view.blink.url)}
            />
          ) : null}
        </span>
        {showGuides ? <Guides view={view} /> : null}
      </span>
    </span>
  )
}

/** 開発用：目のだ円・腕の多角形と軸を重ねる（?art の画面） */
function Guides({
  view,
}: {
  readonly view: Extract<ReturnType<typeof monsterArtView>, { kind: 'image' }>
}) {
  return (
    <svg
      className="monster-art-guides"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {view.blink !== null ? (
        <ellipse
          cx={view.blink.eyes.x * 100}
          cy={view.blink.eyes.y * 100}
          rx={view.blink.eyes.rx * 100}
          ry={view.blink.eyes.ry * 100}
          fill="none"
          stroke="#00e5ff"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {view.arms.map((arm) => (
        <g key={arm.side}>
          <polygon
            points={arm.poly.map(([x, y]) => `${x * 100},${y * 100}`).join(' ')}
            fill="rgb(255 0 200 / 0.15)"
            stroke="#ff00c8"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={arm.pivot[0] * 100} cy={arm.pivot[1] * 100} r="2" fill="#ffe600" />
        </g>
      ))}
    </svg>
  )
}
