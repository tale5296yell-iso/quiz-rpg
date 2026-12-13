// 絵のどこへ寄るか（M22。いその指摘 2026-12-14：1枚の絵のまま文が続くと、ゲームをしている感じが薄い）。純粋関数。
// 寄るのは、その窓で人が差し出す・指さす・見つめている1つの物だけ。名前が出ただけの物・景色の紹介・気持ちには寄らない
// （いその指摘 2026-12-14：「多用しすぎるのも違和感」「説明してる対象に寄るのは自然」）。続けて寄るときは、全体に戻さず、
// 同じ倍率で横や縦に動かす。
// [倍率, 横, 縦]：横・縦は、寄っても動かない点（画面の左上が 0・0、右下が 100・100）。0〜100 なら、絵の端は見えない。
// 位置は縦長の画面（393×852）で、会話の窓より上に見せたい物が来るように決めた。

import type { StoryView } from '../text/story.ts'

type Spot = readonly [scale: number, x: number, y: number]

export const STORY_VIEWS: Readonly<Record<StoryView, Spot>> = {
  whole: [1, 50, 50],
  // 家の部屋：窓
  window: [1.9, 88, 8],
  // 地図：海と砂漠・いちばん上の雲・下の小さな家
  mapSea: [1.8, 100, 46],
  mapTop: [1.8, 50, 10],
  mapHome: [1.8, 35, 85],
  // 春の朝：曲がり角のお父さん
  springFather: [1.6, 74, 42],
  // メモ：2行目の「まってる」
  memoWait: [1.36, 45, 62],
  // 贈り物：帽子・笛・図鑑
  giftHat: [1.9, 0, 60],
  giftWhistle: [1.9, 88, 84],
  giftBook: [1.9, 100, 100],
  // 見送り：戸口
  near: [1.7, 43, 28],
  // 丘：足もと・空・てっぺん
  low: [1.3, 50, 98],
  sky: [1.3, 50, 2],
  hillTop: [1.5, 50, 15],
  // 母の背中
  sewingNear: [1.4, 50, 45],
  // 砂漠の夜：二つの星
  desertStar: [1.6, 100, 24],
}

/** 絵にかける transform。どの寄りも同じ形にして、間をなめらかに動かす */
export function viewTransform(view: StoryView): string {
  const [scale, x, y] = STORY_VIEWS[view]
  const shift = (at: number) => Math.round(((at - 50) * (1 - scale) * 100) / scale) / 100
  return `scale(${scale}) translate(${shift(x)}%, ${shift(y)}%)`
}
