// 絵を画面にどう出すかの判断（M8 の D6・D7）。純粋関数。
// 絵がない・絵の組が art.json にない・URL がない・読めなかったときは、絵文字に戻る（全部の層がそろうときだけ画像にする）。

import { artSetFiles, backdropFile } from '../../data/art.ts'
import type { Area, ArtCatalog, ArtSet, Monster, MonsterArt } from '../../data/schema.ts'
import { unlockedAreaIds } from '../../game/progression.ts'
import { areaMonsterIds, areaRareIds, areaTrainingIds, stageAt } from '../../game/stages.ts'

export type ArtUrls = Readonly<Record<string, string>>

/** 会話など、普段と姿勢の違う立ち絵。目や腕の位置も別になる。 */
export type MonsterPortrait = {
  readonly url: string
  readonly aspect: number
  /** 同寸で、まぶた以外は透明。読み込めない間も立ち絵は見せる。 */
  readonly blink?: string
}

/** 敵の構え（M9 の D5）：待機・登場・被弾・攻撃（前に出る）・倒れる */
export type MonsterPose = 'idle' | 'appear' | 'hit' | 'lunge' | 'down'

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
      /** 待機の動きを ゆっくり息をする形にする（art.json の calm） */
      readonly calm: boolean
      /** 待機中の土台（腕があれば腕のない版） */
      readonly base: string
      /** 腕を切り抜く元の絵（腕がなければ null） */
      readonly full: string | null
      /**
       * 動かない1枚絵として出すときの絵（ステージ一覧のボス・出会いの影絵・図鑑の影）。
       * 腕があれば腕ありの元の絵、なければ土台（M17 の実機の指摘：腕のない絵が出ていた）
       */
      readonly still: string
      readonly arms: readonly ArmView[]
      readonly blink: {
        readonly url: string
        readonly eyes: NonNullable<ArtSet['eyes']> | null
      } | null
      /** やられた顔（ボス。なければ・読めなければ null。M9 の D5） */
      readonly defeated: string | null
      /** この絵で読む URL の全部（やられた顔を含む） */
      readonly urls: readonly string[]
    }

/** モンスターの絵の出し方 */
export function monsterArtView(
  art: MonsterArt,
  catalog: ArtCatalog,
  urls: ArtUrls,
  failed: readonly string[],
  placement: 'battle' | 'normal' = 'normal',
  portrait?: MonsterPortrait,
): MonsterArtView {
  const emoji: MonsterArtView = { kind: 'emoji', emoji: art.emoji }
  if (art.image === undefined) return emoji
  const set = catalog.monsters[art.image]
  if (set === undefined) return emoji
  // 会話の姿だけで一組。戦闘の差分は重ねず、読めなければ普段の一組を使う。
  if (placement === 'normal' && portrait !== undefined && !failed.includes(portrait.url)) {
    const blink =
      portrait.blink !== undefined && !failed.includes(portrait.blink)
        ? { url: portrait.blink, eyes: null }
        : null
    return {
      kind: 'image',
      aspect: portrait.aspect,
      scale: set.scale ?? 1,
      calm: true,
      base: portrait.url,
      full: null,
      still: portrait.url,
      arms: [],
      blink,
      defeated: null,
      urls: blink === null ? [portrait.url] : [portrait.url, blink.url],
    }
  }
  const files = artSetFiles(art.image, set)
  const url = (name: string | null): string | null => {
    if (name === null) return null
    const found = urls[name]
    return found === undefined || failed.includes(found) ? null : found
  }
  const base = url(files.base)
  const full = set.arms !== undefined ? url(files.full) : null
  const blink = url(files.blink)
  const defeated = url(files.defeated)
  if (base === null) return emoji
  if (set.arms !== undefined && full === null) return emoji
  if (set.eyes !== undefined && blink === null) return emoji
  const all = [base, full, blink, defeated].filter((u): u is string => u !== null)
  return {
    kind: 'image',
    aspect: set.aspect,
    scale: (placement === 'battle' ? set.battleScale : undefined) ?? set.scale ?? 1,
    calm: set.calm === true,
    base,
    full,
    still: full ?? base,
    arms: set.arms ?? [],
    blink: blink !== null && set.eyes !== undefined ? { url: blink, eyes: set.eyes } : null,
    defeated,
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
    ...areaMonsterIds(area),
    // レアの絵も先読みする（金の出会いで絵が遅れないように。M16 の D3）
    ...areaRareIds(area),
    // 修行の子（M21 の D1）
    ...areaTrainingIds(area),
  ]
  const monsterUrls = monsterIds.flatMap((id) => {
    const monster = monsterById.get(id)
    return monster === undefined ? [] : monsterArtUrls(monster.art, catalog, urls)
  })
  const backdrops = [
    area.art?.battle,
    area.art?.boss,
    ...area.stages.flatMap((s) => s.fields ?? []),
  ]
    .filter((name): name is string => name !== undefined)
    .flatMap((name) => {
      const found = urls[backdropFile(name)]
      return found === undefined ? [] : [found]
    })
  return [...new Set([...monsterUrls, ...backdrops])]
}

