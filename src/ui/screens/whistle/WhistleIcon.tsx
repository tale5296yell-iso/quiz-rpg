// 呼び笛の絵（仮。K7：いそが絵を作るか、この SVG を本番にするかを決める）。色は木と金。

export function WhistleIcon({ className = '' }: { readonly className?: string }) {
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
