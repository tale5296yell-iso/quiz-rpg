// ぬしの部屋の時間（シシオウの長話の間に、日が暮れて夜になる。M22）。
// いその指摘 2026-12-14「夜になった表現だと思うが、単に見づらくなっただけ」→ 暗い膜をかけるのをやめ、
// 部屋の絵を描き分けて溶かす。元の絵（ruins-lair）と同じ構図なので、上に重ねるだけでよい。

import type { StoryLight } from '../text/story.ts'
import evening from './assets/story-lair-evening.webp'
import lit from './assets/story-lair-lit.webp'
import night from './assets/story-lair-night.webp'

/** 下から順に重ねる。from の時から先、ずっと出しておく（上の絵が溶けて出る間、下の絵が抜けない） */
export const ROOM_LAYERS: readonly { readonly url: string; readonly from: StoryLight }[] = [
  { url: evening, from: 'late' },
  { url: night, from: 'dusk' },
  { url: lit, from: 'lit' },
]

const ORDER: readonly StoryLight[] = ['day', 'late', 'dusk', 'lit']

/** その時に、重ねる絵が見えているか */
export const roomShown = (from: StoryLight, now: StoryLight): boolean =>
  ORDER.indexOf(now) >= ORDER.indexOf(from)

/** 勝負の間の部屋（話が夜まで続く ぬしだけ。ほかは null で、いつもの部屋） */
export const bossRoomUrl = (areaId: string): string | null => (areaId === 'ruins' ? lit : null)