/**
 * 地図で行けるエリアの背景のうち、裏で読んでおく URL（M25 の D5。M24 の Q6）。
 * 最初のエリア（森）の背景は Service Worker が先に保存するので読まない（scripts/lib/pwa-files.ts の
 * DEFERRED_BACKDROP_AREA_IDS は「最初のエリア以外」）。行けるエリアのうち、まだクリアしていないエリアを先に
 * （前のぬしに勝って章の終わりを読む間に、次のエリアの入口の絵が間に合うように。計画レビュー G1）、
 * 遊び済みのエリアは後に（版が切り替わって消えた分を戻す。計画レビュー E4）。
 * 1エリアの中は、ステージ1の道 → すみか → 戦闘 → 残りの道 の順
 */
export function prefetchBackdropUrls(
  areas: readonly Area[],
  clearedAreaIds: readonly string[],
  urls: ArtUrls,
): string[] {
  const first = [...areas].sort((a, b) => a.order - b.order)[0]
  const unlocked = unlockedAreaIds(areas, clearedAreaIds)
  const rank = (area: Area) => (clearedAreaIds.includes(area.id) ? 1 : 0)
  const ordered = areas
    .filter((a) => a.id !== first?.id && unlocked.includes(a.id))
    .sort((a, b) => rank(a) - rank(b) || a.order - b.order)
  const names = ordered.flatMap((area) => {
    const fields = area.stages.flatMap((s) => s.fields ?? [])
    return [fields[0], area.art?.boss, area.art?.battle, ...fields.slice(1)]
  })
  const found = names.flatMap((name) => {
    const url = backdropUrl(name, urls)
    return url === null ? [] : [url]
  })
  return [...new Set(found)]
}

/** 背景の URL（なければ null） */
export function backdropUrl(name: string | undefined, urls: ArtUrls): string | null {
  return name === undefined ? null : (urls[backdropFile(name)] ?? null)
}

/** 戦闘の背景を見せる位置の既定（art.json に focusY がないとき。真ん中より少し上） */
export const DEFAULT_BATTLE_FOCUS_Y = 0.4

/**
 * 戦闘の背景（M9 の D2）：ボス戦は boss（なければ battle）、ザコ戦は battle。見せる位置は art.json の focusY。
 * battle の絵がないエリア（からくり工場から。M26 の D12）は、そのステージの最後の道の絵（今いる所の絵）を使う。
 * ステージを持たない場面（修行・stageIndex が null）は、エリアの最後の道の絵。道の絵は縦長なので、
 * 見せる位置は道の消失点の高さにそろえる
 */
export function battleBackdrop(
  area: Area | undefined,
  isBoss: boolean,
  catalog: ArtCatalog,
  stageIndex: number | null = null,
): { readonly name: string | undefined; readonly focusY: number } {
  const name = isBoss ? (area?.art?.boss ?? area?.art?.battle) : area?.art?.battle
  if (name === undefined && area !== undefined) {
    const stage = stageIndex === null ? undefined : stageAt(area, stageIndex)
    const field = stage?.fields?.at(-1) ?? area.stages.flatMap((s) => s.fields ?? []).at(-1)
    const backdrop = field === undefined ? undefined : catalog.backdrops[field]
    return {
      name: field,
      focusY: backdrop?.kind === 'field' ? backdrop.vanish[1] : DEFAULT_BATTLE_FOCUS_Y,
    }
  }
  const found = name === undefined ? undefined : catalog.backdrops[name]
  return { name, focusY: found?.kind === 'battle' ? found.focusY : DEFAULT_BATTLE_FOCUS_Y }
}

/**
 * 地図のエリアの窓に敷く絵（M10。ユーザーの要望で、エリアの特色に合わせた1枚絵に）。
 * エリアに sheet の絵があり、art.json にも窓の絵として載っていて、ファイルもあるときだけ。なければ null（CSS の窓）
 */
export function areaSheetArt(
  area: Area | undefined,
  catalog: ArtCatalog,
  urls: ArtUrls,
): { readonly url: string; readonly aspect: number } | null {
  const name = area?.art?.sheet
  if (name === undefined) return null
  const backdrop = catalog.backdrops[name]
  const url = backdropUrl(name, urls)
  if (backdrop === undefined || backdrop.kind !== 'sheet' || url === null) return null
  return { url, aspect: backdrop.aspect }
}

/** 顔の丸（仲間の顔・ごほうびの印など）の絵の出し方：背景の大きさと位置（%）。M19 の D11 */
export type MonsterFaceView =
  | { readonly kind: 'emoji'; readonly emoji: string }
  | {
      readonly kind: 'image'
      readonly url: string
      /** background-size の横幅（丸の幅に対する %） */
      readonly sizePct: number
      /** background-position（%） */
      readonly xPct: number
      readonly yPct: number
    }

/** 目がこれより下にある絵は「顔が下にある」（エイゴン）。下を切って大きく見せる所では、全身を入れる */
const LOW_FACE_Y = 0.5

