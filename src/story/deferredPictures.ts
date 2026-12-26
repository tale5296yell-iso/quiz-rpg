import type { MonsterPortrait } from '../ui/view/artView.ts'
import castleStrike from './assets/castle/k3.webp'
import amatsubasa from './assets/talk-amatsubasa.webp'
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

// 会話専用の絵だけを章の先読み対象に加える。
const files: Record<keyof typeof talkPictures, Omit<MonsterPortrait, 'aspect'>> = {
  amatsubasa: { url: amatsubasa },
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
