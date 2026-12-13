// 物語の1枚絵（M22 の D6）。絵は src/story/assets/ に置く（src/assets/art/ に置くと本番に入る）。
// 届くまでは url を null にして、代わりの絵（stand：届いている物語の絵など）で出す。
// 絵が届いたら：content/art/manifest.json の story に足して `pnpm art <名前>` → ここで import して url に入れる。

import type { StoryArt } from '../text/story.ts'
import p1 from './assets/prologue-1.webp'
import p2 from './assets/prologue-2.webp'
import p3 from './assets/prologue-3.webp'
import p4 from './assets/prologue-4.webp'
import p5 from './assets/prologue-5.webp'
import campfire from './assets/story-campfire.webp'
import desertNight from './assets/story-desert-night.webp'
import hill from './assets/story-hill.webp'
import mapNight from './assets/story-map-night.webp'
import sewing from './assets/story-sewing.webp'
import spring from './assets/story-spring.webp'
import sunrise from './assets/story-sunrise.webp'

export type StoryPicture = {
  readonly url: string | null
  /** 絵が届くまでの代わり */
  readonly stand?: string
  /** 代わりの絵を夜の色にする */
  readonly night?: boolean
  /** 縦長の画面で左右が切れるとき、どこを残すか（object-position の横。0% が左端。なければ真ん中） */
  readonly focusX?: string
  /** 背の低い画面で上下が切れるとき、どこを残すか（縦。100% が下端。なければ真ん中） */
  readonly focusY?: string
}

export const STORY_ART: Readonly<Record<StoryArt, StoryPicture>> = {
  home: { url: p1 },
  // 左のランプの火を残す
  mapNight: { url: mapNight, focusX: '38%' },
  springMorning: { url: spring },
  birthday: { url: p2 },
  memo: { url: p3 },
  // 左の帽子のつばと羽根を残す
  gift: { url: p4, focusX: '22%' },
  // 右のランプを残す
  sewing: { url: sewing, focusX: '58%' },
  leave: { url: p5 },
  hill: { url: hill },
  // 背の低い画面で、たき火が会話の窓に隠れないように
  campfire: { url: campfire, focusY: '100%' },
  // 夜明け前：絵はなく、暗い画面の細い線が、窓ごとに明るくなる（Scene の Daybreak）
  dawn: { url: null },
  sunrise: { url: sunrise },
  // 左のコブコブの体を残す
  desertNight: { url: desertNight, focusX: '0%' },
}
