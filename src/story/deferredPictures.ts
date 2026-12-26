import castleStrike from './assets/castle/k3.webp'
import { images } from './castleImages.ts'
import { castlePictures, chapterPictures } from './pictureGroups.ts'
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

export const storyPictures: Readonly<Record<string, readonly string[]>> = byArea
