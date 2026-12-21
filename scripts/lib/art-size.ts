// ザコ・レアの絵が、戦闘の画面で小さく見えないかを数で知らせる（M26 の D7。M25 の P12 の続き）。純粋関数。
// 絵を読むのは scripts/art.ts の `pnpm art --size`。ここは数を受け取って計算するだけ（テストは数の入力だけで固定する）。
//
// 指標は2つ：
//   ① 画面に占める面積 ＝ 不透明な画素の割合 × min(a/b, b/a) × scale²
//      a は絵の縦横比（幅÷高さ）、b は戦闘の画面のザコの枠の縦横比。絵は枠の幅と高さの両方に収めるので
//      （monsterArt.css の .monster-art-frame）、枠に占める割合は min(a/b, b/a)
//   ② 顔の大きさ ＝ 目のだ円の高さ（ry×2。絵の高さに対する割合）× 枠に合わせた絵の高さ（枠の高さに対する割合）× scale
//      持ち物の大きい子（回し車・トロッコ）は、面積は大きく出ても顔は小さい。面積だけでは見落とす（M26 の計画レビュー G5）
// どちらも「知らせるだけ」。scale を書くのは人が画面で確かめてから（M25 では案より少し大きめが自然だった）。

/** 1体の絵の数（pnpm art --size が測る） */
export type ArtSizeInput = {
  /** モンスターの ID（表に出す名前） */
  readonly id: string
  /** エリアの ID */
  readonly areaId: string
  /** ザコかレアか（平均はザコだけで取る） */
  readonly kind: 'zako' | 'rare'
  /** 不透明な画素（アルファ > OPAQUE_ALPHA）の割合（0〜1） */
  readonly opaqueRatio: number
  /** 絵の縦横比（幅÷高さ） */
  readonly aspect: number
  /** 戦闘での倍率（battleScale → scale → 1） */
  readonly scale: number
  /** 目のだ円の縦の半径（絵の高さに対する割合）。目の座標がまだなければ null */
  readonly eyesRy: number | null
}

/** 知らせる目安：ほかのエリアのザコの平均から、これより小さい（割合）と知らせる（仮） */
export const ART_SIZE_WARN_RATIO = 0.15
/** そろえる scale の案の上限（1.3 を越える scale は戦闘の画面だけで効くので、案は 1.3 まで。schema.ts の ART_SCALE_MAX は 1.6） */
export const ART_SIZE_MAX_SCALE = 1.3
/** scale の案を丸める刻み */
const SCALE_STEP = 0.05

/** 枠に合わせた絵の高さ（枠の高さに対する割合）。横長の絵は幅で決まり、高さが縮む */
export function fittedHeight(aspect: number, frameAspect: number): number {
  return aspect <= frameAspect ? 1 : frameAspect / aspect
}

/** ① 画面に占める面積（枠の面積に対する割合） */
export function screenArea(input: ArtSizeInput, frameAspect: number): number {
  const fit = Math.min(input.aspect / frameAspect, frameAspect / input.aspect)
  return input.opaqueRatio * fit * input.scale ** 2
}

/** ② 顔の大きさ（枠の高さに対する目のだ円の高さ）。目の座標がなければ null */
export function faceSize(input: ArtSizeInput, frameAspect: number): number | null {
  if (input.eyesRy === null) return null
  return input.eyesRy * 2 * fittedHeight(input.aspect, frameAspect) * input.scale
}

const mean = (values: readonly number[]): number | null =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length

/** 刻みに切り上げる（平均に届く倍率なので、切り上げ） */
const roundUpScale = (value: number): number =>
  Math.round(Math.ceil(value / SCALE_STEP - 1e-9) * SCALE_STEP * 100) / 100

export type ArtSizeRow = {
  readonly input: ArtSizeInput
  readonly area: number
  readonly face: number | null
  /** ほかのエリアのザコの平均に対する割合（1 で平均と同じ）。比べる相手がなければ null */
  readonly areaVsOthers: number | null
  readonly faceVsOthers: number | null
  /** 小さく見えるかも（どちらかの指標が −15% より下） */
  readonly small: boolean
  /** そろえる scale の案（平均に届く倍率。上限 1.3）。small でなければ null */
  readonly proposedScale: number | null
}

export type ArtSizeAreaRow = {
  readonly areaId: string
  readonly area: number | null
  readonly face: number | null
  readonly areaVsOthers: number | null
  readonly faceVsOthers: number | null
  readonly small: boolean
}

export type ArtSizeReport = {
  readonly rows: readonly ArtSizeRow[]
  readonly areas: readonly ArtSizeAreaRow[]
}

/** ほかのエリアのザコの、面積と顔の平均 */
function othersMean(
  computed: readonly { input: ArtSizeInput; area: number; face: number | null }[],
  areaId: string,
): { area: number | null; face: number | null } {
  const others = computed.filter((c) => c.input.kind === 'zako' && c.input.areaId !== areaId)
  return {
    area: mean(others.map((c) => c.area)),
    face: mean(others.flatMap((c) => (c.face === null ? [] : [c.face]))),
  }
}

const vs = (value: number | null, base: number | null): number | null =>
  value === null || base === null || base === 0 ? null : value / base

