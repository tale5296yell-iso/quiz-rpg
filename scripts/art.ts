// 絵の加工（M8 の D4）。元の絵（content/art/raw）から、切り抜き・切り出し・縮小をして WebP を src/assets/art に書く。
// 加工した絵はコミットする（ビルドの中では加工しない）。sharp を使うのはこのファイルだけ（pnpm check は sharp を読まない）。
//
// 使い方：
//   pnpm art                 すべて加工する
//   pnpm art kinokon         名前を指定して加工する（絵の組・背景の名前）
//   pnpm art --check         書き出さず、切り出す範囲（crop の案）とずれだけを報告する
//   pnpm art --layer=noarms oodakon   書き出す層を1種類に絞る（ほかの層の元の絵を差し替え中のときなど）
//   pnpm art --size [エリア…]  書き出さず、ザコ・レアの絵が戦闘の画面で小さく見えないかを表で出す（M26 の D7）

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { z } from 'zod'
import { mapTileFiles } from '../src/data/art.ts'
import { type ArtCatalog, ArtCatalogSchema, type ArtSet } from '../src/data/schema.ts'
import {
  anyRegion,
  cropImage,
  diffOutside,
  ellipseRegion,
  expandRect,
  fitSize,
  type KeyColor,
  keyOut,
  keyOutGlow,
  opaqueBounds,
  polygonRegion,
  type Rect,
  type Region,
  type RgbaImage,
  rectContains,
  rectInside,
  unionRect,
} from './lib/art-image.ts'
import { formatCatalogJson } from './lib/art-json.ts'
import {
  BACKDROP_MAX_SIZE,
  BACKDROP_WEBP_QUALITY,
  CROP_MARGIN,
  DIFF_ARMS_GROW,
  DIFF_EYES_GROW,
  DIFF_WARN_RATIO,
  GLOW_ALPHA,
  MAX_IMAGE_BYTES,
  MONSTER_MAX_SIZE,
  MONSTER_WEBP_ALPHA_QUALITY,
  MONSTER_WEBP_QUALITY,
  OPAQUE_ALPHA,
} from './lib/art-limits.ts'
import {
  checkManifest,
  LAYER_KINDS,
  type LayerKind,
  layerOutputName,
  type ManifestMonster,
  ManifestSchema,
  manifestLayers,
} from './lib/art-manifest.ts'
import {
  clearOutsideColumns,
  cutColumns,
  opaqueColumns,
  proposeColumnRanges,
} from './lib/art-sheet.ts'
import {
  type ArtSizeInput,
  artSizeReport,
  formatArtSizeReport,
  frameAspectFromCss,
} from './lib/art-size.ts'
import { isDirectRun } from './lib/cli.ts'
import { readJsonFile } from './lib/fs-content.ts'

const ROOT = resolve(import.meta.dirname, '..')
const RAW_DIR = join(ROOT, 'content', 'art', 'raw')
const MANIFEST = join(ROOT, 'content', 'art', 'manifest.json')
const CATALOG = join(ROOT, 'src', 'data', 'art.json')
const OUT_DIR = join(ROOT, 'src', 'assets', 'art')
const MONSTERS_JSON = join(ROOT, 'src', 'data', 'monsters.json')
const AREAS_JSON = join(ROOT, 'src', 'data', 'areas.json')
/** 戦闘の画面のザコの枠の縦横比を読む CSS（art-size.ts の frameAspectFromCss） */
const BATTLE_CSS = join(ROOT, 'src', 'ui', 'theme', 'battle.css')
/** 物語の絵の置き場所（本番に入れないので src/assets/art と分ける。M22 の D1・D6） */
const STORY_DIR = join(ROOT, 'src', 'story', 'assets')
/** 物語の絵は、話に合わせて2倍近くまで寄るので（src/story/storyViews.ts）、ほかの背景より大きく書き出す */
const STORY_MAX_SIZE = 2000

type Sharp = typeof import('sharp')['default']

/** 元の絵の背景の青（指示文の #0050FF） */
const KEY_BLUE = '#0050ff'
const KEY_GREEN = '#00ff00'

