// 物語の場面を、いつ・どれを出すかの判断（M22 の D3）。純粋関数。文は持たない（文があるかは has で受け取る）。
// 共通の決まり：印（tutorial.seenTips の story:…）がなければ出し、見終わったときに印を付ける。

import type { AreaRecord, Save } from '../../data/saveSchema.ts'
import type { Area } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import type { ActionBody } from '../../game/run.ts'
import { isLastStage, lastStageIndex, stageNumber } from '../../game/stages.ts'

export type StoryScene =
  | { readonly kind: 'prologue' }
  | { readonly kind: 'entry'; readonly areaId: string }
  | { readonly kind: 'road'; readonly areaId: string; readonly stageIndex: number }
  | {
      readonly kind: 'tutorial'
      readonly areaId: string
      readonly part: 'before' | 'after' | 'again'
    }
  /** ぬしの前。first なら全文と手紙、でなければ短い1窓 */
  | { readonly kind: 'boss'; readonly areaId: string; readonly first: boolean }
  /** E ぬしに勝った直後（ぬしの部屋で、本人が「まいった！」から技の話まで。はじめてのクリアだけ。この後にクリアの画面） */
  | { readonly kind: 'won'; readonly areaId: string }
  /** 笛の星が光っているのに気づく会話（笛を思い出す窓の前。笛を吹くまでは、開くたびに出る） */
  | { readonly kind: 'whistle' }
  /** 章の終わり（ぬしに勝って、地図へ戻る前） */
  | { readonly kind: 'ending'; readonly areaId: string }

/** その場面の文があるか（StoryUi.has） */
export type HasScene = (scene: StoryScene) => boolean

export const PROLOGUE_TIP = 'story:prologue'
/** プロローグで、その絵まで見た印（途中でアプリを閉じても、見ていた絵のはじめから読めるように） */
export const prologueArtTip = (art: string) => `story:prologue:at:${art}`
export const letterTip = (areaId: string) => `story:${areaId}:letter`
const bossTip = (areaId: string) => `story:${areaId}:boss`

/** 見終わったときに付ける印（その場だけの場面は null。storySeenKey で1回にする） */
export function sceneTip(scene: StoryScene): string | null {
  switch (scene.kind) {
    case 'prologue':
      return PROLOGUE_TIP
    case 'entry':
      return `story:${scene.areaId}:entry`
    case 'road':
      return `story:${scene.areaId}:road:${scene.stageIndex}`
    case 'boss':
      return scene.first ? bossTip(scene.areaId) : null
    case 'ending':
      return `story:${scene.areaId}:ending`
    case 'tutorial':
    case 'won':
    case 'whistle':
      return null
  }
}

/** 場面の名前（入力止めの場面の名前に足す。開いていなければ「-」） */
export function sceneId(scene: StoryScene | null): string {
  if (scene === null) return '-'
  if (scene.kind === 'tutorial') return `tutorial:${scene.part}`
  if (scene.kind === 'boss' && !scene.first) return `story:${scene.areaId}:boss:again`
  if (scene.kind === 'won') return `story:${scene.areaId}:won`
  return sceneTip(scene) ?? scene.kind
}

const seen = (save: Save, scene: StoryScene): boolean => {
  const tip = sceneTip(scene)
  return tip !== null && save.tutorial.seenTips.includes(tip)
}

/** プロローグ（地図を開いたとき、まだ見ていなければ） */
export function prologueScene(save: Save, has: HasScene): StoryScene | null {
  const scene: StoryScene = { kind: 'prologue' }
  return !seen(save, scene) && has(scene) ? scene : null
}

/** A エリアの入り口（ステージ一覧を開いたとき、まだ遊んでいないエリアなら） */
export function entryScene(save: Save, areaId: string, has: HasScene): StoryScene | null {
  const scene: StoryScene = { kind: 'entry', areaId }
  if (save.records[areaId] !== undefined || seen(save, scene) || !has(scene)) return null
  return scene
}

/**
 * 章の終わり（地図へ戻ったとき）。ぬしの前の物語を見て、勝ったエリアで、まだ見ていなければ出す。
 * 見終わる前にアプリを閉じても、次に地図を開いたときに出る。物語の前に勝っていたエリアでは出さない
 */
export function endingScene(save: Save, has: HasScene): StoryScene | null {
  for (const areaId of save.progress.clearedAreaIds) {
    const scene: StoryScene = { kind: 'ending', areaId }
    if (save.tutorial.seenTips.includes(bossTip(areaId)) && !seen(save, scene) && has(scene))
      return scene
  }
  return null
}

