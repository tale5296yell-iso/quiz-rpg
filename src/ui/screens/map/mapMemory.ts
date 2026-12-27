// 地図の画面が離れても覚えておくもの（M14 の D5）。保存はしない（アプリを開き直したら いまここ から）。
// centers：窓の中心にある地点の、地図全体に対する割合（ステージ一覧から戻ったら前の位置）。
// hintShown：「ゆびで うごかせるよ」を出したか（セッションで1回）。

import type { Vec } from '../../view/panView.ts'

export const mapMemory: { readonly centers: Map<string, Vec>; hintShown: boolean } = {
  centers: new Map(),
  hintShown: false,
}
