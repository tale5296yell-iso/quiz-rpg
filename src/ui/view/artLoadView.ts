// 先に保存しないモンスターの絵を、いつ・どの順で読み、戦闘で何を絵文字にするか（M28 の前の案B。
// docs/plans/M28-precache.md の 4.3・4.4）。純粋関数。読むこと自体は src/ui/art/（preload.ts・backdropPrefetch.ts）。

import { artSetFileList } from '../../data/art.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Area, ArtCatalog, Monster } from '../../data/schema.ts'
import { unlockedAreaIds } from '../../game/progression.ts'
import { areaMonsterIds, areaRareIds, stageNumber } from '../../game/stages.ts'
import { type ArtUrls, prefetchBackdropUrls } from './artView.ts'
import { stillFileOf } from './deferredArt.ts'

type MonsterLookup = ReadonlyMap<string, Pick<Monster, 'art'>>

/** その保存で、今つれている仲間（冒険の途中なら run.members も。こうたい は run.members だけを変えるため） */
export function activeMemberIds(save: Save): string[] {
  return [...new Set([...(save.run?.members.map((m) => m.id) ?? []), ...save.progress.party])]
}

/** 仲間の絵の組の、通常の絵（顔）と差分（目閉じなど）の URL。先に保存しない組だけ */
function splitUrls(
  ids: readonly string[],
  deferred: ReadonlySet<string>,
  monsterById: MonsterLookup,
  catalog: ArtCatalog,
  urls: ArtUrls,
): { readonly stills: string[]; readonly variants: string[] } {
  const stills: string[] = []
  const variants: string[] = []
  for (const id of ids) {
    const image = monsterById.get(id)?.art.image
    if (image === undefined || !deferred.has(image)) continue
    const set = catalog.monsters[image]
    const still = stillFileOf(image, catalog)
    if (set === undefined || still === null) continue
    for (const file of artSetFileList(image, set)) {
      const url = urls[file]
      if (url === undefined) continue
      if (file === still) stills.push(url)
      else variants.push(url)
    }
  }
  return { stills, variants }
}

export type ArtPrefetchInput = {
  /** この端末の保存の全部（家族全員） */
  readonly players: readonly Save[]
  /** 選んでいる人（だれも選んでいなければ null） */
  readonly current: Save | null
  readonly areas: readonly Area[]
  readonly monsterById: MonsterLookup
  readonly catalog: ArtCatalog
  readonly urls: ArtUrls
  /** 先に保存しない絵の組の名前（deferredMonsterImages） */
  readonly deferredImages: readonly string[]
  /** はじまりの森を除く各エリアのステージ地図と木札。物語なしの版でも使う。 */
  readonly routePictures?: Readonly<Record<string, readonly string[]>>
  readonly storyPictures?: Readonly<Record<string, readonly string[]>> | undefined
  readonly selectedAreaId?: string | null
}

/**
 * 裏で読む URL を、読む順にまるごと作る（呼ぶたびに作り直す。重点レビュー2回目 必須1）。
 * 0. 家族全員の今つれている仲間の通常の顔（だれも選んでいなくても。P2 の a）
 * 1. 選んでいる章と攻略中の章の地図・木札、挿絵、選んでいる人の顔ぶれ（通常の顔 → 差分）
 * 2. 選んでいる人の仲間全員（通常の顔 → 差分）
 * 3. 行けるエリアのうち、まだクリアしていないエリアのザコ・ぬし・レア
 * 4. クリア済みの章の地図・木札、次の章の挿絵、背景（prefetchBackdropUrls の順）、クリア済みの章の挿絵
 * 5. 遊び済みのエリアのザコ・ぬし・レア
 * 同じ URL は最初の1回だけ。0番は、だれを選んでいても先頭に残る
 */
