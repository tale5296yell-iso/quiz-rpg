// 物語の場面を、いつ・どれを出すかの判断（M22 の D3）。純粋関数。文は持たない（文があるかは has で受け取る）。
// 共通の決まり：印（tutorial.seenTips の story:…）がなければ出し、見終わったときに印を付ける。

import type { AreaRecord, Save } from '../../data/saveSchema.ts'
import type { Area } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { type ActionBody, step } from '../../game/run.ts'
import { isLastStage, lastStageIndex, stageAt, stageNumber } from '../../game/stages.ts'

export type StoryScene =
  | { readonly kind: 'prologue' }
  | { readonly kind: 'entry'; readonly areaId: string }
  | { readonly kind: 'road'; readonly areaId: string; readonly stageIndex: number }
  | {
      readonly kind: 'tutorial'
      readonly areaId: string
      readonly part: 'before' | 'after' | 'again'
    }
  /** ぬしの前。first なら全文、でなければ短い会話（負けた後と、cleared：勝った後の遊び直しで文が違う） */
  | {
      readonly kind: 'boss'
      readonly areaId: string
      readonly first: boolean
      readonly cleared?: boolean
      /** 城の再戦会話は、保存済みのクリア回数で選ぶ。 */
      readonly clears?: number
      /** 初戦の前に手紙を読んで中断した。再開は手紙を閉じたところから */
      readonly afterLetter?: true
    }
  /** E ぬしに勝った直後（ぬしの部屋で、本人が「まいった！」から技の話まで。はじめてのクリアだけ。この後にクリアの画面） */
  | { readonly kind: 'won'; readonly areaId: string }
  /** 笛の星が光っているのに気づく会話（笛を思い出す窓の前。笛を吹くまでは、開くたびに出る） */
  | { readonly kind: 'whistle' }
  /** 章の終わり（ぬしに勝って、地図へ戻る前）。ここで手紙を渡されて読む */
  | { readonly kind: 'ending'; readonly areaId: string }

/** その場面の文があるか（StoryUi.has） */
export type HasScene = (scene: StoryScene) => boolean

export const PROLOGUE_TIP = 'story:prologue'
/** 玄関から始まる旧版と同じ絵もあるので、途中位置だけ分ける。読了印は共通。 */
export const prologueArtTip = (art: string) => `story:prologue:window:at:${art}`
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
  if (scene.kind === 'boss' && !scene.first)
    return `story:${scene.areaId}:boss:${scene.cleared === true ? 'cleared' : 'again'}`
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

/**
 * ぬしとの初めての話が夜まで続いた後か（その勝負に勝つまで、部屋を夜のままにする）。
 * もう勝っている ぬしと戦い直すときは、いつもの部屋
 */
export function afterBossTalk(save: Save, areaId: string): boolean {
  const cleared = save.progress.clearedAreaIds.includes(areaId)
  const justCleared = save.events.some((e) => e.type === 'areaCleared' && e.firstClear)
  return save.tutorial.seenTips.includes(bossTip(areaId)) && (!cleared || justCleared)
}

/** A エリアの入り口（ステージ一覧を開いたとき、まだ遊んでいないエリアなら） */
export function entryScene(save: Save, areaId: string, has: HasScene): StoryScene | null {
  if (areaId === 'castle' && save.progress.clearedAreaIds.includes(areaId)) return null
  const scene: StoryScene = { kind: 'entry', areaId }
  if (save.records[areaId] !== undefined || seen(save, scene) || !has(scene)) return null
  return scene
}

// 物語が入る前に勝っていたエリアでは章末を省いて手紙だけを渡す。
// 城の結末は例外。物語を読み込めなかったときも、復旧したら三問から読めるようにする。
function skipEnding(save: Save, areaId: string): boolean {
  return areaId !== 'castle' && !save.tutorial.seenTips.includes(bossTip(areaId))
}

