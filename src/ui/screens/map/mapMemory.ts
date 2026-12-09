// 地図の画面が離れても覚えておくもの（M14 の D5）。保存はしない（アプリを開き直したら いまここ から）。
// offsets：プレイヤーごとの地図の位置（ステージ一覧から戻ったら前の位置）。
// hintShown：「ゆびで うごかせるよ」を出したか（セッションで1回）。

import type { Vec } from '../../view/panView.ts'

export const mapMemory: { readonly offsets: Map<string, Vec>; hintShown: boolean } = {
  offsets: new Map(),
  hintShown: false,
}
