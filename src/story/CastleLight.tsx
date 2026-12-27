import { images } from './castleImages.ts'

// ふたの左下には、直前に広げた紙の絵をそのまま収める。
// 位置はふたの原画（800 × 1496）に合わせ、光の起点を家の窓に置く。
export function CastleLight() {
  return (
    <div className="castle-light" aria-hidden="true">
      <div className="cq-home-tile" style={{ backgroundImage: `url("${images.map}")` }} />
      <svg viewBox="0 0 800 1496" aria-hidden="true">
        <defs>
          <radialGradient id="window-light">
            <stop stopColor="#fffef4" />
            <stop offset=".14" stopColor="#fff6bc" stopOpacity=".98" />
            <stop offset=".42" stopColor="#ffcd70" stopOpacity=".57" />
            <stop offset="1" stopColor="#ffbf6c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g fill="url(#window-light)">
          <circle className="cq-window" cx="135" cy="1355" r="93" />
          <ellipse className="cq-halo" cx="0" cy="0" rx="170" ry="240" />
          <circle className="cq-tower" cx="618" cy="99" r="122" />
        </g>
        <path
          className="cq-tip"
          d="M618 65L623 94L644 99L623 104L618 134L613 104L592 99L613 94Z"
          fill="#fffceb"
        />
      </svg>
    </div>
  )
}