/** 地図を開いたとき、クリアしたエリアの未読の章末を出す。途中で閉じても次に再開できる。 */
export function endingScene(
  save: Save,
  has: HasScene,
  paused: readonly string[] = [],
): StoryScene | null {
  for (const areaId of save.progress.clearedAreaIds) {
    if (paused.includes(areaId)) continue
    const scene: StoryScene = { kind: 'ending', areaId }
    if (!skipEnding(save, areaId) && !seen(save, scene) && has(scene)) return scene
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

/** 道中で話すモンスター（baseId）。だれも話さない・仲間と話すだけなら null */
export type TalkerOf = (areaId: string, stageIndex: number) => string | null

type StageRef = { readonly areaId: string; readonly stageIndex: number }

/** B 道中：そのステージの、まだ見ていない場面（もう遊んだステージなら null） */
function roadScene(
  save: Save,
  target: StageRef | null,
  ctx: GameContext,
  has: HasScene,
): StoryScene | null {
  if (target === null) return null
  if (target.areaId === 'castle' && save.progress.clearedAreaIds.includes(target.areaId))
    return null
  const area = ctx.index.areaById.get(target.areaId)
  if (area === undefined || target.stageIndex > lastStageIndex(area)) return null
  const scene: StoryScene = { kind: 'road', ...target }
  if (stagePlayed(save.records[area.id], area, target.stageIndex)) return null
  return !seen(save, scene) && has(scene) ? scene : null
}

// 会話を挟まない追加面。初回の出会いは道の絵に対応させ、話者や既読印は作らない。
const firstOnTrail = new Map([
  ['forest-field-steps', 'shibukichi'],
  ['cave-field-5', 'kinchapo'],
  ['ruins-field-6', 'shikigame'],
  ['fruit-field-6', 'mitsujiro'],
  ['snow-field-5', 'kanjiro'],
  ['snow-field-8', 'yukemaru'],
  ['festival-field-5', 'hatahari'],
  ['festival-field-8', 'akarisabi'],
  ['factory-field-6', 'kantsutsuki'],
  ['factory-field-8', 'furikochi'],
  ['observatory-field-6', 'hoshimonga'],
  ['observatory-field-7', 'tsukikujira'],
  ['library-field-5', 'mahorou'],
  ['library-field-7', 'fudeimori'],
  ['volcano-field-6', 'namiuroko'],
  ['volcano-field-8', 'akatosaka'],
  ['seatemple-field-5', 'yuragon'],
  ['seatemple-field-8', 'mobakajiki'],
  ['toyland-field-6', 'kurumimi'],
  ['toyland-field-8', 'achibashi'],
])

/** ステージを始めるとき、初回の相手を指定する。話す相手がいる面では既読後は通常の抽選に戻す。 */
export function withTalker(
  save: Save,
  bodies: readonly ActionBody[],
  ctx: GameContext,
  has: HasScene,
  talkerOf: TalkerOf,
): readonly ActionBody[] {
  const target = startTarget(save, bodies)
  if (target === null) return bodies
  const area = ctx.index.areaById.get(target.areaId)
  if (area === undefined || stagePlayed(save.records[area.id], area, target.stageIndex))
    return bodies
  const field = stageAt(area, target.stageIndex)?.fields?.[0]
  const debut = field === undefined ? undefined : firstOnTrail.get(field)
  if (debut === undefined && roadScene(save, target, ctx, has) === null) return bodies
  const who = debut ?? talkerOf(target.areaId, target.stageIndex)
  const firstZako = stageAtIds(area, target.stageIndex).find(
    (id) => ctx.index.monsterById.get(id)?.baseId === who,
  )
  if (who === null || firstZako === undefined) return bodies
  return bodies.map((body) =>
    body.type === 'startStage' || body.type === 'nextStage' || body.type === 'restartStage'
      ? { ...body, firstZako }
      : body,
  )
}

/**
 * 道中の場面は、どれも知恵比べに勝って、次の相手へ進む行動（next）の直前に出す（いその指摘 2026-12-14）。なければ null。
 * 話すモンスターが決まっていれば、その子に勝った後だけ
 * 勝ったまとめを見ているだけ・まだ勝負の途中なら、進まないので出さない
 */
export function roadAfter(
  save: Save,
  bodies: readonly ActionBody[],
  ctx: GameContext,
  has: HasScene,
  talkerOf: TalkerOf,
): StoryScene | null {
  // 城では「勝負してください」と言ってから番人との知恵比べに入る。
  const target = startTarget(save, bodies)
  if (target?.areaId === 'castle') return roadScene(save, target, ctx, has)
  const { run } = save
  if (run?.areaId === 'castle') return null
  const index = run === null ? null : stageNumber(run)
  if (run === null || run.battle === null || index === null || run.battle.isBoss) return null
  if (!bodies.every((b) => b.type === 'next')) return null
  const who = talkerOf(run.areaId, index)
  if (who !== null && ctx.index.monsterById.get(run.battle.monsterId)?.baseId !== who) return null
  const after = bodies.reduce((now, body) => step(now, { ...body, seq: now.eventSeq }, ctx), save)
  if (after.run === null || after.run.battle !== null) return null
  return roadScene(save, { areaId: run.areaId, stageIndex: index }, ctx, has)
}

const stageAtIds = (area: Area | undefined, index: number): readonly string[] =>
  area === undefined ? [] : (stageAt(area, index)?.monsterIds ?? [])

function startTarget(save: Save, bodies: readonly ActionBody[]): StageRef | null {
  for (const body of bodies) {
    if (body.type === 'startStage') return { areaId: body.areaId, stageIndex: body.stageIndex }
    if (body.type === 'nextStage' || body.type === 'restartStage') {
      const run = save.run
      const index = run === null ? null : stageNumber(run)
      if (run === null || index === null) return null
      return { areaId: run.areaId, stageIndex: body.type === 'nextStage' ? index + 1 : index }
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
      const cleared = save.progress.clearedAreaIds.includes(areaId)
      if (areaId === 'castle' && cleared)
        return { ...first, first: false, cleared, clears: save.records[areaId]?.clears ?? 1 }
      if (seen(save, first) || cleared) return { ...first, first: false, cleared }
      return areaId === 'skytemple' && save.tutorial.seenTips.includes(letterTip(areaId))
        ? { ...first, afterLetter: true }
        : first
    }
  }
  return null
}

/** 初勝利の答え合わせ。城だけは、続く会話で立ち絵から手元の一枚絵に移る。 */
export function firstCastleWin(save: Save | null): boolean {
  if (save === null) return false
  const run = save.run
  const battle = run?.battle
  return (
    run?.areaId === 'castle' &&
    battle?.isBoss === true &&
    battle.phase === 'result' &&
    battle.enemyHp === 0 &&
    !save.progress.clearedAreaIds.includes('castle')
  )
}

/**
 * 受け取った手紙（章の順）。渡される前の手紙は並べない。13章は初戦前の手紙を閉じた時、他は章の終わりに letterTip が付く。
 * 章の終わりを省くエリアの手紙は、はじめから並べる
 */
export function receivedLetters(
  save: Save,
  ctx: GameContext,
  hasLetter: (areaId: string) => boolean,
): readonly { readonly areaId: string; readonly unread: boolean }[] {
  const tips = save.tutorial.seenTips
  return ctx.content.areas.flatMap(({ id }) =>
    hasLetter(id) &&
    (tips.includes(letterTip(id)) ||
      (save.progress.clearedAreaIds.includes(id) && skipEnding(save, id)))
      ? [{ areaId: id, unread: !tips.includes(letterTip(id)) }]
      : [],
  )
}

/**
 * プロローグの終わりから地図へ（ミリ秒）。hold：霧が晴れて、地図のいちばん上を見せる間。glide：世界を見下ろしながら下りる間。
 * name：はじまりの土地の名前を見せる間
 */
export const ARRIVAL_MS = { hold: 2400, glide: 7200, name: 3400 } as const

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