async function loadRgba(
  sharp: Sharp,
  file: string,
  region?: readonly [number, number, number, number],
  /** 回す角度（度。時計回りが正）。広がったすみは背景と同じ色で埋める（この後の keyOut で透明になる） */
  rotate = 0,
  key: KeyColor = 'blue',
): Promise<RgbaImage> {
  const path = join(RAW_DIR, file)
  const image =
    rotate === 0
      ? sharp(path)
      : sharp(
          await sharp(path)
            .rotate(rotate, { background: key === 'green' ? KEY_GREEN : KEY_BLUE })
            .png()
            .toBuffer(),
        )
  const { data, info } = await (region === undefined
    ? image
    : image.extract({ left: region[0], top: region[1], width: region[2], height: region[3] })
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data: new Uint8Array(data) }
}

/** 同じ中身なら書かない（加工のたびに差分が出ないように） */
function writeIfChanged(path: string, bytes: Uint8Array): boolean {
  if (existsSync(path)) {
    const old = readFileSync(path)
    if (old.length === bytes.length && old.equals(bytes)) return false
  }
  writeFileSync(path, bytes)
  return true
}

const rectText = (r: Rect) => `[${r.x}, ${r.y}, ${r.w}, ${r.h}]`

/**
 * 腕のない絵の、腕を切り出す範囲（arms の poly）の外を、土台の絵で埋める（M19、いその指摘 2026-12-11）。
 * 腕は poly の形で切り出して重ねるので、腕のない絵で消した所が poly の外にあると、そこが背景（穴）に見えた
 * （オオダコンの右腕の付け根・杖の柄）。poly の外は動かないので、土台の絵と同じでよい
 */
function fillOutsideArms(
  base: RgbaImage,
  noarms: RgbaImage,
  set: ArtSet | undefined,
  crop: Rect,
): RgbaImage {
  if (set?.arms === undefined || base.width !== noarms.width || base.height !== noarms.height) {
    return noarms
  }
  const region = anyRegion(set.arms.map((arm) => polygonRegion(arm.poly, 0, crop.w / crop.h)))
  const data = new Uint8Array(noarms.data)
  for (let y = 0; y < noarms.height; y++) {
    for (let x = 0; x < noarms.width; x++) {
      const u = (x + 0.5 - crop.x) / crop.w
      const v = (y + 0.5 - crop.y) / crop.h
      if (region(u, v)) continue
      const i = (y * noarms.width + x) * 4
      data.set(base.data.subarray(i, i + 4), i)
    }
  }
  return { width: noarms.width, height: noarms.height, data }
}

/** ずれの確認で除く範囲（目のまわり・腕のまわり） */
function excludedRegion(kind: LayerKind, set: ArtSet | undefined, aspect: number): Region | null {
  if (kind === 'blink') {
    return set?.eyes === undefined ? null : ellipseRegion(set.eyes, DIFF_EYES_GROW)
  }
  if (kind === 'noarms') {
    if (set?.arms === undefined) return null
    return anyRegion(set.arms.map((arm) => polygonRegion(arm.poly, DIFF_ARMS_GROW, aspect)))
  }
  return null
}

type MonsterResult = {
  readonly set: string
  readonly lines: string[]
  readonly errors: string[]
  readonly warnings: string[]
  readonly aspect: number | null
  readonly written: string[]
}

/** 1枚に何体も描いた絵で、この組が左から何体目か（index は 0 から） */
type SheetSlot = { readonly index: number; readonly count: number }

/**
 * 1枚に何体も描いた絵から、この組の範囲（clipX）の外を透明にする。
 * clipX がない（--check では案の範囲で続ける）・体を切っているときは、エラーを足して null を返す
 */