/**
 * 全部の絵の数から、1体ごとの指標・ほかのエリアの平均との比・scale の案と、エリアごとの平均を出す。
 * 並びは入力の順のまま
 */
export function artSizeReport(
  inputs: readonly ArtSizeInput[],
  frameAspect: number,
  warnRatio = ART_SIZE_WARN_RATIO,
  maxScale = ART_SIZE_MAX_SCALE,
): ArtSizeReport {
  const computed = inputs.map((input) => ({
    input,
    area: screenArea(input, frameAspect),
    face: faceSize(input, frameAspect),
  }))
  const limit = 1 - warnRatio
  const rows = computed.map((c): ArtSizeRow => {
    const others = othersMean(computed, c.input.areaId)
    const areaVsOthers = vs(c.area, others.area)
    const faceVsOthers = vs(c.face, others.face)
    const small =
      (areaVsOthers !== null && areaVsOthers < limit) ||
      (faceVsOthers !== null && faceVsOthers < limit)
    if (!small) return { ...c, areaVsOthers, faceVsOthers, small, proposedScale: null }
    // 面積は scale の2乗、顔は scale に比例する。両方が平均に届く倍率（大きいほう）を案にする
    const byArea = areaVsOthers === null ? 0 : c.input.scale / Math.sqrt(areaVsOthers)
    const byFace = faceVsOthers === null ? 0 : c.input.scale / faceVsOthers
    const proposedScale = Math.min(maxScale, roundUpScale(Math.max(byArea, byFace)))
    return { ...c, areaVsOthers, faceVsOthers, small, proposedScale }
  })
  const areaIds = [...new Set(inputs.map((i) => i.areaId))]
  const areas = areaIds.map((areaId): ArtSizeAreaRow => {
    const own = computed.filter((c) => c.input.kind === 'zako' && c.input.areaId === areaId)
    const area = mean(own.map((c) => c.area))
    const face = mean(own.flatMap((c) => (c.face === null ? [] : [c.face])))
    const others = othersMean(computed, areaId)
    const areaVsOthers = vs(area, others.area)
    const faceVsOthers = vs(face, others.face)
    const small =
      (areaVsOthers !== null && areaVsOthers < limit) ||
      (faceVsOthers !== null && faceVsOthers < limit)
    return { areaId, area, face, areaVsOthers, faceVsOthers, small }
  })
  return { rows, areas }
}

/**
 * 戦闘の画面のザコの枠の縦横比を、battle.css の `.mon-stage { … width: min(…, calc(var(--mon-h) * 1.35)) }` から読む。
 * 枠の比を手で書き写すと、画面を直したときにずれるので、CSS から読む。見つからなければ null
 */
export function frameAspectFromCss(css: string): number | null {
  const block = /\n\.mon-stage \{([^}]*)\}/.exec(css)?.[1]
  if (block === undefined) return null
  const match = /width:[^;]*calc\(var\(--mon-h\) \* ([\d.]+)\)/.exec(block)
  const value = match?.[1] === undefined ? Number.NaN : Number(match[1])
  return Number.isFinite(value) && value > 0 ? value : null
}

const pct = (v: number | null): string => (v === null ? '—' : `${Math.round(v * 100)}%`)
const num = (v: number | null, digits = 3): string => (v === null ? '—' : v.toFixed(digits))

/** 表の文字（pnpm art --size が出す）。onlyAreaIds があれば、そのエリアの行だけを出す（平均は全部で取る） */
export function formatArtSizeReport(
  report: ArtSizeReport,
  frameAspect: number,
  onlyAreaIds: readonly string[] = [],
): string[] {
  const pick = (areaId: string) => onlyAreaIds.length === 0 || onlyAreaIds.includes(areaId)
  const lines = [
    `絵の大きさ（枠の縦横比 ${frameAspect}。面積＝不透明の割合×枠に占める割合×scale²、顔＝目のだ円の高さ×枠に合わせた高さ×scale。比はほかのエリアのザコの平均に対して）`,
    '| モンスター | エリア | 種類 | scale | 面積 | 比 | 顔 | 比 | 知らせ | scale の案 |',
    '|---|---|---|---|---|---|---|---|---|---|',
  ]
  for (const row of report.rows) {
    if (!pick(row.input.areaId)) continue
    lines.push(
      `| ${row.input.id} | ${row.input.areaId} | ${row.input.kind === 'zako' ? 'ザコ' : 'レア'} | ${row.input.scale} | ${num(row.area)} | ${pct(row.areaVsOthers)} | ${num(row.face)} | ${pct(row.faceVsOthers)} | ${row.small ? '小さく見えるかも' : ''} | ${row.proposedScale ?? ''} |`,
    )
  }
  lines.push(
    '',
    '| エリア | 面積の平均 | 比 | 顔の平均 | 比 | 知らせ |',
    '|---|---|---|---|---|---|',
  )
  for (const a of report.areas) {
    if (!pick(a.areaId)) continue
    lines.push(
      `| ${a.areaId} | ${num(a.area)} | ${pct(a.areaVsOthers)} | ${num(a.face)} | ${pct(a.faceVsOthers)} | ${a.small ? 'エリア全体が小さく見えるかも' : ''} |`,
    )
  }
  return lines
}
