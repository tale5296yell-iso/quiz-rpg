// 絵のどこへ寄るか（M22。いその指摘 2026-12-14：1枚の絵のまま文が続くと、ゲームをしている感じが薄い）。純粋関数。
// [倍率, 横, 縦]：横・縦は、寄っても動かない点（画面の左上が 0・0、右下が 100・100）。0〜100 なら、絵の端は見えない。
// 位置は縦長の画面（393×852）で、会話の窓より上に見せたい物が来るように決めた。

import type { StoryView } from '../text/story.ts'

type Spot = readonly [scale: number, x: number, y: number]

export const STORY_VIEWS: Readonly<Record<StoryView, Spot>> = {
  whole: [1, 50, 50],
  // 家の部屋：窓・三つ目の椅子・壁の帽子
  window: [1.9, 88, 8],
  chair: [1.6, 0, 80],
  hat: [1.8, 0, 35],
  // 地図：海と砂漠・いちばん上の雲・お父さんの手・下の小さな家
  mapSea: [1.8, 100, 46],
  mapTop: [1.8, 50, 10],
  mapHand: [1.5, 90, 4],
  mapHome: [1.9, 13, 72],
  // 春の朝：曲がり角のお父さん
  springFather: [1.6, 74, 42],
  // メモ：2行（1行目が切れない所まで）
  memoNear: [1.2, 45, 70],
  memoWait: [1.36, 45, 62],
  // 贈り物：お母さんの顔・帽子・笛・図鑑・空の帽子掛け
  giftFace: [1.6, 77, 14],
  giftHat: [1.7, 0, 67],
  giftWhistle: [1.9, 88, 84],
  giftBook: [1.8, 100, 100],
  giftHook: [1.8, 0, 13],
  // 見送り：戸口
  near: [1.7, 43, 28],
  // 丘：海・砂の土地と雪の山・雲・てっぺん
  low: [1.3, 50, 98],
  sky: [1.3, 50, 2],
  hillSea: [1.5, 100, 88],
  hillFar: [1.5, 30, 75],
  hillCloud: [1.5, 50, 52],
  hillTop: [1.5, 50, 15],
  // 母の背中
  sewingNear: [1.4, 50, 45],
  // たき火：クマゴン
  fireBear: [1.5, 10, 84],
  // 砂漠の夜：コブコブの顔・二つの星
  desertFace: [1.5, 38, 47],
  desertStar: [1.6, 100, 24],
}

/** 絵にかける transform。どの寄りも同じ形にして、間をなめらかに動かす */
export function viewTransform(view: StoryView): string {
  const [scale, x, y] = STORY_VIEWS[view]
  const shift = (at: number) => Math.round(((at - 50) * (1 - scale) * 100) / scale) / 100
  return `scale(${scale}) translate(${shift(x)}%, ${shift(y)}%)`
}
