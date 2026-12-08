// 絵を画面にどう出すかの判断（M8 の D6・D7）。純粋関数。
// 絵がない・絵の組が art.json にない・URL がない・読めなかったときは、絵文字に戻る（全部の層がそろうときだけ画像にする）。

import { artSetFiles, backdropFile } from '../../data/art.ts'
import type { Area, ArtCatalog, ArtSet, Monster, MonsterArt } from '../../data/schema.ts'

export type ArtUrls = Readonly<Record<string, string>>

export type ArmView = {
  readonly side: 'l' | 'r'
  readonly pivot: readonly [number, number]
  readonly poly: readonly (readonly [number, number])[]
}

export type MonsterArtView =
  | { readonly kind: 'emoji'; readonly emoji: string }
  | {
      readonly kind: 'image'
      /** 幅÷高さ */
      readonly aspect: number
      /** 見た目の大きさ（箱に収めた大きさにかける） */
      readonly scale: number
      /** 待機中の土台（腕があれば腕のない版） */
      readonly base: string
      /** 腕を切り抜く元の絵（腕がなければ null） */
      readonly full: string | null
      readonly arms: readonly ArmView[]
      readonly blink: { readonly url: string; readonly eyes: NonNullable<ArtSet['eyes']> } | null
      /** この絵で読む URL の全部 */
      readonly urls: readonly string[]
    }

/** モンスターの絵の出し方 */
export function monsterArtView(
  art: MonsterArt,
  catalog: ArtCatalog,
  urls: ArtUrls,
  failed: readonly string[],
): MonsterArtView {
  const emoji: MonsterArtView = { kind: 'emoji', emoji: art.emoji }
  if (art.image === undefined) return emoji
  const set = catalog.monsters[art.image]
  if (set === undefined) return emoji
  const files = artSetFiles(art.image, set)
  const url = (name: string | null): string | null => {
    if (name === null) return null
    const found = urls[name]
    return found === undefined || failed.includes(found) ? null : found
  }
  const base = url(files.base)
  const full = set.arms !== undefined ? url(files.full) : null
  const blink = url(files.blink)
  if (base === null) return emoji
  if (set.arms !== undefined && full === null) return emoji
  if (set.eyes !== undefined && blink === null) return emoji
  const all = [base, full, blink].filter((u): u is string => u !== null)
  return {
    kind: 'image',
    aspect: set.aspect,
    scale: set.scale ?? 1,
    base,
    full,
    arms: set.arms ?? [],
    blink: blink !== null && set.eyes !== undefined ? { url: blink, eyes: set.eyes } : null,
    urls: [...new Set(all)],
  }
}

/** モンスターの絵で読む URL（画像で出せるときだけ） */
export function monsterArtUrls(art: MonsterArt, catalog: ArtCatalog, urls: ArtUrls): string[] {
  const view = monsterArtView(art, catalog, urls, [])
  return view.kind === 'image' ? [...view.urls] : []
}

/**
 * エリアに入ったときに先に読む URL（M8 の D7）：ザコ・ボス・チュートリアルの絵と、エリアの背景。
 * 次の敵は advance のときに乱数で決まるので、エリアの全部を読む
 */
export function areaArtUrls(
  area: Area,
  monsterById: ReadonlyMap<string, Monster>,
  catalog: ArtCatalog,
  urls: ArtUrls,
): string[] {
  const monsterIds = [
    ...(area.tutorialMonsterId !== undefined ? [area.tutorialMonsterId] : []),
    ...area.monsterIds,
    area.bossId,
  ]
  const monsterUrls = monsterIds.flatMap((id) => {
    const monster = monsterById.get(id)
    return monster === undefined ? [] : monsterArtUrls(monster.art, catalog, urls)
  })
  const backdrops = [area.art?.battle, area.art?.boss, ...(area.art?.field ?? [])]
    .filter((name): name is string => name !== undefined)
    .flatMap((name) => {
      const found = urls[backdropFile(name)]
      return found === undefined ? [] : [found]
    })
  return [...new Set([...monsterUrls, ...backdrops])]
}

/** 背景の URL（なければ null） */
export function backdropUrl(name: string | undefined, urls: ArtUrls): string | null {
  return name === undefined ? null : (urls[backdropFile(name)] ?? null)
}
