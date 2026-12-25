// 先に保存しないモンスターの絵（M28 の前の案B。docs/plans/M28-precache.md の 4.1）。純粋関数。
// 森（最初のエリア）より後のエリアに出るザコ・ぬし・レア・チュートリアルの子の絵の組から、
// 最初のエリアに出る子の絵の組と、修行の子の絵の組（どのエリアでも全部）を引いた物。
// アプリの中（戦闘の写し・先読み）とビルド（scripts/lib/pwa-files.ts。PR 2b）の両方が同じ関数を使う。
// ここは areas と monsters と art.json（ArtCatalog）だけを受け取る（import.meta.glob を通さない。ビルドからも呼べる）。

import { artSetFileList, artSetFiles } from '../../data/art.ts'
import type { Area, ArtCatalog, Monster } from '../../data/schema.ts'
import { areaMonsterIds, areaRareIds, areaTrainingIds } from '../../game/stages.ts'

/** エリアに出る子（ザコ・ぬし・レア・チュートリアル。修行の子は入れない） */
function areaAppearIds(area: Area): string[] {
  return [
    ...(area.tutorialMonsterId !== undefined ? [area.tutorialMonsterId] : []),
    ...areaMonsterIds(area),
    ...areaRareIds(area),
  ]
}

function imagesOf(
  ids: readonly string[],
  monsterById: ReadonlyMap<string, Pick<Monster, 'art'>>,
): string[] {
  return ids.flatMap((id) => {
    const image = monsterById.get(id)?.art.image
    return image === undefined ? [] : [image]
  })
}

/**
 * 先に保存しない絵の組の名前（art.json の monsters のキー。並びは名前の順）。
 * 修行の子の絵は、どのエリアの修行でも外さない（後のエリアだけの修行の子を足しても。重点レビュー2回目 P3）
 */
export function deferredMonsterImages(
  areas: readonly Area[],
  monsterById: ReadonlyMap<string, Pick<Monster, 'art'>>,
): string[] {
  const sorted = [...areas].sort((a, b) => a.order - b.order)
  const [first, ...rest] = sorted
  if (first === undefined) return []
  const keep = new Set([
    ...imagesOf([...areaAppearIds(first), ...areaTrainingIds(first)], monsterById),
    ...imagesOf(
      sorted.flatMap((a) => [...areaTrainingIds(a)]),
      monsterById,
    ),
  ])
  const later = new Set(imagesOf(rest.flatMap(areaAppearIds), monsterById))
  return [...later].filter((image) => !keep.has(image)).sort()
}

/**
 * 先に保存しない絵のファイルの名前（"monsters/<組>" と、art.json にある差分 "-blink"・"-noarms" だけ。絵の確認用の顔は除く）。
 * art.json に組が無い名前は入れない（ファイルが無い）
 */
export function deferredMonsterFiles(images: readonly string[], catalog: ArtCatalog): string[] {
  return images.flatMap((image) => {
    const set = catalog.monsters[image]
    return set === undefined
      ? []
      : artSetFileList(image, set).filter((file) => !file.endsWith('-defeated'))
  })
}

/** 絵の組の、通常の絵（顔を切り出す元の1枚。腕があれば腕ありの元の絵）のファイルの名前 */
export function stillFileOf(image: string, catalog: ArtCatalog): string | null {
  const set = catalog.monsters[image]
  if (set === undefined) return null
  return artSetFiles(image, set).full
}

/** 先に保存しない絵の URL の集合（ART_URLS で引けた物だけ） */
export function deferredMonsterUrls(
  areas: readonly Area[],
  monsterById: ReadonlyMap<string, Pick<Monster, 'art'>>,
  catalog: ArtCatalog,
  urls: Readonly<Record<string, string>>,
): string[] {
  return deferredMonsterFiles(deferredMonsterImages(areas, monsterById), catalog).flatMap(
    (file) => {
      const url = urls[file]
      return url === undefined ? [] : [url]
    },
  )
}
