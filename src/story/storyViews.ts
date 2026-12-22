// 絵のどこへ寄るか（M22。いその指摘 2026-12-14：1枚の絵のまま文が続くと、ゲームをしている感じが薄い）。純粋関数。
// 寄るのは、その窓で人が差し出す・指さす・見つめている1つの物だけ。名前が出ただけの物・景色の紹介・気持ちには寄らない
// （いその指摘 2026-12-14：「多用しすぎるのも違和感」「説明してる対象に寄るのは自然」）。続けて寄るときは、全体に戻さず、
// 同じ倍率で横や縦に動かす。
// [倍率, 横, 縦]：横・縦は、狙う物の真ん中（絵の左上が 0・0、右下が 100・100）。どの大きさの画面でも、狙う物が
// 会話の窓より上の真ん中に来るように計算する（画面の位置で決めると、縦横の比が違う端末でずれる。いその指摘 2026-12-14）。
// 絵の端が見えてしまう所では、端までで止める。

import type { StoryView } from '../text/story.ts'

type Spot = readonly [scale: number, x: number, y: number]
export type Box = { readonly width: number; readonly height: number }

/** 物語の1枚絵の形（横 ÷ 縦。どれも 9:16） */
const PICTURE_ASPECT = 9 / 16
/** これより横に広い画面では、絵を 9:16 の枠のまま見せる（story.css の min-aspect-ratio と同じ） */
export const WIDE_ASPECT = 3 / 4
/** 会話の窓と、その下の余白の高さ（px。絵のうち、この下は窓に隠れる） */
const TALK_HEIGHT = 205

export const STORY_VIEWS: Readonly<Record<StoryView, Spot>> = {
  whole: [1, 50, 50],
  // 地図：海と砂漠・いちばん上の雲・下の小さな家
  mapSea: [1.8, 74, 43],
  mapTop: [1.8, 50, 22],
  mapHome: [1.8, 33, 54],
  // 春の朝：曲がり角のお父さん
  springFather: [1.6, 56, 39],
  // メモ：「てっぺんで、まってる」の字（2行とも入る横の真ん中）
  // 贈り物：帽子・笛（ひもを持つ手から小鳥まで）・図鑑
  giftHat: [1.9, 27, 50],
  giftWhistle: [1.9, 58, 58],
  giftBook: [1.9, 75, 76],
  // 見送り：戸口のお母さん
  near: [1.7, 45, 41],
  // 丘：足もと・空・てっぺん
  low: [1.3, 50, 60],
  sky: [1.3, 50, 12],
  hillTop: [1.5, 50, 30],
  // 母の背中：胸に抱いた帽子
  sewingNear: [1.4, 55, 41],
  // たき火と砂漠の夜：はじめから同じ倍率で少し下寄りに見せておき、空を見る所で目線だけを上げる。静かな場面なので
  // 寄らない（いその指摘 2026-12-14「ズームは合わない。少し目線を上げるくらいに留めた方が空気感に合う」）
  fireLow: [1.12, 50, 100],
  fireUp: [1.12, 50, 0],
  desertLow: [1.12, 0, 100],
  desertUp: [1.12, 0, 0],
  // 4章：葉っぱの上の いその絵（紙の真ん中）。浜の夕暮れは、たき火・砂漠の夜と同じく寄らずに、目線だけを上げて
  // 二つの星を見る（いその指摘 2026-12-16「星に寄るカメラワークは違和感。少し見上げるくらいの動きでいい」）
  drawingPaper: [1.35, 52, 41],
  duskLow: [1.12, 60, 100],
  duskUp: [1.12, 60, 0],
  // 10章の石橋。新しい線を刻んだ後は、古い印だけの岩（左から36%まで）を外して、たもとを映す。
  bridgeFoot: [1.75, 75, 55],
}

/** 絵を見せる枠の大きさ（画面いっぱい。横に広い画面では 9:16） */
export function pictureBox(screen: Box): Box {
  return screen.width / screen.height >= WIDE_ASPECT
    ? { width: screen.height * PICTURE_ASPECT, height: screen.height }
    : screen
}

/** 絵の上の点（%）が、枠のどこ（%）に来るか。絵は枠を覆うように広げ、はみ出す分は focus の割合で切る */
function inBox(at: number, over: number, focus: number): number {
  return at * over - (over - 1) * focus
}

/**
 * 寄っても動かない点（枠の %）。狙う物がここを中心に広がって、窓より上の真ん中に来る。
 * 0〜100 に収めるので、絵の端の外は見えない
 */
export function viewAnchor(
  view: StoryView,
  screen: Box,
  focus: readonly [x: number, y: number] = [50, 50],
): readonly [x: number, y: number] {
  const [scale, x, y] = STORY_VIEWS[view]
  if (scale === 1) return [50, 50]
  const box = pictureBox(screen)
  const aspect = box.width / box.height
  const goal = [50, Math.max(20, 50 - (TALK_HEIGHT / box.height) * 50)] as const
  const spot = [
    inBox(x, Math.max(1, PICTURE_ASPECT / aspect), focus[0]),
    inBox(y, Math.max(1, aspect / PICTURE_ASPECT), focus[1]),
  ] as const
  const anchor = (i: 0 | 1) => Math.min(100, Math.max(0, (goal[i] - spot[i] * scale) / (1 - scale)))
  return [anchor(0), anchor(1)]
}

/** 絵にかける transform。どの寄りも同じ形にして、間をなめらかに動かす */
export function viewTransform(
  view: StoryView,
  screen: Box,
  focus?: readonly [x: number, y: number],
): string {
  const scale = STORY_VIEWS[view][0]
  const [x, y] = viewAnchor(view, screen, focus)
  const shift = (at: number) => Math.round(((at - 50) * (1 - scale) * 100) / scale) / 100
  return `scale(${scale}) translate(${shift(x)}%, ${shift(y)}%)`
}
