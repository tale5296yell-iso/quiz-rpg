// 経験値の表を Lv60 まで延ばす計算（M20 の D6・P4、いその決定 Q10「計算で作る」）。
// エリアを1周ずつ遊んだときに入る経験値の見込みを足し上げ、各エリアのぬしに着く Lv が なめらかに上がり、
// エリア16 で targetArrival になる表を作る。その先は、エリア16 を grindPasses 周 遊ぶと Lv が grindLevels 上がる伸びで上限まで。
// Lv15 までの表（M19）は変えない。仮のエリア4〜16 の値は、この計算の中だけで使う（コンテンツにも sim にも入れない）。

export type ExpTableInput = {
  /** 今の表（Lv15 まで。変えない） */
  readonly base: readonly number[]
  /** 本番のエリア（森・洞窟・遺跡）の1周の経験値（ザコの数 × 経験値の平均 ＋ ぬし） */
  readonly areaExp: readonly number[]
  /** 本番の最後のエリアの ぬしの経験値（ぬしに「着く」ときは、そのエリアのぬしの分を除く） */
  readonly bossExp: readonly number[]
  /** エリアの数（16） */
  readonly areaCount: number
  /** エリア4 から先、1周の経験値を前のエリアの何倍にするか（M17 の値の決まり 約1.2） */
  readonly growth: number
  /** 本番の最後のエリアの ぬしに着く Lv（M19 の sim：遺跡 13） */
  readonly lastRealArrival: number
  /** エリア16 の ぬしに、1周ずつ遊んで着く Lv */
  readonly targetArrival: number
  /** エリア16 を何周 遊ぶと… */
  readonly grindPasses: number
  /** …Lv がいくつ上がるか（エリア16 の目安 Lv45〜50 に届かせる） */
  readonly grindLevels: number
  /** レベルの上限 */
  readonly maxLevel: number
}

/** エリアごとの「ぬしに着くときの累計経験値」と、エリアの1周の経験値（エリア1 から areaCount まで） */
export function arrivalExp(input: ExpTableInput): { arrival: number[]; perArea: number[] } {
  const perArea: number[] = []
  const bosses: number[] = []
  for (let i = 0; i < input.areaCount; i += 1) {
    const real = input.areaExp[i]
    const prev = perArea[i - 1] ?? 0
    perArea.push(real ?? prev * input.growth)
    const boss = input.bossExp[i]
    const prevBoss = bosses[i - 1] ?? 0
    bosses.push(boss ?? prevBoss * input.growth)
  }
  const arrival: number[] = []
  let total = 0
  for (let i = 0; i < input.areaCount; i += 1) {
    const area = perArea[i] ?? 0
    arrival.push(total + area - (bosses[i] ?? 0))
    total += area
  }
  return { arrival, perArea }
}

/** 累計経験値 → Lv（小数。表の間は直線で） */
export function fractionalLevel(table: readonly number[], exp: number): number {
  for (let i = table.length - 1; i >= 0; i -= 1) {
    const need = table[i] ?? 0
    if (exp >= need) {
      const next = table[i + 1]
      if (next === undefined) return i + 1
      return i + 1 + (exp - need) / (next - need)
    }
  }
  return 1
}

/**
 * Lv60 までの表（index = Lv − 1 の累計の必要経験値）。
 * 1. Lv15 までは base のまま
 * 2. 本番の最後のエリアの次（エリア4）から エリア16 まで、ぬしに着く Lv を lastRealArrival → targetArrival の直線にし、
 *    その点（Lv, 累計）の間を、経験値の対数で直線につないで整数の Lv の必要量を出す
 * 3. targetArrival から先は、増え方を一定の倍率 g にし、エリア16 を grindPasses 周で grindLevels 上がる g を二分法で求める
 */
export function buildExpTable(input: ExpTableInput): number[] {
  const { arrival, perArea } = arrivalExp(input)
  const realCount = input.areaExp.length
  const steps = input.areaCount - realCount
  const anchors: { level: number; exp: number }[] = [
    { level: input.base.length, exp: input.base.at(-1) ?? 0 },
  ]
  for (let k = 1; k <= steps; k += 1) {
    const level =
      input.lastRealArrival + ((input.targetArrival - input.lastRealArrival) * k) / steps
    const exp = arrival[realCount - 1 + k] ?? 0
    if (level > input.base.length) anchors.push({ level, exp })
  }
  const table = [...input.base]
  for (let lv = input.base.length + 1; lv <= input.targetArrival; lv += 1) {
    const hi = anchors.findIndex((a) => a.level >= lv)
    const b = anchors[hi] ?? anchors.at(-1)
    const a = anchors[Math.max(0, hi - 1)] ?? anchors[0]
    if (a === undefined || b === undefined) break
    const t = b.level === a.level ? 1 : (lv - a.level) / (b.level - a.level)
    const exp = Math.exp(Math.log(a.exp) + (Math.log(b.exp) - Math.log(a.exp)) * t)
    table.push(Math.round(exp / 10) * 10)
  }
  // 周回の伸び：エリア16 を grindPasses 周 遊ぶ経験値で grindLevels 上がる倍率 g
  const lastInc = (table.at(-1) ?? 0) - (table.at(-2) ?? 0)
  const want = (perArea.at(-1) ?? 0) * input.grindPasses
  const sum = (g: number) => {
    let s = 0
    let d = lastInc
    for (let i = 0; i < input.grindLevels; i += 1) {
      d *= g
      s += d
    }
    return s
  }
  let lo = 1
  let hi = 1.5
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2
    if (sum(mid) < want) lo = mid
    else hi = mid
  }
  const g = (lo + hi) / 2
  let d = lastInc
  while (table.length < input.maxLevel) {
    d *= g
    table.push(Math.round(((table.at(-1) ?? 0) + d) / 10) * 10)
  }
  return table
}

/**
 * 今の表の作り方（M20 の D6。仮：エリア16 のぬしに1周ずつで Lv37、6周で Lv47。K15 で いそが選ぶ）。
 * 本番のエリアの値は、森・洞窟・遺跡の「ザコの数 × 経験値の平均 ＋ ぬし」（2026-12-11 の値）
 */
export const EXP_TABLE_PLAN: ExpTableInput = {
  base: [0, 8, 24, 45, 70, 98, 135, 180, 235, 300, 380, 470, 570, 680, 800],
  areaExp: [123.8, 198.8, 245.1],
  bossExp: [30, 50, 70],
  areaCount: 16,
  growth: 1.2,
  lastRealArrival: 13,
  targetArrival: 37,
  grindPasses: 6,
  grindLevels: 10,
  maxLevel: 60,
}

/**
 * 笛で新しく来た子の Lv（エリアごと。M20 の D3、いその決定 2026-12-11「そのエリアの入口の Lv」）。
 * エリア1 は 1。エリア n は、1周ずつ遊んで エリア n−1 の ぬしを倒したときの Lv（小数を切り捨て）
 */
export function joinLevels(input: ExpTableInput, table: readonly number[]): number[] {
  const { arrival, perArea } = arrivalExp(input)
  return arrival.map((_, i) => {
    if (i === 0) return 1
    const throughPrev = perArea.slice(0, i).reduce((s, v) => s + v, 0)
    return Math.max(1, Math.floor(fractionalLevel(table, throughPrev)))
  })
}
