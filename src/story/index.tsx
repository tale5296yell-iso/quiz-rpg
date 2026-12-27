// 物語の部品と文（M22）。物語を入れた版（本番のビルド・pnpm dev:story・build:story）でだけ、App が動的 import で読む（D1・Q7）。

// 会話の文だけが使う、中くらいの太さ（いその決定 2026-12-14）。ほかの画面は 400 と 700（main.tsx）
// 物語の中太字は日本語と欧文をまとめて保存し、分割ファイルの重複を除く。
import '@fontsource/zen-maru-gothic/japanese-500.css'
import '@fontsource/zen-maru-gothic/latin-500.css'
import './story.css'
import { fill } from '../text/entry.ts'
import { breakSentences } from '../text/sentences.ts'
import { STORY_CHAPTERS, STORY_LABEL, STORY_WHISTLE } from '../text/story.ts'
import { STORY_ZUKAN } from '../text/storyZukan.ts'
import { prepareBgm } from '../ui/sound/player.ts'
import type { StoryUi } from '../ui/story/types.ts'
import castleStrike from './assets/castle/k3.webp'
import { castleTalker, hasStory, StoryPlayer } from './CastlePlayer.tsx'
import { storyPictures } from './deferredPictures.ts'
import { LetterBook } from './LetterBook.tsx'
import { MapArrival } from './MapArrival.tsx'
import { MapJoin } from './MapJoin.tsx'
import { bossRoomUrl } from './roomLight.ts'
import { roadTalker } from './sceneSteps.ts'
import { WhistleStar } from './WhistleStar.tsx'

export const storyUi: StoryUi = {
  castleStrike,
  storyPictures,
  prepare: () => prepareBgm('home'),
  prepareMeet: () => prepareBgm('meet'),
  has: hasStory,
  talker: (area, index) => (area === 'castle' ? castleTalker(index) : roadTalker(area, index)),
  hasLetter: (areaId) => areaId === 'castle' || STORY_CHAPTERS[areaId] !== undefined,
  Scene: StoryPlayer,
  MapArrival,
  MapJoin,
  LetterBook,
  WhistleStar,
  bossRoom: bossRoomUrl,
  giftText: { title: STORY_WHISTLE.giftTitle, line: breakSentences(STORY_WHISTLE.giftLine) },
  firstGuide: (full, need) =>
    breakSentences(full ? STORY_WHISTLE.guideFull : fill(STORY_WHISTLE.guideNeed, { n: need })),
  mapCard: (areaId) =>
    STORY_CHAPTERS[areaId] === undefined
      ? null
      : { title: STORY_LABEL.mapTitle, button: STORY_LABEL.mapButton },
  zukanNote: (baseId) => STORY_ZUKAN[baseId] ?? null,
  labels: {
    zukanNote: STORY_LABEL.zukanNote,
    letters: STORY_LABEL.letters,
    unread: STORY_LABEL.unread,
    prologue: STORY_LABEL.prologue,
    prologueSub: STORY_LABEL.prologueSub,
  },
}
