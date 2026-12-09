// 加工の設定（content/art/manifest.json）の形（M8 の D4）。
// 表示のデータ（座標）は src/data/art.json、どのモンスターがどの絵を使うかは monsters.json（同じことを2か所に書かない）。

import { z } from 'zod'

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, '英小文字・数字・ハイフンで書きます')
/** 元の絵のファイル名（content/art/raw の中） */
const rawFile = z
  .string()
  .regex(/^[a-z0-9-]+\.(?:png|jpe?g|webp)$/u, '元の絵のファイル名（.png・.jpg）')
const px = z.int().min(0)

export const ManifestSchema = z.strictObject({
  monsters: z.array(
    z.strictObject({
      /** 絵の組の名前（art.json の monsters のキー） */
      set: slug,
      base: rawFile,
      blink: rawFile.optional(),
      noarms: rawFile.optional(),
      defeated: rawFile.optional(),
      /** 切り出す範囲（元の絵の px：x, y, w, h）。一度決めたら固定する（pnpm art --check が案を出す） */
      crop: z.tuple([px, px, px.min(1), px.min(1)]).optional(),
      /** 長い辺（px）。省略時は MONSTER_MAX_SIZE */
      maxSize: z.int().min(64).optional(),
    }),
  ),
  backdrops: z.array(
    z.strictObject({
      /** 背景の名前（art.json の backdrops のキー） */
      name: slug,
      raw: rawFile,
      /** 青い背景を切り抜き、不透明な範囲で切り出す（ロゴ。M10） */
      cutout: z.literal(true).optional(),
      /**
       * 元の絵のうち、この範囲（px：x, y, w, h）だけを使う（1枚に4つ並べた紋章を分ける。M14 の D16）。
       * cutout と一緒に使う
       */
      region: z.tuple([px, px, px.min(1), px.min(1)]).optional(),
      /** 長い辺（px）。省略時は BACKDROP_MAX_SIZE */
      maxSize: z.int().min(64).optional(),
      /**
       * 幅を指定して、幅ごとに書き出す（地図のタイル。M14 の D3）。大きい順。
       * いちばん大きい幅は <名前>.webp、ほかは <名前>@<幅>.webp。maxSize とは一緒に使わない
       */
      widths: z
        .array(z.int().min(64))
        .min(1)
        .refine((w) => w.every((v, i) => i === 0 || v < (w[i - 1] ?? 0)), '幅は大きい順に書きます')
        .optional(),
    }),
  ),
})
export type Manifest = z.infer<typeof ManifestSchema>
export type ManifestMonster = Manifest['monsters'][number]

/** 組の絵の一覧（種類と元の絵）。種類は出力の名前の後ろに付く（base は付かない） */
export const LAYER_KINDS = ['base', 'blink', 'noarms', 'defeated'] as const
export type LayerKind = (typeof LAYER_KINDS)[number]

export function manifestLayers(entry: ManifestMonster): { kind: LayerKind; raw: string }[] {
  return LAYER_KINDS.flatMap((kind) => {
    const raw = entry[kind]
    return raw === undefined ? [] : [{ kind, raw }]
  })
}

/** 出力のファイル名（拡張子なし、src/assets/art/monsters の中） */
export function layerOutputName(set: string, kind: LayerKind): string {
  return kind === 'base' ? set : `${set}-${kind}`
}

/** manifest の検査（スキーマのほか、名前の重なり） */
export function checkManifest(manifest: Manifest): string[] {
  const errors: string[] = []
  const seen = new Set<string>()
  for (const m of manifest.monsters) {
    if (seen.has(m.set)) errors.push(`monsters ${m.set}: 名前が重なっています`)
    seen.add(m.set)
  }
  const seenBackdrops = new Set<string>()
  for (const b of manifest.backdrops) {
    if (seenBackdrops.has(b.name)) errors.push(`backdrops ${b.name}: 名前が重なっています`)
    seenBackdrops.add(b.name)
    if (b.widths !== undefined && (b.maxSize !== undefined || b.cutout === true))
      errors.push(`backdrops ${b.name}: widths は maxSize・cutout と一緒に使いません`)
  }
  return errors
}
