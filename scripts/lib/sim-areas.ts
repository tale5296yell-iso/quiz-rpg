// sim のための、コンテンツの差し替え（参考の行を作る）。
// M15〜M16 は、まだないエリア2・3 の仮の値もここに置いていた（`SIM_AREA_SPECS`・`withSimAreas`）。
// M17 で遺跡が入り、本物の森・洞窟・遺跡がそろったので、仮のエリアは消した（M17.md の D6・Q3）。

import type { Content } from '../../src/data/schema.ts'

/** ためる攻撃を外したコンテンツ（参考の行「ためる攻撃なし」。重さを比べる） */
export function withoutCharge(content: Content): Content {
  return {
    ...content,
    monsters: content.monsters.map((m) => {
      if (m.charge === undefined) return m
      const { charge: _c, ...rest } = m
      return rest
    }),
  }
}
