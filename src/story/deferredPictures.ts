import type { MonsterPortrait } from '../ui/view/artView.ts'
import castleStrike from './assets/castle/k3.webp'
import amatsubasa from './assets/talk-amatsubasa.webp'
import gouen from './assets/talk-gouen.webp'
import gouenBlink from './assets/talk-gouen-blink.webp?no-inline'
import shizukazuno from './assets/talk-shizukazuno.webp'
import tamategame from './assets/talk-tamategame.webp'
import tamategameBlink from './assets/talk-tamategame-blink.webp?no-inline'
import { images } from './castleImages.ts'
import { castlePictures, chapterPictures, talkPictures } from './pictureGroups.ts'
import { STORY_ART } from './sceneArt.ts'

// 表示時と同じ URL を使う。ここで作るのは一覧だけで、絵自体を読むのは章が近づいてから。
const byArea: Record<string, string[]> = {
  ...Object.fromEntries(
    Object.entries(chapterPictures).map(([area, keys]) => [
      area,
      keys.flatMap((key) => STORY_ART[key].url ?? []),
    ]),
  ),
  castle: castlePictures.flatMap((key) => (key === 'k3' ? castleStrike : (images[key] ?? []))),
}

// 小さな閉じ目も、立ち絵と同じ章で先読みする。JSには画像を埋め込まない。
const files: Record<keyof typeof talkPictures, Omit<MonsterPortrait, 'aspect'>> = {
  amatsubasa: { url: amatsubasa },
  gouen: { url: gouen, blink: gouenBlink },
  shizukazuno: { url: shizukazuno },
  tamategame: { url: tamategame, blink: tamategameBlink },
}
const portraits = new Map<string, MonsterPortrait>()
for (const id of Object.keys(talkPictures) as (keyof typeof talkPictures)[]) {
  const pose = talkPictures[id]
  const { url, blink } = files[id]
  portraits.set(id, { url, aspect: pose.aspect, blink })
  const pictures = byArea[pose.area] ?? []
  pictures.push(url)
  if (blink !== undefined) pictures.push(blink)
  byArea[pose.area] = pictures
}

export const talkPortraits: ReadonlyMap<string, MonsterPortrait> = portraits
export const storyPictures: Readonly<Record<string, readonly string[]>> = byArea