/** そのステージの記録があるか（ぬしのステージの記録は boss の枠） */
function stagePlayed(record: AreaRecord | undefined, area: Area, index: number): boolean {
  if (record === undefined) return false
  return isLastStage(area, index)
    ? record.boss !== null || record.clears > 0
    : record.stages[String(index)] !== undefined
}

/**
 * B 道中：ステージを始める行動（startStage・nextStage）の直前に出す場面。なければ null。
 * startStage は [exit, startStage] の2つ目に来ることもあるので、並びを全部見る
 */
export function roadBefore(
  save: Save,
  bodies: readonly ActionBody[],
  ctx: GameContext,
  has: HasScene,
): StoryScene | null {
  const target = startTarget(save, bodies)
  if (target === null) return null
  const area = ctx.index.areaById.get(target.areaId)
  if (area === undefined || target.stageIndex > lastStageIndex(area)) return null
  const scene: StoryScene = { kind: 'road', ...target }
  if (stagePlayed(save.records[area.id], area, target.stageIndex)) return null
  return !seen(save, scene) && has(scene) ? scene : null
}

function startTarget(
  save: Save,
  bodies: readonly ActionBody[],
): { areaId: string; stageIndex: number } | null {
  for (const body of bodies) {
    if (body.type === 'startStage') return { areaId: body.areaId, stageIndex: body.stageIndex }
    if (body.type === 'nextStage') {
      const run = save.run
      const index = run === null ? null : stageNumber(run)
      return run === null || index === null ? null : { areaId: run.areaId, stageIndex: index + 1 }
    }
  }
  return null
}

/**
 * 戦闘の間に出す場面（D ぬしの前・E ぬしに勝った直後・キノコンの前と後）。直前の出来事から決める（演出の再生が終わってから呼ぶ）。
 * seenKey は見終えた演出の key（storySeenKey）。今の key と同じなら、もう出さない
 */
export function battleScene(
  save: Save,
  key: string,
  seenKey: string | null,
  has: HasScene,
): StoryScene | null {
  const run = save.run
  if (run === null || seenKey === key) return null
  const scene = battleSceneOf(save, run.areaId)
  return scene !== null && has(scene) ? scene : null
}

function battleSceneOf(save: Save, areaId: string): StoryScene | null {
  for (const event of save.events) {
    if (event.type === 'companionJoined') return { kind: 'tutorial', areaId, part: 'after' }
    if (event.type === 'areaCleared') return event.firstClear ? { kind: 'won', areaId } : null
    if (event.type !== 'battleStart') continue
    if (event.isTutorial) {
      const joined = save.progress.companions.some((c) => c.id === event.monsterId)
      return { kind: 'tutorial', areaId, part: joined ? 'again' : 'before' }
    }
    if (event.isBoss) {
      const first: StoryScene = { kind: 'boss', areaId, first: true }
      return {
        ...first,
        first: !seen(save, first) && !save.progress.clearedAreaIds.includes(areaId),
      }
    }
  }
  return null
}

/** 受け取った手紙（章の順）。渡される前の手紙は並べない */
export function receivedLetters(
  save: Save,
  ctx: GameContext,
  hasLetter: (areaId: string) => boolean,
): readonly { readonly areaId: string; readonly unread: boolean }[] {
  const tips = save.tutorial.seenTips
  return ctx.content.areas.flatMap(({ id }) =>
    hasLetter(id) && (tips.includes(bossTip(id)) || save.progress.clearedAreaIds.includes(id))
      ? [{ areaId: id, unread: !tips.includes(letterTip(id)) }]
      : [],
  )
}

/**
 * プロローグの終わりから地図へ（ミリ秒）。hold：霧が晴れて、地図のいちばん上を見せる間。glide：世界を見下ろしながら下りる間。
 * name：はじまりの土地の名前を見せる間
 */
export const ARRIVAL_MS = { hold: 1600, glide: 5600, name: 2000 } as const

/** 地図の上に出すもの。上から順に、最初の1つだけを出す（D3） */
export type MapTop = 'prologue' | 'ending' | 'gift' | 'cleared' | 'areaOpen' | 'training'
const MAP_TOP_ORDER: readonly MapTop[] = [
  'prologue',
  'ending',
  'gift',
  'cleared',
  'areaOpen',
  'training',
]

export function mapTop(ready: Readonly<Partial<Record<MapTop, boolean>>>): MapTop | null {
  return MAP_TOP_ORDER.find((k) => ready[k] === true) ?? null
}
