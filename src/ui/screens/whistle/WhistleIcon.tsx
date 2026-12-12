// 呼び笛の絵（M20 の K7：いそが Gemini で作った絵。art.json の whistle）。絵がなければ SVG（木と金）。

import { ART_URLS } from '../../../data/load.ts'
import { backdropUrl } from '../../view/artView.ts'

const WHISTLE_URL = backdropUrl('whistle', ART_URLS)

export function WhistleIcon({ className = '' }: { readonly className?: string }) {
  if (WHISTLE_URL !== null)
    return (
      <img
        className={`wh-icon wh-icon-img ${className}`}
        src={WHISTLE_URL}
        alt=""
        aria-hidden="true"
        draggable={false}
      />
    )
  return (
    <svg
      className={`wh-icon ${className}`}
      viewBox="0 0 64 40"
      aria-hidden="true"
      focusable="false"
    >
      {/* 吹き口 */}
      <rect
        x="2"
        y="15"
        width="22"
        height="10"
        rx="4"
        fill="#c98a4b"
        stroke="#6b3e1c"
        strokeWidth="2"
      />
      {/* 胴 */}
      <circle cx="40" cy="22" r="15" fill="#e0a75e" stroke="#6b3e1c" strokeWidth="2.5" />
      {/* 穴 */}
      <rect x="26" y="9" width="11" height="6" rx="2" fill="#3a2010" />
      {/* 金の輪 */}
      <circle cx="40" cy="22" r="8" fill="none" stroke="#ffd45a" strokeWidth="2.5" />
      <circle cx="40" cy="22" r="2.6" fill="#ffd45a" />
      {/* ひも */}
      <path
        d="M54 12 q8 -6 6 -10"
        fill="none"
        stroke="#b33a3a"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}
