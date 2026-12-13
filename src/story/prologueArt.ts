// プロローグの紙芝居の絵（M22 の D6）。絵は src/story/assets/ に置く（src/assets/art/ に置くと本番に入る）。
// 届くまでは url を null にして、今ある絵（stand：art.json の背景の名前）で出す。
// 絵が届いたら：content/art/manifest.json の story に足して `pnpm art prologue-2` → ここで import して url に入れる。

import p1 from './assets/prologue-1.webp'
import p2 from './assets/prologue-2.webp'
import p3 from './assets/prologue-3.webp'
import p4 from './assets/prologue-4.webp'
import p5 from './assets/prologue-5.webp'

export type ProloguePicture = {
  readonly url: string | null
  readonly stand: string
  /** 縦長の画面で左右が切れるとき、どこを残すか（object-position の横。0% が左端。なければ真ん中） */
  readonly focusX?: string
}

export const PROLOGUE_ART: readonly ProloguePicture[] = [
  { url: p1, stand: 'title' },
  { url: p2, stand: 'title' },
  { url: p3, stand: 'title' },
  // 左の帽子のつばと羽根を残す
  { url: p4, stand: 'title', focusX: '22%' },
  { url: p5, stand: 'forest-field-1' },
]
