// 物語の部品と文（M22）。物語を入れた版（pnpm dev:story・build:story）でだけ、App が動的 import で読む（D1）。

import './story.css'
import { toPlainText } from '../data/furigana.ts'
import { fill } from '../text/entry.ts'
import { STORY_CHAPTERS, STORY_LABEL, STORY_WHISTLE } from '../text/story.ts'
import { STORY_ZUKAN } from '../text/storyZukan.ts'
import { MonsterFace } from '../ui/components/MonsterFace.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { Window } from '../ui/components/Window.tsx'
import type { StoryUi } from '../ui/story/types.ts'
import { glueRuby } from './glue.ts'
import { LetterBook } from './LetterBook.tsx'
import { Scene } from './Scene.tsx'
import { sceneSteps } from './sceneSteps.ts'
import { WhistleStar } from './WhistleStar.tsx'

export const storyUi: StoryUi = {
  has: (scene) => sceneSteps(scene).length > 0,
  hasLetter: (areaId) => STORY_CHAPTERS[areaId] !== undefined,
  Scene,
  LetterBook,
  WhistleStar,
  giftText: { title: STORY_WHISTLE.giftTitle, line: STORY_WHISTLE.giftLine },
  firstGuide: (full, need) =>
    full ? STORY_WHISTLE.guideFull : fill(STORY_WHISTLE.guideNeed, { n: need }),
  afterBoss: (area, boss, mode, art) => {
    const line = STORY_CHAPTERS[area.id]?.after
    if (line === undefined) return null
    return (
      <div className="st-after">
        <span className="st-after-face">
          <MonsterFace art={boss.art} catalog={art} label={toPlainText(boss.name)} />
        </span>
        <Window className="st-win st-after-win">
          <span className="st-name">
            <Ruby text={boss.name} mode={mode} />
          </span>
          <p className="st-text ruby-lines">
            <Ruby text={glueRuby(line.text)} mode={mode} />
          </p>
        </Window>
      </div>
    )
  },
  mapLine: (areaId) => STORY_CHAPTERS[areaId]?.map ?? null,
  zukanNote: (baseId) => STORY_ZUKAN[baseId] ?? null,
  labels: {
    zukanNote: STORY_LABEL.zukanNote,
    letters: STORY_LABEL.letters,
    unread: STORY_LABEL.unread,
    prologue: STORY_LABEL.prologue,
    prologueSub: STORY_LABEL.prologueSub,
  },
}