function clipSheet(
  entry: ManifestMonster,
  layers: readonly { raw: string }[],
  keyed: readonly RgbaImage[],
  slot: SheetSlot,
  check: boolean,
  out: { lines: string[]; errors: string[]; warnings: string[] },
): RgbaImage[] | null {
  const columns = keyed.map((image) => opaqueColumns(image))
  const proposal = proposeColumnRanges(columns, slot.count)
  const proposed = proposal?.ranges[slot.index]
  if (proposal === null || proposed === undefined) {
    // 体どうしが横に重なる絵は、clipX（と clipXBelow）を手で書けば、境の検査だけで進める（M25）
    if (entry.clipX === undefined) {
      out.errors.push(
        `${entry.base}: 体と体のすき間が ${slot.count - 1} か所 見つかりません（体どうしが重なっている？ clipX と clipXBelow を手で書く）`,
      )
      return null
    }
  } else {
    const gapText = proposal.gaps.map(([a, b]) => `${a}〜${b - 1}（${b - a}px）`).join('・')
    out.lines.push(
      `clipX の案（${slot.count}体のうち左から ${slot.index + 1}体目。すき間 ${gapText} の真ん中で分ける）: [${proposed[0]}, ${proposed[1]}]`,
    )
  }
  const range = proposed ?? entry.clipX ?? [0, 0]
  if (entry.clipX === undefined) {
    const message = `manifest に clipX がありません。案 [${range[0]}, ${range[1]}] を書きます`
    // --check では案の範囲で続け、crop の案も出す
    if (!check) {
      out.errors.push(message)
      return null
    }
    out.warnings.push(message)
  }
  const clip = entry.clipX ?? range
  const width = keyed[0]?.width ?? 0
  if (clip[1] > width) {
    out.errors.push(`clipX [${clip[0]}, ${clip[1]}] が元の絵の幅（${width}）の外に出ています`)
    return null
  }
  const lower = entry.clipXBelow
  const height = keyed[0]?.height ?? 0
  if (lower !== undefined && (lower[2] > width || lower[0] >= height)) {
    out.errors.push(
      `clipXBelow [${lower.join(', ')}] が元の絵（${width}×${height}）の外に出ています`,
    )
    return null
  }
  const below =
    lower === undefined ? undefined : { y: lower[0], range: [lower[1], lower[2]] as const }
  for (const [i, image] of keyed.entries()) {
    const bands =
      below === undefined
        ? [{ counts: columns[i] ?? [], clip, name: 'clipX' }]
        : [
            { counts: opaqueColumns(image, 0, below.y), clip, name: 'clipX' },
            { counts: opaqueColumns(image, below.y), clip: below.range, name: 'clipXBelow' },
          ]
    for (const band of bands) {
      const cut = cutColumns(band.counts, band.clip)
      if (cut.length > 0) {
        out.errors.push(
          `${layers[i]?.raw}: ${band.name} の境 x=${cut.join('・')} に体がかかっています（すき間の中で分ける。案 [${range[0]}, ${range[1]}]）`,
        )
      }
    }
  }
  if (out.errors.length > 0) return null
  return keyed.map((image) => clearOutsideColumns(image, clip, below))
}

