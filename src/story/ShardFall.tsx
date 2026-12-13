// 星のかけらが空から降り、笛の胸の星に入る（M22。いその指摘 2026-12-14「急に何の話かと思う」）。
// 1体目に勝った直後の会話の、2つの窓だけで動かす：fall（降りてきて、手もとで止まる）→ in（笛が出て、星に入って満ちる）。
// かけらは同じ要素のまま続けるので、途中で押されても跳ばない。out は、次の窓で笛をふわっと消す間。

import { Icon } from '../ui/components/Icon.tsx'
import { WhistleStar } from './WhistleStar.tsx'

/** かけらが手もとに着くまで（story.css の sf-fall の待ち＋長さ）。着いた時に音を鳴らす */
export const SHARD_LAND_MS = 1300

export type StarFill = { readonly from: number; readonly to: number }

export function ShardFall({
  fx,
  star,
}: {
  readonly fx: 'fall' | 'in' | 'out'
  readonly star: StarFill
}) {
  return (
    <div className={`sf sf-${fx}`} aria-hidden="true">
      {fx === 'fall' ? null : <WhistleStar key="whistle" fill={star.to} from={star.from} />}
      {fx === 'out' ? null : (
        <i key="shard" className="sf-shard">
          <Icon name="shard" />
        </i>
      )}
    </div>
  )
}