// まぶたを重ねる方式に移した絵の顔枠。全身の閉じ目画像の有無とは独立して決める。
const FACE_REGIONS: Readonly<Partial<Record<string, NonNullable<ArtSet['eyes']>>>> = {
  tsukikujira: {
    x: 0.733,
    y: 0.33,
    rx: 0.064,
    ry: 0.05,
  },
  mahorou: {
    x: 0.324,
    y: 0.28,
    rx: 0.139,
    ry: 0.094,
  },
  fudeimori: {
    x: 0.219,
    y: 0.412,
    rx: 0.118,
    ry: 0.07,
  },
  shokan: {
    x: 0.416,
    y: 0.134,
    rx: 0.052,
    ry: 0.021,
  },
  akarisabi: {
    x: 0.681,
    y: 0.508,
    rx: 0.113,
    ry: 0.073,
  },
  chinana: {
    x: 0.7669,
    y: 0.1236,
    rx: 0.3078,
    ry: 0.1343,
  },
  kadoban: {
    x: 0.2658,
    y: 0.302,
    rx: 0.1671,
    ry: 0.0741,
  },
  maou: { x: 0.571, y: 0.262, rx: 0.04, ry: 0.023 },
  amatsubasa: { x: 0.388, y: 0.328, rx: 0.05, ry: 0.031 },
  shizukazuno: { x: 0.487, y: 0.22, rx: 0.044, ry: 0.035 },
  gouen: { x: 0.443, y: 0.202, rx: 0.062, ry: 0.035 },
  tamategame: { x: 0.298, y: 0.49, rx: 0.079, ry: 0.042 },
}

function faceRegion(image: string, set: ArtSet | undefined) {
  return set?.eyes ?? FACE_REGIONS[image]
}

/** 顔が絵の下のほうにあるか（ステージ一覧のぬしのカードと札の見出し。M20） */
export function hasLowFace(art: MonsterArt, catalog: ArtCatalog): boolean {
  const eyes =
    art.image === undefined ? undefined : faceRegion(art.image, catalog.monsters[art.image])
  return eyes !== undefined && eyes.y > LOW_FACE_Y
}

/** 顔の幅（絵の幅に対する割合）は、目の幅の何倍か・下限・上限 */
const FACE_PER_EYES = 4
const FACE_MIN = 0.5
const FACE_MAX = 1
/** 顔の中心は、目の中心から目の高さの何倍下か */
const FACE_BELOW_EYES = 0.6

/**
 * 顔の丸に出す範囲（画像は増やさず、今の絵から切り出す。M19 の D11・【M18 後 ④】）。
 * 目の位置（まばたきの eyes）から顔の幅と中心を決め、その中心が丸の中心に来る背景の位置を出す。
 * 目のデータがなければ、絵の全体を丸に収める
 */
export function monsterFaceView(
  art: MonsterArt,
  catalog: ArtCatalog,
  urls: ArtUrls,
  failed: readonly string[],
  face: 'normal' | 'defeated' = 'normal',
): MonsterFaceView {
  // 顔は、切り出す元の通常の絵1枚だけで決める（目閉じなどの差分が読めなくても顔は出す。
  // 立ち絵の monsterArtView とは分ける。M28 の前の案B、重点レビュー2回目 P1-1）
  const emoji: MonsterFaceView = { kind: 'emoji', emoji: art.emoji }
  if (art.image === undefined) return emoji
  const set = catalog.monsters[art.image]
  if (set === undefined) return emoji
  const files = artSetFiles(art.image, set)
  const usable = (name: string | null): string | null => {
    if (name === null) return null
    const found = urls[name]
    return found === undefined || failed.includes(found) ? null : found
  }
  const still = usable(files.full)
  if (still === null) return emoji
  // やられた顔は、ふつうの絵と同じ構図・同じ大きさなので、目の位置もそのまま使える
  const url = face === 'defeated' ? (usable(files.defeated) ?? still) : still
  const view = { aspect: set.aspect }
  const eyes = faceRegion(art.image, set)
  if (eyes === undefined) {
    // 全体を収める（幅か高さの長い方を丸に合わせ、下の中央にそろえる）
    const sizePct = view.aspect >= 1 ? 100 : 100 * view.aspect
    return { kind: 'image', url, sizePct, xPct: 50, yPct: 100 }
  }
  const width = Math.min(FACE_MAX, Math.max(FACE_MIN, eyes.rx * FACE_PER_EYES))
  const cx = eyes.x
  const cy = eyes.y + eyes.ry * FACE_BELOW_EYES
  // 絵の大きさ（丸の幅を1として）：横 zx、縦 zy
  const zx = 1 / width
  const zy = zx / view.aspect
  // 背景の位置 p は「絵の p の点を丸の p の点に重ねる」ので、絵の c の点が丸の中心に来る p を解く
  const place = (c: number, z: number) =>
    z <= 1 ? 50 : Math.min(100, Math.max(0, ((c * z - 0.5) / (z - 1)) * 100))
  return {
    kind: 'image',
    url,
    sizePct: zx * 100,
    xPct: place(cx, zx),
    yPct: place(cy, zy),
  }
}