async function processMonster(
  sharp: Sharp,
  entry: ManifestMonster,
  set: ArtSet | undefined,
  check: boolean,
  slot: SheetSlot | null,
  /** 書き出す層（null ならすべて） */
  onlyLayer: LayerKind | null = null,
): Promise<MonsterResult> {
  const lines: string[] = []
  const errors: string[] = []
  const warnings: string[] = []
  const written: string[] = []
  const layers = manifestLayers(entry)
  const images = await Promise.all(
    layers.map((layer) => loadRgba(sharp, layer.raw, undefined, entry.rotate, entry.key)),
  )
  const first = images[0]
  if (first === undefined) return { set: entry.set, lines, errors, warnings, aspect: null, written }
  for (const [i, image] of images.entries()) {
    if (image.width !== first.width || image.height !== first.height) {
      errors.push(
        `${layers[i]?.raw}: 大きさが ${image.width}×${image.height} です（${entry.base} は ${first.width}×${first.height}）`,
      )
    }
  }
  if (errors.length > 0) return { set: entry.set, lines, errors, warnings, aspect: null, written }

  const { glow } = entry
  const keyedAll = images.map((image) =>
    glow === undefined ? keyOut(image, entry.key) : keyOutGlow(image, glow, entry.key),
  )
  const keyed =
    slot === null
      ? keyedAll
      : clipSheet(entry, layers, keyedAll, slot, check, { lines, errors, warnings })
  if (keyed === null) return { set: entry.set, lines, errors, warnings, aspect: null, written }
  // 光のふちがある絵は、薄い光まで範囲に入れる（crop で光が切れたら、下でエラーになる）
  const bounds = keyed.map((image) =>
    opaqueBounds(image, glow === undefined ? OPAQUE_ALPHA : GLOW_ALPHA),
  )
  let union: Rect | null = null
  for (const [i, b] of bounds.entries()) {
    if (b === null) errors.push(`${layers[i]?.raw}: 不透明な部分がありません（背景が青くない？）`)
    else union = union === null ? b : unionRect(union, b)
  }
  if (union === null) return { set: entry.set, lines, errors, warnings, aspect: null, written }
  const proposal = expandRect(union, CROP_MARGIN, first.width, first.height)
  lines.push(`crop の案（組の範囲の和＋余白 ${CROP_MARGIN}px）: ${rectText(proposal)}`)

  const crop: Rect | null =
    entry.crop === undefined
      ? null
      : { x: entry.crop[0], y: entry.crop[1], w: entry.crop[2], h: entry.crop[3] }
  if (crop === null) {
    const message = `manifest に crop がありません。案 ${rectText(proposal)} を書きます`
    if (check) warnings.push(message)
    else errors.push(message)
    return { set: entry.set, lines, errors, warnings, aspect: null, written }
  }
  if (!rectInside(crop, first.width, first.height)) {
    errors.push(`crop ${rectText(crop)} が元の絵（${first.width}×${first.height}）の外に出ています`)
    return { set: entry.set, lines, errors, warnings, aspect: null, written }
  }
  for (const [i, b] of bounds.entries()) {
    if (b !== null && !rectContains(crop, b)) {
      errors.push(
        `${layers[i]?.raw}: 不透明な範囲 ${rectText(b)} が crop ${rectText(crop)} からはみ出しています（作り直すか、crop を広げて art.json の座標を直す）`,
      )
    }
  }

  const cropped = keyed.map((image) => cropImage(image, crop))
  const base = cropped[0]
  if (base !== undefined) {
    for (const [i, layer] of layers.entries()) {
      const image = cropped[i]
      if (layer.kind === 'base' || image === undefined) continue
      const region = excludedRegion(layer.kind, set, crop.w / crop.h)
      const diff = diffOutside(base, image, region ?? (() => false))
      const ratio = diff.total === 0 ? 0 : diff.changed / diff.total
      const what =
        region === null
          ? '全体（座標がまだないので、除く範囲なし）'
          : layer.kind === 'blink'
            ? '目のまわりの外'
            : '腕のまわりの外'
      const where =
        diff.bounds === null ? '' : `、違う画素の範囲（切り出した絵の px）${rectText(diff.bounds)}`
      lines.push(`${layer.raw}: ${what}の差 ${(ratio * 100).toFixed(2)}%${where}`)
      // やられた顔は顔の形が変わるので、警告にしない（M8 の D4）
      if (layer.kind !== 'defeated' && region !== null && ratio > DIFF_WARN_RATIO) {
        warnings.push(
          `${layer.raw}: 土台とずれています（${(ratio * 100).toFixed(2)}%。目安 ${(DIFF_WARN_RATIO * 100).toFixed(1)}% 以下）。作り直しを頼む目安`,
        )
      }
    }
  }
  if (errors.length > 0 || check) {
    return { set: entry.set, lines, errors, warnings, aspect: null, written }
  }

  const out = fitSize(crop.w, crop.h, entry.maxSize ?? MONSTER_MAX_SIZE)
  for (const [i, layer] of layers.entries()) {
    if (onlyLayer !== null && layer.kind !== onlyLayer) continue
    const keyedImage = keyed[i]
    const baseImage = keyed[0]
    if (keyedImage === undefined) continue
    const image =
      layer.kind === 'noarms' && baseImage !== undefined
        ? fillOutsideArms(baseImage, keyedImage, set, crop)
        : keyedImage
    const bytes = await sharp(Buffer.from(image.data), {
      raw: { width: image.width, height: image.height, channels: 4 },
    })
      .extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h })
      .resize(out.width, out.height, { kernel: 'lanczos3' })
      .webp({ quality: MONSTER_WEBP_QUALITY, alphaQuality: MONSTER_WEBP_ALPHA_QUALITY, effort: 6 })
      .toBuffer()
    const name = layerOutputName(entry.set, layer.kind)
    const path = join(OUT_DIR, 'monsters', `${name}.webp`)
    if (writeIfChanged(path, bytes)) written.push(`monsters/${name}.webp`)
    lines.push(`→ monsters/${name}.webp ${out.width}×${out.height} ${bytes.length} バイト`)
  }
  return {
    set: entry.set,
    lines,
    errors,
    warnings,
    aspect: Math.round((out.width / out.height) * 10000) / 10000,
    written,
  }
}

