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
      /**
       * 切り抜く前に、組の絵をすべて同じ角度だけ回す（度。時計回りが正）。顔が下にあって、戦闘で仲間の帯に
       * 隠れる絵を起こす（M20、エイゴン）。crop は回した後の絵の px で書く。clipX とは一緒に使わない
       */
      rotate: z.number().min(-45).max(45).optional(),
      /** 切り出す範囲（元の絵の px：x, y, w, h）。一度決めたら固定する（pnpm art --check が案を出す） */
      crop: z.tuple([px, px, px.min(1), px.min(1)]).optional(),
      /**
       * 切り抜く背景の色。書かなければ青（#0050FF）。青い子を入れる絵だけ緑（#00FF00）で作る
       * （M24。docs/art/v1.0/README.md の「緑の背景」）
       */
      key: z.enum(['blue', 'green']).optional(),
      /** 長い辺（px）。省略時は MONSTER_MAX_SIZE */
      maxSize: z.int().min(64).optional(),
      /**
       * 1枚に何体も描いた絵（ザコの3体並び）で、この組が使う横の範囲（元の絵の px：x0 以上 x1 未満）。
       * 範囲の外は透明にしてから切り出す。同じ絵を使う組は、manifest の並び順が左から右（pnpm art --check が案を出す）
       */
      clipX: z.tuple([px, px.min(1)]).optional(),
      /**
       * 体どうしが横に重なって、縦の1本の線では分けられない絵（M25 の zako-festival-2：しっぽと うちわ）で、
       * この行（y）から下だけ使う横の範囲（元の絵の px：y, x0, x1）。上の行は clipX を使う。clipX と一緒に書く
       */
      clipXBelow: z.tuple([px.min(1), px, px.min(1)]).optional(),
      /**
       * 体のまわりに半透明の光のふちがある絵の、光の色（#rrggbb。レアの金の光）。
       * 光に混ざった背景の青を取り除いて、この色の半透明にする。書かないと、光が灰色がかって見える
       */
      glow: z
        .string()
        .regex(/^#[0-9a-f]{6}$/, '光の色は #rrggbb（英小文字）で書きます')
        .optional(),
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
  /**
   * 物語の絵（プロローグの紙芝居。M22 の D6）。切り抜かずに縮めて src/story/assets に書く。
   * src/assets/art に置くと本番に入るので分ける。名前は prologue- か story- で始める（check-dist が本番に混ざっていないか見分ける）
   */
  story: z
    .array(
      z.strictObject({
        name: z.string().regex(/^(?:prologue|story)-[a-z0-9-]+$/),
        raw: rawFile,
        maxSize: z.int().min(64).optional(),
      }),
    )
    .default([]),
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
    if (m.rotate !== undefined && m.clipX !== undefined)
      errors.push(`monsters ${m.set}: rotate は clipX と一緒に使いません`)
    if (m.clipXBelow !== undefined && m.clipX === undefined)
      errors.push(`monsters ${m.set}: clipXBelow は clipX と一緒に書きます`)
    if (m.clipXBelow !== undefined && m.clipXBelow[1] >= m.clipXBelow[2])
      errors.push(`monsters ${m.set}: clipXBelow の左が右以上です`)
  }
  // 1枚の絵から何体も切り出す組（土台の絵が同じ組）
  const sheets = new Map<string, ManifestMonster[]>()
  for (const m of manifest.monsters) sheets.set(m.base, [...(sheets.get(m.base) ?? []), m])
  for (const [base, group] of sheets) {
    if (group.length < 2) continue
    const first = group[0]
    for (const m of group) {
      if (m.clipX !== undefined && m.clipX[0] >= m.clipX[1]) {
        errors.push(`monsters ${m.set}: clipX の左が右以上です`)
      }
      if (
        first !== undefined &&
        (m.blink !== first.blink || m.noarms !== first.noarms || m.defeated !== first.defeated)
      ) {
        errors.push(
          `monsters ${m.set}: ${base} から切り出す組は、ほかの絵（blink など）も同じ1枚を使います`,
        )
      }
    }
    const clips = group.flatMap((m) => (m.clipX === undefined ? [] : [{ set: m.set, x: m.clipX }]))
    for (const [i, a] of clips.entries()) {
      const b = clips[i + 1]
      if (b !== undefined && b.x[0] < a.x[1]) {
        errors.push(
          `monsters ${b.set}: clipX が ${a.set} と重なっているか、左から右の順になっていません`,
        )
      }
    }
  }
  const seenBackdrops = new Set<string>()
  for (const b of manifest.backdrops) {
    if (seenBackdrops.has(b.name)) errors.push(`backdrops ${b.name}: 名前が重なっています`)
    seenBackdrops.add(b.name)
    if (b.widths !== undefined && (b.maxSize !== undefined || b.cutout === true))
      errors.push(`backdrops ${b.name}: widths は maxSize・cutout と一緒に使いません`)
  }
  const seenStory = new Set<string>()
  for (const s of manifest.story) {
    if (seenStory.has(s.name)) errors.push(`story ${s.name}: 名前が重なっています`)
    seenStory.add(s.name)
  }
  return errors
}
