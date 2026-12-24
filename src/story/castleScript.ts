import data from '../text/castleStory.ts'
import type { StoryLetter } from '../text/story.ts'
import type { StoryScene } from '../ui/view/storyView.ts'

export const castleLetter: StoryLetter = { chapter: 16, stage: 'strong', lines: data.letter }
export const questions = data.questions
export const castleTalker = (stage: number) =>
  [
    null,
    'rappagaeru',
    'hihiban',
    'hatanoshishi',
    'mantowashi',
    'tatesai',
    'shirozou',
    'kanmurijishi',
  ][stage] ?? null
export type Page = {
  readonly id: number
  readonly art: string
  readonly who: string
  readonly text: string
  readonly scene: string
  readonly kind: 'line' | 'pause' | 'letter' | 'light' | 'end' | 'address'
  readonly question?: number
  readonly sound?: string
}
const splits: Record<number, string> = {
  337: 'ずっと',
  338: '……',
  340: 'お{父',
  342: '……',
  343: 'よかったね',
}
const questionsAt = [124, 130, 135]
const sounds: Record<number, string> = {
  275: 'together',
  276: 'call',
  287: 'owl',
  292: 'call',
  294: 'reply',
  248: 'click',
}
const pages: Page[] = []
for (const original of data.lines) {
  const { id, art, scene, text } = original
  const row = { ...original, art: id >= 367 && id <= 371 ? 'tea' : art }
  const sceneOnly = (art: string, sound?: string, kind: Page['kind'] = 'pause') => {
    pages.push({ ...row, art, sound, kind, text: '', who: '-' })
  }
  if (id === 1) sceneOnly('black', 'steps')
  if (id === 19) sceneOnly(art, 'horn')
  if (id === 79) sceneOnly('b9', 'steps')
  if (id === 106 || id === 140 || id === 328) sceneOnly(art)
  if (id === 146) {
    sceneOnly('black', 'climb')
    sceneOnly('garden')
  }
  if (id === 155 || id === 168) sceneOnly('garden')
  if (id === 219) sceneOnly('k11', 'spin')
  if (id === 247) sceneOnly('box', 'click', 'light')
  if (id === 251) sceneOnly('seal', undefined, 'address')
  if (id === 252) sceneOnly('letter', undefined, 'letter')
  if (id === 293) sceneOnly('forest', 'leaves')
  if (id === 340) sceneOnly('homeHug')
  if (id === 346) sceneOnly('hat')
  if (id === 350) sceneOnly('tea', 'cup')
  if (id === 359) sceneOnly('tea')
  if (id === 367) sceneOnly('tea')
  if (id === 372) sceneOnly('stars')
  const q = questionsAt.indexOf(id)
  const cut = splits[id]
  const at = cut ? text.indexOf(cut) : -1
  const fragments = at > 0 ? [text.slice(0, at), text.slice(at)] : [text]
  for (const fragment of fragments)
    pages.push({
      ...row,
      scene,
      text: fragment,
      kind: 'line',
      question: q >= 0 ? q : undefined,
      sound: (id >= 205 && id <= 209) || (id >= 213 && id <= 218) ? 'spin' : sounds[id],
    })
  if (id === 8) sceneOnly('b1', 'climb')
  if (id === 372) sceneOnly('stars', undefined, 'end')
}
export function castlePages(scene: StoryScene): Page[] {
  if (!('areaId' in scene) || scene.areaId !== 'castle') return []
  switch (scene.kind) {
    case 'entry':
      return pages.filter((p) => p.scene === 's16-1')
    case 'road':
      return scene.stageIndex === 0
        ? []
        : pages.filter((p) => p.scene === `s16-${scene.stageIndex + 1}`)
    case 'boss':
      return pages.filter((p) => (scene.first ? p.scene === 'duel' : p.id === 105))
    case 'won':
    case 'ending':
      return pages.filter((p) => p.id >= 106)
    default:
      return []
  }
}