export function artPrefetchUrls(input: ArtPrefetchInput): string[] {
  const { players, current, areas, monsterById, catalog, urls } = input
  const deferred = new Set(input.deferredImages)
  const split = (ids: readonly string[]) => splitUrls(ids, deferred, monsterById, catalog, urls)
  const family = split(players.flatMap(activeMemberIds))
  const out: string[] = [...family.stills]
  if (current !== null) {
    const party = split(activeMemberIds(current))
    const owned = split(current.progress.companions.map((c) => c.id))
    const cleared = current.progress.clearedAreaIds
    const unlocked = unlockedAreaIds(areas, cleared)
    const sorted = [...areas].sort((a, b) => a.order - b.order)
    const areaIds = (area: Area) => [...areaMonsterIds(area), ...areaRareIds(area)]
    const open = sorted.filter((a) => unlocked.includes(a.id) && !cleared.includes(a.id))
    const done = sorted.filter((a) => unlocked.includes(a.id) && cleared.includes(a.id))
    const pictures = (id: string) => input.storyPictures?.[id] ?? []
    const route = (id: string) => input.routePictures?.[id] ?? []
    const selected = input.selectedAreaId ?? current.run?.areaId ?? current.progress.lastAreaId
    // 世界地図で選べるようになったら、章を開く前に地図と木札をそろえる。
    if (selected && unlocked.includes(selected)) out.push(...route(selected))
    for (const area of open) out.push(...route(area.id))
    if (selected && unlocked.includes(selected)) out.push(...pictures(selected))
    for (const area of open) out.push(...pictures(area.id))
    out.push(...party.stills, ...party.variants, ...owned.stills, ...owned.variants)
    const openArt = split(open.flatMap(areaIds))
    out.push(...openArt.stills, ...openArt.variants)
    for (const area of done) out.push(...route(area.id))
    // 次の章だけを先取りする。たとえば闇の森を遊ぶ間に城の挿絵をそろえる。
    for (const area of open) {
      const next = sorted[sorted.indexOf(area) + 1]
      if (next) out.push(...pictures(next.id))
    }
    out.push(...prefetchBackdropUrls(areas, cleared, urls))
    for (const area of done) out.push(...pictures(area.id))
    const doneArt = split(done.flatMap(areaIds))
    out.push(...doneArt.stills, ...doneArt.variants)
  }
  return [...new Set(out)]
}

/**
 * 今の顔ぶれと控え（選んでいる人の仲間全員）の絵の URL（decode まで読む物。4.4 の P1-1）。
 * 先に保存しない組だけ（ほかは先に保存にある）
 */
export function memberDecodeUrls(
  save: Save,
  deferredImages: readonly string[],
  monsterById: MonsterLookup,
  catalog: ArtCatalog,
  urls: ArtUrls,
): string[] {
  const deferred = new Set(deferredImages)
  const ids = [...activeMemberIds(save), ...save.progress.companions.map((c) => c.id)]
  const { stills, variants } = splitUrls([...new Set(ids)], deferred, monsterById, catalog, urls)
  return [...new Set([...stills, ...variants])]
}

/**
 * 出会いを見分けるキー（4.4）。回答・被弾・交代では変わらず、次の戦闘で変わる。
 * 同じ敵との連戦は defeatedCount で分ける。戦闘でないときは null
 */
export function encounterKey(save: Save): string | null {
  const run = save.run
  if (run === null || run.battle === null) return null
  return [
    save.id,
    run.areaId,
    run.mode,
    stageNumber(run) ?? 'training',
    // ザコは勝利した時点で倒した数が増える。勝利演出の間は倒した相手の番号を保つ
    run.battle.phase === 'won' && !run.battle.isBoss ? run.defeatedCount - 1 : run.defeatedCount,
    run.battle.monsterId,
    run.battle.isBoss ? 'boss' : 'zako',
  ].join('|')
}

/**
 * 出会いの始まりの写し：この出会いの間、読めない物として扱う URL（4.4）。
 * 先に保存しない絵のうち、まだ decode できていない物と、もう失敗している物。先に保存にある絵は入れない
 */
export function encounterBlocked(
  deferredUrls: readonly string[],
  decoded: ReadonlySet<string>,
  failed: readonly string[],
): readonly string[] {
  return [...new Set([...deferredUrls.filter((u) => !decoded.has(u)), ...failed])]
}

/** 出会いの間の写しは増えるだけ（失敗した物を足す。戻さない。重点レビュー2回目 必須3） */
export function growBlocked(
  blocked: readonly string[],
  failed: readonly string[],
): readonly string[] {
  const add = failed.filter((u) => !blocked.includes(u))
  return add.length === 0 ? blocked : [...blocked, ...add]
}