/** --size で読む所だけの形（検証は validate-content に任せる） */
const SizeMonstersSchema = z.array(
  z.looseObject({ id: z.string(), art: z.looseObject({ image: z.string().optional() }) }),
)
const SizeAreasSchema = z.array(
  z.looseObject({
    id: z.string(),
    stages: z.array(z.looseObject({ monsterIds: z.array(z.string()) })),
    rareMonsterId: z.string().optional(),
  }),
)

/** 不透明な画素（アルファ > OPAQUE_ALPHA）の割合 */
function opaqueRatio(image: RgbaImage): number {
  let count = 0
  for (let i = 3; i < image.data.length; i += 4) if ((image.data[i] ?? 0) > OPAQUE_ALPHA) count++
  return count / (image.width * image.height)
}

/**
 * `pnpm art --size`（M26 の D7）：全エリアのザコ・レアの絵を測り、戦闘の画面で小さく見えないかを表で出す。
 * 知らせるだけで、art.json の scale は書かない
 */
async function measureSizes(
  sharp: Sharp,
  catalog: ArtCatalog,
  onlyAreaIds: readonly string[],
): Promise<void> {
  const frameAspect = frameAspectFromCss(readFileSync(BATTLE_CSS, 'utf8'))
  if (frameAspect === null) throw new Error('battle.css から .mon-stage の枠の縦横比を読めません')
  const monstersRead = readJsonFile(MONSTERS_JSON, 'src/data/monsters.json')
  const areasRead = readJsonFile(AREAS_JSON, 'src/data/areas.json')
  if (!monstersRead.ok) throw new Error(monstersRead.error)
  if (!areasRead.ok) throw new Error(areasRead.error)
  const monsters = SizeMonstersSchema.parse(monstersRead.value)
  const areas = SizeAreasSchema.parse(areasRead.value)
  const imageOf = new Map(monsters.map((m) => [m.id, m.art.image]))
  const inputs: ArtSizeInput[] = []
  const missing: string[] = []
  for (const area of areas) {
    const zako = [...new Set(area.stages.flatMap((s) => s.monsterIds))]
    const ids = [
      ...zako.map((id) => ({ id, kind: 'zako' as const })),
      ...(area.rareMonsterId === undefined
        ? []
        : [{ id: area.rareMonsterId, kind: 'rare' as const }]),
    ]
    for (const { id, kind } of ids) {
      const image = imageOf.get(id)
      const set = image === undefined ? undefined : catalog.monsters[image]
      const path = image === undefined ? '' : join(OUT_DIR, 'monsters', `${image}.webp`)
      if (image === undefined || set === undefined || !existsSync(path)) {
        missing.push(id)
        continue
      }
      const { data, info } = await sharp(path)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
      inputs.push({
        id,
        areaId: area.id,
        kind,
        opaqueRatio: opaqueRatio({
          width: info.width,
          height: info.height,
          data: new Uint8Array(data),
        }),
        aspect: set.aspect,
        scale: set.battleScale ?? set.scale ?? 1,
        eyesRy: set.eyes?.ry ?? null,
      })
    }
  }
  const report = artSizeReport(inputs, frameAspect)
  for (const line of formatArtSizeReport(report, frameAspect, onlyAreaIds)) console.log(line)
  if (missing.length > 0) console.log(`\n絵がまだない（測っていない）: ${missing.join('・')}`)
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const check = args.includes('--check')
  const names = args.filter((arg) => !arg.startsWith('--'))
  const layerArg = args.find((arg) => arg.startsWith('--layer='))?.slice('--layer='.length) ?? null
  const onlyLayer = LAYER_KINDS.find((kind) => kind === layerArg) ?? null
  if (layerArg !== null && onlyLayer === null) {
    throw new Error(`--layer は ${LAYER_KINDS.join('・')} のどれかにします: ${layerArg}`)
  }
  const pick = (name: string) => names.length === 0 || names.includes(name)

  const manifestRead = readJsonFile(MANIFEST, 'content/art/manifest.json')
  if (!manifestRead.ok) throw new Error(manifestRead.error)
  const manifest = ManifestSchema.parse(manifestRead.value)
  const manifestErrors = checkManifest(manifest)
  if (manifestErrors.length > 0) throw new Error(manifestErrors.join('\n'))
  const catalogRead = readJsonFile(CATALOG, 'src/data/art.json')
  if (!catalogRead.ok) throw new Error(catalogRead.error)
  const catalog = ArtCatalogSchema.parse(catalogRead.value)

  const sharp: Sharp = (await import('sharp')).default
  if (args.includes('--size')) {
    await measureSizes(sharp, catalog, names)
    return
  }
  const errors: string[] = []
  const warnings: string[] = []
  const written: string[] = []
  const monsters = { ...catalog.monsters }

  for (const entry of manifest.monsters.filter((m) => pick(m.set))) {
    // 同じ絵を土台にする組が2つ以上あれば、1枚に何体も描いた絵（並び順が左から右）
    const sheet = manifest.monsters.filter((m) => m.base === entry.base)
    const slot = sheet.length < 2 ? null : { index: sheet.indexOf(entry), count: sheet.length }
    const result = await processMonster(
      sharp,
      entry,
      catalog.monsters[entry.set],
      check,
      slot,
      onlyLayer,
    )
    console.log(`■ ${entry.set}`)
    for (const line of result.lines) console.log(`  ${line}`)
    errors.push(...result.errors.map((e) => `${entry.set}: ${e}`))
    warnings.push(...result.warnings.map((w) => `${entry.set}: ${w}`))
    written.push(...result.written)
    if (result.aspect !== null) {
      const { aspect: _old, ...rest } = monsters[entry.set] ?? { aspect: result.aspect }
      monsters[entry.set] = { aspect: result.aspect, ...rest }
    }
  }

  const backdrops = { ...catalog.backdrops }
  for (const entry of manifest.backdrops.filter((b) => pick(b.name))) {
    const meta = await sharp(join(RAW_DIR, entry.raw)).metadata()
    // 幅ごとに書き出す（地図のタイル。M14 の D3）
    if (entry.widths !== undefined) {
      console.log(`■ ${entry.name}（背景・幅 ${entry.widths.join('・')}）`)
      const known = backdrops[entry.name]
      const first = entry.widths[0] ?? meta.width
      const aspect =
        Math.round((first / Math.round((meta.height * first) / meta.width)) * 10000) / 10000
      if (known === undefined) {
        warnings.push(
          `${entry.name}: art.json に背景の項目がありません（種類と座標を書いてから回します）`,
        )
      } else {
        if (known.kind === 'map')
          errors.push(
            `${entry.name}: 地図（kind が map）は絵を持ちません（タイルを mapTile で書きます）`,
          )
        else
          backdrops[entry.name] =
            known.kind === 'mapTile'
              ? { ...known, aspect, widths: [...entry.widths] }
              : { ...known, aspect }
      }
      for (const { width, file } of mapTileFiles(entry.name, entry.widths)) {
        const height = Math.round((meta.height * width) / meta.width)
        if (check) {
          console.log(`  ${entry.raw}: ${meta.width}×${meta.height} → ${width}×${height}`)
          continue
        }
        const bytes = await sharp(join(RAW_DIR, entry.raw))
          .resize(width, height, { kernel: 'lanczos3' })
          .webp({ quality: BACKDROP_WEBP_QUALITY, effort: 6 })
          .toBuffer()
        const path = join(OUT_DIR, `${file}.webp`)
        if (writeIfChanged(path, bytes)) written.push(`${file}.webp`)
        console.log(`  → ${file}.webp ${width}×${height} ${bytes.length} バイト`)
      }
      continue
    }
    // 切り抜くもの（ロゴ）：青い背景から透明度を作り、不透明な範囲＋余白で切り出す
    if (entry.region !== undefined && entry.cutout !== true) {
      errors.push(`${entry.name}: region は cutout と一緒に書きます`)
      continue
    }
    if (
      entry.region !== undefined &&
      (entry.region[0] + entry.region[2] > meta.width ||
        entry.region[1] + entry.region[3] > meta.height)
    ) {
      errors.push(
        `${entry.name}: region が元の絵（${meta.width}×${meta.height}）からはみ出しています`,
      )
      continue
    }
    const keyed =
      entry.cutout === true ? keyOut(await loadRgba(sharp, entry.raw, entry.region)) : null
    const bounds = keyed === null ? null : opaqueBounds(keyed)
    if (keyed !== null && bounds === null) {
      errors.push(`${entry.raw}: 不透明な部分がありません（背景が青くない？）`)
      continue
    }
    const crop =
      keyed === null || bounds === null
        ? null
        : expandRect(bounds, CROP_MARGIN, keyed.width, keyed.height)
    const out = fitSize(
      crop?.w ?? meta.width,
      crop?.h ?? meta.height,
      entry.maxSize ?? BACKDROP_MAX_SIZE,
    )
    console.log(`■ ${entry.name}（背景）`)
    // 縦横の比を art.json に書く（座標は手で書くので、背景の項目がまだなければ書かない。M10 の D1）
    const known = backdrops[entry.name]
    if (known === undefined) {
      warnings.push(
        `${entry.name}: art.json に背景の項目がありません（種類と座標を書いてから回します）`,
      )
    } else if (known.kind === 'map') {
      errors.push(
        `${entry.name}: 地図（kind が map）は絵を持ちません（タイルを mapTile で書きます）`,
      )
    } else {
      backdrops[entry.name] = {
        ...known,
        aspect: Math.round((out.width / out.height) * 10000) / 10000,
      }
    }
    if (check) {
      console.log(`  ${entry.raw}: ${meta.width}×${meta.height} → ${out.width}×${out.height}`)
      continue
    }
    const bytes =
      keyed === null || crop === null
        ? await sharp(join(RAW_DIR, entry.raw))
            .resize(out.width, out.height, { kernel: 'lanczos3' })
            .webp({ quality: BACKDROP_WEBP_QUALITY, effort: 6 })
            .toBuffer()
        : await sharp(Buffer.from(keyed.data), {
            raw: { width: keyed.width, height: keyed.height, channels: 4 },
          })
            .extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h })
            .resize(out.width, out.height, { kernel: 'lanczos3' })
            .webp({
              quality: MONSTER_WEBP_QUALITY,
              alphaQuality: MONSTER_WEBP_ALPHA_QUALITY,
              effort: 6,
            })
            .toBuffer()
    const path = join(OUT_DIR, 'backdrops', `${entry.name}.webp`)
    if (writeIfChanged(path, bytes)) written.push(`backdrops/${entry.name}.webp`)
    console.log(
      `  → backdrops/${entry.name}.webp ${out.width}×${out.height} ${bytes.length} バイト`,
    )
  }

  for (const entry of manifest.story.filter((s) => pick(s.name))) {
    const meta = await sharp(join(RAW_DIR, entry.raw)).metadata()
    const out = fitSize(meta.width, meta.height, entry.maxSize ?? STORY_MAX_SIZE)
    console.log(`■ ${entry.name}（物語）`)
    if (check) {
      console.log(`  ${entry.raw}: ${meta.width}×${meta.height} → ${out.width}×${out.height}`)
      continue
    }
    const bytes = await sharp(join(RAW_DIR, entry.raw))
      .resize(out.width, out.height, { kernel: 'lanczos3' })
      .webp({ quality: BACKDROP_WEBP_QUALITY, effort: 6 })
      .toBuffer()
    if (bytes.length > MAX_IMAGE_BYTES)
      errors.push(`${entry.name}: ${bytes.length} バイト（上限 ${MAX_IMAGE_BYTES}）`)
    if (writeIfChanged(join(STORY_DIR, `${entry.name}.webp`), bytes))
      written.push(`story/${entry.name}.webp`)
    console.log(`  → ${entry.name}.webp ${out.width}×${out.height} ${bytes.length} バイト`)
  }

  if (!check) {
    const next = formatCatalogJson({ ...catalog, monsters, backdrops })
    if (next !== readFileSync(CATALOG, 'utf8')) writeFileSync(CATALOG, next)
  }

  for (const w of warnings) console.warn(`警告: ${w}`)
  for (const e of errors) console.error(`エラー: ${e}`)
  console.log(
    check
      ? `確かめただけ（書き出していない）。エラー ${errors.length} 件、警告 ${warnings.length} 件`
      : `書き出し ${written.length} 件（中身が同じものは書かない）。エラー ${errors.length} 件、警告 ${warnings.length} 件`,
  )
  if (errors.length > 0) process.exitCode = 1
}

if (isDirectRun(import.meta.url)) {
  await main()
}
