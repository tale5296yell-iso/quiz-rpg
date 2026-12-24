import { useId } from 'react'
import lids from '../art/lids.json'

/** 立ち絵の原寸で測ったまぶたを重ねる。眉と目の周りの模様は動かさない。
 * 会話専用の絵は体の向きから異なるため、別の座標で描く。 */
export function Eyelids({ sprite, talk }: { sprite?: string; talk: boolean }) {
  const id = useId()
  const key = talk ? `${sprite}-talk` : sprite
  if (!key || !Object.hasOwn(lids, key)) return null
  const { width, height, eyes } = lids[key as keyof typeof lids]
  return (
    <svg
      className="monster-art-blink monster-lids"
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
    >
      {eyes.map(({ x, y, rx, ry, angle, color, points }) => {
        const shade = `${id}-lid-${x}`
        const w = Math.max(1, Math.min(rx, ry) * 0.13)
        // 眼球の傾きより閉じた線の傾きを浅くする。縦長の目も横に閉じる。
        const tilt = angle * (Math.abs(angle) > 55 ? 0.18 : 0.55)
        const r = rx * (Math.abs(angle) > 55 ? 0.58 : 0.88)
        const bend = Math.min(ry * 0.48, r * 0.26)
        return (
          <g key={shade}>
            <linearGradient id={shade} x2="0" y2="1">
              <stop stopColor="#311811" stopOpacity="0.36" />
              <stop offset="0.72" stopColor={color} stopOpacity="0" />
              <stop offset="1" stopColor="#fff6da" stopOpacity="0.22" />
            </linearGradient>
            <polygon
              points={points}
              fill={color}
              stroke={color}
              strokeWidth={w * 3.6}
              strokeOpacity={0.38}
              strokeLinejoin="round"
            />
            <polygon
              points={points}
              fill={color}
              stroke={color}
              strokeWidth={w * 1.35}
              strokeLinejoin="round"
            />
            <polygon points={points} fill={`url(#${shade})`} />
            <path
              transform={`translate(${x} ${y}) rotate(${tilt})`}
              d={`M${-r} 0 Q0 ${bend * 2 - w * 0.8} ${r} 0 Q0 ${bend * 2 + w * 2} ${-r} 0Z`}
              fill="#411e18"
              stroke="#361914"
              strokeWidth={w * 0.56}
              strokeLinejoin="round"
            />
          </g>
        )
      })}
    </svg>
  )
}
