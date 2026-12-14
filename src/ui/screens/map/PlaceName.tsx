// 地図の上に、土地の名前を帯で大きく出す（いその指摘 2026-12-14「各エリア共通に」）。
// プロローグの終わりに はじまりの森へ着いたとき（MapArrival）と、新しい土地の雲が晴れたときに使う。

import type { DisplayMode } from '../../../game/types.ts'
import { Ruby } from '../../components/Ruby.tsx'

type Props = {
  readonly name: string
  readonly mode: DisplayMode
  /** 出し始めるまで（ミリ秒） */
  readonly delayMs: number
  /** 出してから消えるまで（ミリ秒）。なければ出したまま（出す側が片付ける） */
  readonly showMs?: number
}

export function PlaceName({ name, mode, delayMs, showMs }: Props) {
  return (
    <p
      className={`place-name ${showMs === undefined ? '' : 'place-name-pass'}`}
      style={{
        animationDelay: `${delayMs}ms`,
        ...(showMs !== undefined && { animationDuration: `${showMs}ms` }),
      }}
    >
      <Ruby text={name} mode={mode} />
    </p>
  )
}
