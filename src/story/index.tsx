// 物語の部品と文（M22）。物語を入れた版（pnpm dev:story・build:story）でだけ、App が動的 import で読む（D1）。

import './story.css'
import { toPlainText } from '../data/furigana.ts'
import type { DisplayMode } from '../game/types.ts'
import { fill } from '../text/entry.ts'
import { STORY_CHAPTERS, STORY_LABEL, STORY_WHISTLE, type StoryLine } from '../text/story.ts'
import { STORY_ZUKAN } from '../text/storyZukan.ts'
import { MonsterFace } from '../ui/components/MonsterFace.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { Window } from '../ui/components/Window.tsx'
import type { StoryUi } from '../ui/story/types.ts'
import { storyText } from './glue.ts'
import { LetterBook } from './LetterBook.tsx'
import { MapArrival } from './MapArrival.tsx'
import { Scene } from './Scene.tsx'
import { sceneSteps } from './sceneSteps.ts'
import { WhistleStar } from './WhistleStar.tsx'

/** 名前の札。地の文は付けない */
function AfterName({ name, mode }: { readonly name: string | null; readonly mode: DisplayMode }) {
  return name === null ? null : (
    <span className="st-name">
      <Ruby text={name} mode={mode} />
    </span>
  )
}

export const storyUi: StoryUi = {
  has: (scene) => sceneSteps(scene).length > 0,
  hasLetter: (areaId) => STORY_CHAPTERS[areaId] !== undefined,
  Scene,
  MapArrival,
  LetterBook,
  WhistleStar,
  giftText: { title: STORY_WHISTLE.giftTitle, line: STORY_WHISTLE.giftLine },
  firstGuide: (full, need) =>
    full ? STORY_WHISTLE.guideFull : fill(STORY_WHISTLE.guideNeed, { n: need }),
  afterBoss: (area, boss, mode, art) => {
    const nameOf = (who: StoryLine['who']) =>
      who === 'iso' ? STORY_LABEL.iso : who === boss.baseId ? boss.name : null
    return (STORY_CHAPTERS[area.id]?.after ?? []).map(({ who, text }) => (
      <div key={text} className="st-after">
        <span className="st-after-face">
          <MonsterFace art={boss.art} catalog={art} label={toPlainText(boss.name)} />
        </span>
        <Window className="st-win st-after-win">
          <AfterName name={nameOf(who)} mode={mode} />
          <p className="st-text ruby-lines">
            <Ruby text={storyText(text, mode)} mode={mode} />
          </p>
        </Window>
      </div>
    ))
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
