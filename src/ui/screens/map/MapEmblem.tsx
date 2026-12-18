// エリアの紋章（M14 の D16）：エリアごとに形のちがうメダル。地図の入り口の目印の下に置き、名前のリボンを掛ける。
// クリアすると金色に光る（集めたバッジ）。仮の絵（SVG）。いそが Gemini で描いた紋章が届いたら差し替える。
// 形は 64×64 の中。色はエリアの色の組（map.css の at-*）。

import type { CSSProperties, ReactNode } from 'react'
import type { AreaTheme } from './AreaSheet.tsx'

/** 歯車・星などの、角の数のある形 */
function spiky(points: number, outer: number, inner: number, rotate = -90): string {
  const steps = points * 2
  return `${Array.from({ length: steps }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner
    const a = ((rotate + (360 / steps) * i) * Math.PI) / 180
    return `${i === 0 ? 'M' : 'L'}${(32 + r * Math.cos(a)).toFixed(1)} ${(32 + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')}Z`
}

/** 歯車（8つの歯） */
function gear(): string {
  const teeth = 8
  const out: string[] = []
  for (let i = 0; i < teeth; i++) {
    const base = (360 / teeth) * i - 90
    for (const [d, r] of [
      [-14, 22],
      [-9, 29],
      [9, 29],
      [14, 22],
    ] as const) {
      const a = ((base + d) * Math.PI) / 180
      out.push(
        `${out.length === 0 ? 'M' : 'L'}${(32 + r * Math.cos(a)).toFixed(1)} ${(32 + r * Math.sin(a)).toFixed(1)}`,
      )
    }
  }
  return `${out.join(' ')}Z`
}

/** 外の形（塗る）と、中の線（模様） */
const SHAPES: Readonly<Record<AreaTheme, { readonly body: string; readonly detail?: ReactNode }>> =
  {
    forest: {
      body: 'M32 3C52 13 60 31 51 48 45 58 37 61 32 61 27 61 19 58 13 48 4 31 12 13 32 3Z',
      detail: <path d="M32 58V14M32 26l-9-7M32 34l11-8M32 44l-12-8M32 50l10-6" />,
    },
    cave: {
      body: 'M32 6C48 6 60 19 60 34L49 56H15L4 34C4 19 16 6 32 6Z',
      detail: <path d="M32 54V9M23 54 17 12M41 54 47 12M15 54 8 24M49 54 56 24" />,
    },
    ruins: {
      body: 'M12 61V22C12 11 21 4 32 4S52 11 52 22V61Z',
      detail: <path d="M20 26h24M20 36h24M20 46h24M26 26v10M38 36v10" />,
    },
    fruit: {
      body: 'M32 19C40 10 59 12 59 32 59 49 47 61 39 61 35 61 34 59 32 59S29 61 25 61C17 61 5 49 5 32 5 12 24 10 32 19Z',
      detail: <path d="M32 19C32 13 34 9 38 5M34 13c5-5 11-5 14-2-5 4-10 5-14 2Z" />,
    },
    snow: {
      body: spiky(6, 30, 15),
      detail: <path d="M32 10v44M13 21l38 22M13 43l38-22" />,
    },
    festival: {
      body: 'M24 4H40V9C52 13 57 23 57 33S52 52 40 56V61H24V56C12 52 7 43 7 33S12 13 24 9Z',
      detail: <path d="M12 22h40M8 33h48M12 44h40" />,
    },
    factory: { body: gear(), detail: <circle cx="32" cy="32" r="9" /> },
    observatory: {
      body: spiky(5, 31, 14),
      detail: <path d="M32 24l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />,
    },
    library: {
      body: 'M4 13C15 8 26 10 32 17 38 10 49 8 60 13V55C49 50 38 52 32 59 26 52 15 50 4 55Z',
      detail: (
        <path d="M32 17v42M10 21c6-2 12-1 16 2M10 30c6-2 12-1 16 2M38 23c4-3 10-4 16-2M38 32c4-3 10-4 16-2" />
      ),
    },
    volcano: {
      body: 'M32 3C38 16 53 24 53 41 53 53 43 61 32 61S11 53 11 41C11 31 17 24 22 17 24 26 28 28 30 28 28 18 30 10 32 3Z',
      detail: (
        <path d="M32 58c-7 0-11-5-11-11 0-6 5-9 8-14 1 6 4 7 6 7 2-3 3-6 3-9 4 5 5 10 5 15 0 7-4 12-11 12Z" />
      ),
    },
    seatemple: {
      body: 'M34 8a24 24 0 1 1-.1 0ZM12 12a8 8 0 1 1-.1 0ZM54 52a6 6 0 1 1-.1 0Z',
      detail: <path d="M22 26a12 12 0 0 1 12-9" />,
    },
    toyland: {
      body: 'M6 16 32 5 58 16V46L32 59 6 46Z',
      detail: <path d="M6 16 32 27 58 16M32 27V59" />,
    },
    skytemple: {
      body: 'M5 42C9 21 26 7 54 4 49 11 51 15 59 17 52 22 52 26 59 30 50 34 48 39 53 43 42 48 31 52 19 59 15 52 9 47 5 42Z',
      detail: <path d="M14 44c10-14 22-26 38-34M20 50c10-8 20-14 32-18M10 38c8-12 18-22 30-28" />,
    },
    ice: {
      body: 'M32 2 51 16V48L32 62 13 48V16Z',
      detail: <path d="M32 2V62M13 16l19 14 19-14M13 48l19-18 19 18" />,
    },
    darkforest: {
      body: 'M42 4C24 5 9 18 9 35 9 52 23 62 41 60 47 59 52 57 56 54 41 54 28 44 28 29 28 18 34 9 42 4Z',
      detail: <path d="M44 18l2 4 4 1-4 2-1 4-2-4-4-1 4-2Z" />,
    },
    castle: {
      body: 'M5 19 18 33 32 8 46 33 59 19 52 56H12Z',
      detail: <path d="M14 46h36M18 8a3 3 0 1 1-.1 0M46 8a3 3 0 1 1-.1 0" />,
    },
  }

/** 紋章の形で切り抜くための変数（灰色の層に使う） */
function maskOf(src: string): CSSProperties {
  return { '--emblem': `url("${src}")` } as CSSProperties
}

/** 錠（まだ行けないエリアの紋章に重ねる） */
function EmblemLock() {
  return (
    <g className="emblem-lock">
      {/* つる：濃い縁の上に、本体と同じ真ちゅうの色を重ねる */}
      <path d="M24.5 33V25.5a7.5 7.5 0 0 1 15 0V33" className="lock-shackle-edge" />
      <path d="M24.5 33V25.5a7.5 7.5 0 0 1 15 0V33" className="lock-shackle" />
      <path d="M26.6 26a5.4 5.4 0 0 1 4-5" className="lock-shackle-shine" />
      {/* 本体 */}
      <rect x="18.5" y="30" width="27" height="21.5" rx="4.5" className="lock-body" />
      <rect x="21.5" y="32.5" width="21" height="3.2" rx="1.6" className="lock-shine" />
      <path d="M19.5 46.5h25" className="lock-band" />
      {/* 鍵穴 */}
      <circle cx="32" cy="39.6" r="2.9" className="lock-hole" />
      <path d="M30.7 40.6 29.9 46h4.2l-.8-5.4Z" className="lock-hole" />
    </g>
  )
}

export function MapEmblem({
  theme,
  locked,
  src,
  lockSrc,
}: {
  readonly theme: AreaTheme | null
  readonly locked: boolean
  /** 錠の絵（いそが Gemini で描いた絵）。なければ SVG の錠 */
  readonly lockSrc: string | null
  /** いそが Gemini で描いた紋章の絵（M14 の D16）。なければ SVG の紋章 */
  readonly src: string | null
}) {
  const shape = theme === null ? null : SHAPES[theme]
  if (src !== null)
    return (
      <>
        <img src={src} alt="" className="emblem-img" draggable={false} />
        {locked ? (
          <>
            <span className="emblem-gray" style={maskOf(src)} />
            <span className="emblem-dim" style={maskOf(src)} />
          </>
        ) : null}
        {!locked ? null : lockSrc !== null ? (
          <img src={lockSrc} alt="" className="emblem-lock-img" draggable={false} />
        ) : (
          <svg className="emblem-svg emblem-over" viewBox="-2 -2 68 68" aria-hidden="true">
            <EmblemLock />
          </svg>
        )}
      </>
    )
  const svg = (
    <svg className="emblem-svg" viewBox="-2 -2 68 68" aria-hidden="true">
      {shape === null ? (
        <>
          <circle cx="32" cy="32" r="22" className="emblem-edge" />
          <circle cx="32" cy="32" r="22" className="emblem-body" />
          <text x="32" y="41" textAnchor="middle" className="emblem-q">
            ?
          </text>
        </>
      ) : (
        <>
          <path d={shape.body} className="emblem-edge" />
          <path d={shape.body} className="emblem-body" />
          <path d={shape.body} className="emblem-shine" />
          {shape.detail === undefined ? null : <g className="emblem-detail">{shape.detail}</g>}
          {locked && lockSrc === null ? <EmblemLock /> : null}
        </>
      )}
    </svg>
  )
  return locked && lockSrc !== null ? (
    <>
      {svg}
      <img src={lockSrc} alt="" className="emblem-lock-img" draggable={false} />
    </>
  ) : (
    svg
  )
}
