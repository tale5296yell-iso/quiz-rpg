// 笛の絵と、胸の金の星（M22 の D7）。かけらが入った分だけ下から満ち、いっぱいで光る。
// 「星が光っている笛は、音が遠くの友だちまで届く」を、どの画面でも同じこの絵で見せる。
// 色だけに頼らず、満ちた高さと光の線で分かるようにする。割合は whistleView の starFill。

import type { CSSProperties } from 'react'
import { WhistleIcon } from '../ui/screens/whistle/WhistleIcon.tsx'
import type { WhistleStarProps } from '../ui/story/types.ts'

export function WhistleStar({ fill, from, drops = 0, className = '' }: WhistleStarProps) {
  const lit = fill >= 1
  return (
    <span
      className={`ws ${lit ? 'ws-lit' : ''} ${from === undefined ? '' : 'ws-filling'} ${from !== undefined && from < 1 ? 'ws-late' : ''} ${className}`}
      aria-hidden="true"
      data-fill={fill.toFixed(2)}
      style={{ '--ws-to': fill, '--ws-from': from ?? fill } as CSSProperties}
    >
      <WhistleIcon />
      <span className="ws-star">
        <i className="ws-rays" />
        <i className="ws-edge" />
        <i className="ws-cup">
          <i className="ws-light" />
        </i>
        {Array.from({ length: drops }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 粒は飾りで、並びが変わらない
          <i key={i} className="ws-drop" style={{ '--i': i } as CSSProperties} />
        ))}
      </span>
    </span>
  )
}
