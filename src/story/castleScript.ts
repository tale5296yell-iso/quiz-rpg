import data from '../text/castleStory.ts'
import type { StoryLetter } from '../text/story.ts'
import type { StoryScene } from '../ui/view/storyView.ts'

export const castleLetter: StoryLetter = { chapter: 16, stage: 'strong', lines: data.letter }
export const questions = data.questions
// 面の会話相手と、実際に姿を見せる台本の範囲。風景を見せる前後の行は空けておく。
const guards = [
  null,
  ['rappagaeru', 9, 20],
  ['hihiban', 21, 31],
  ['hatanoshishi', 34, 39],
  ['mantowashi', 42, 45],
  ['tatesai', 48, 57],
  ['shirozou', 63, 68],
  ['kanmurijishi', 70, 78],
] as const
export const castleTalker = (stage: number) => guards[stage]?.[0] ?? null

// 再開・読み返しでも同じ位置に出す。いその返事やラッパだけの間も、相手を残す。
export function castleActor(id: number) {
  for (const guard of guards) {
    if (guard && id >= guard[1] && id <= guard[2]) return guard[0]
  }
  if (id >= 279 && id <= 284) return castleTalker(7)
  if (id >= 288 && id <= 292) return 'shizumori'
  if (id >= 295 && id <= 302) return 'shizukazuno'
  if ((id >= 304 && id <= 310) || (id >= 313 && id <= 318)) return 'kabaron'
  return null
}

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
  const { id, art, scene, text, intro } = original
  // 親子の絵を見せた後、トロピケラの返事で浜辺に戻る。
  const backdrop = art === 'drawing' && id >= 313 ? 'island' : art
  const row = { id, scene, who: original.who, text, art: id >= 367 && id <= 371 ? 'tea' : backdrop }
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
  // 姿を見せてから話し始める。再開位置は共通にし、同じ立ち絵を残す。
  if (intro) pages.push({ ...row, kind: 'line', who: '-', text: intro })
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
