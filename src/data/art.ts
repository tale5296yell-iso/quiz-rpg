// 絵のファイルの名前の決まり（M8 の D3）。純粋関数。
// 加工した絵は src/assets/art/<種類>/<名前>.webp に置く。名前は拡張子を除いた「種類/名前」（例 "monsters/kinokon-blink"）。
// 絵の組が持つファイルは、art.json の座標から決まる：
//   いつも <組>、eyes があれば <組>-blink、arms があれば <組>-noarms（土台）、defeated なら <組>-defeated

import type { ArtSet } from './schema.ts'

export type ArtSetFiles = {
  /** 元の絵（腕があるときは、腕の切り抜きに使う） */
  readonly full: string
  /** 待機中に出す土台（腕があれば腕のない版、なければ full と同じ） */
  readonly base: string
  readonly blink: string | null
  readonly noarms: string | null
  readonly defeated: string | null
}

export const MONSTER_ART_DIR = 'monsters'
export const BACKDROP_ART_DIR = 'backdrops'

/** 絵の組のファイルの名前 */
export function artSetFiles(name: string, set: ArtSet): ArtSetFiles {
  const at = (suffix: string) => `${MONSTER_ART_DIR}/${name}${suffix}`
  const noarms = set.arms !== undefined ? at('-noarms') : null
  return {
    full: at(''),
    base: noarms ?? at(''),
    blink: set.eyes !== undefined ? at('-blink') : null,
    noarms,
    defeated: set.defeated === true ? at('-defeated') : null,
  }
}

/** 絵の組が持つファイルの名前の一覧（重なりなし） */
export function artSetFileList(name: string, set: ArtSet): string[] {
  const files = artSetFiles(name, set)
  return [
    ...new Set(
      [files.full, files.base, files.blink, files.noarms, files.defeated].filter(
        (f): f is string => f !== null,
      ),
    ),
  ]
}

/** 背景のファイルの名前 */
export function backdropFile(name: string): string {
  return `${BACKDROP_ART_DIR}/${name}`
}

/**
 * 地図のタイルのファイル（M14 の D3）。いちばん大きい幅は <名前>、ほかは <名前>@<幅>。
 * widths は大きい順（スキーマが確かめる）
 */
export function mapTileFiles(
  name: string,
  widths: readonly number[],
): { readonly width: number; readonly file: string }[] {
  return widths.map((width, i) => ({
    width,
    file: i === 0 ? backdropFile(name) : backdropFile(`${name}@${width}`),
  }))
}

/** ファイルのパス（src/assets/art からの相対、/ 区切り）から名前を作る。webp でなければ null */
export function artNameFromPath(path: string): string | null {
  const normalized = path.replace(/\\/g, '/')
  const match =
    normalized.match(/(?:^|\/)assets\/art\/(.+)\.webp$/u) ?? normalized.match(/^(.+)\.webp$/u)
  return match?.[1] ?? null
}
