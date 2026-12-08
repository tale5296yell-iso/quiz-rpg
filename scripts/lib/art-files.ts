// 加工した絵のファイルの検査（M8 の D5）。純粋関数：ファイルの一覧（名前・バイト数・WebP の大きさ）を受け取る。
// validate-content が使う。参照（monsters.json・areas.json → art.json）の検査は parseContent。

import { artSetFileList, backdropFile } from '../../src/data/art.ts'
import type { ArtCatalog } from '../../src/data/schema.ts'
import { ASPECT_TOLERANCE, MAX_IMAGE_BYTES } from './art-limits.ts'

export type ArtFile = {
  /** src/assets/art からの名前（拡張子なし。例 "monsters/kinokon-blink"） */
  readonly name: string
  readonly bytes: number
  /** WebP の頭から読んだ大きさ（読めなければ null） */
  readonly size: { readonly width: number; readonly height: number } | null
}

export type ArtFileIssues = { readonly errors: string[]; readonly warnings: string[] }

export function checkArtFiles(catalog: ArtCatalog, files: readonly ArtFile[]): ArtFileIssues {
  const errors: string[] = []
  const warnings: string[] = []
  const byName = new Map(files.map((file) => [file.name, file]))
  const used = new Set<string>()
  const where = (name: string) => `src/assets/art/${name}.webp`

  for (const [set, entry] of Object.entries(catalog.monsters)) {
    const sizes: { name: string; width: number; height: number }[] = []
    for (const name of artSetFileList(set, entry)) {
      used.add(name)
      const file = byName.get(name)
      if (file === undefined) {
        errors.push(`${where(name)}: ファイルがありません（art.json の ${set} が使います）`)
        continue
      }
      if (file.size === null) {
        errors.push(`${where(name)}: WebP として読めません`)
        continue
      }
      sizes.push({ name, ...file.size })
    }
    const first = sizes[0]
    if (first === undefined) continue
    for (const other of sizes.slice(1)) {
      if (other.width !== first.width || other.height !== first.height) {
        errors.push(
          `${where(other.name)}: 組の絵の大きさが違います（${other.width}×${other.height}。${first.name} は ${first.width}×${first.height}）`,
        )
      }
    }
    const actual = first.width / first.height
    if (Math.abs(actual - entry.aspect) / actual > ASPECT_TOLERANCE) {
      errors.push(
        `art.json monsters.${set}.aspect: ${entry.aspect} が絵（${first.width}×${first.height}＝${actual.toFixed(4)}）と合いません（pnpm art で書き直します）`,
      )
    }
  }

  for (const [name, backdrop] of Object.entries(catalog.backdrops)) {
    const file = backdropFile(name)
    used.add(file)
    const found = byName.get(file)
    if (found === undefined) {
      errors.push(`${where(file)}: ファイルがありません（art.json の背景 ${name}）`)
      continue
    }
    if (found.size === null) {
      errors.push(`${where(file)}: WebP として読めません`)
      continue
    }
    // 縦横の比（画面に合わせて置く計算に使う。M10 の D1）
    const actual = found.size.width / found.size.height
    if (Math.abs(actual - backdrop.aspect) / actual > ASPECT_TOLERANCE) {
      errors.push(
        `art.json backdrops.${name}.aspect: ${backdrop.aspect} が絵（${found.size.width}×${found.size.height}＝${actual.toFixed(4)}）と合いません（pnpm art で書き直します）`,
      )
    }
  }

  // 絵をそろえたコンテンツ（本番）には地図が要る（M10 の D1。絵のない fixtures は地図なしで、入り口を並べた形で動く）
  if (files.length > 0 && !Object.values(catalog.backdrops).some((b) => b.kind === 'map')) {
    errors.push('art.json: 地図（kind が map の背景）がありません')
  }

  for (const file of files) {
    if (file.bytes > MAX_IMAGE_BYTES) {
      errors.push(
        `${where(file.name)}: 大きすぎます（${file.bytes} バイト。上限 ${MAX_IMAGE_BYTES}）`,
      )
    }
    if (!used.has(file.name))
      warnings.push(`${where(file.name)}: art.json のどこからも使われていません`)
  }
  return { errors, warnings }
}
