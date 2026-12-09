// さんすうの問題の構造（spec）と、答え・表示（design.md 5.4）。
// 答えは spec から計算するので、必ず正しい。小数は10倍した整数（tenths）で計算し、表示のときに小数に戻す。

export type SansuSpec =
  | { readonly kind: 'add'; readonly a: number; readonly b: number }
  | { readonly kind: 'sub'; readonly a: number; readonly b: number }
  | { readonly kind: 'mul'; readonly a: number; readonly b: number }
  | { readonly kind: 'div'; readonly a: number; readonly b: number }
  /** 小数のたし算（a・b は10倍した整数） */
  | { readonly kind: 'decimalAdd'; readonly a: number; readonly b: number }
  /** 小数のひき算（a・b は10倍した整数） */
  | { readonly kind: 'decimalSub'; readonly a: number; readonly b: number }
  /** 長方形の面積 */
  | { readonly kind: 'area'; readonly width: number; readonly height: number }
  /** 定価の percent% 引き */
  | { readonly kind: 'discount'; readonly price: number; readonly percent: number }
  /** 速さ × 時間 = 道のり */
  | { readonly kind: 'distance'; readonly speed: number; readonly hours: number }
  /** 道のり ÷ 時間 = 速さ */
  | { readonly kind: 'speed'; readonly distance: number; readonly hours: number }
  /** 1こ price 円を count こ買って、paid 円はらったときのおつり */
  | {
      readonly kind: 'change'
      readonly price: number
      readonly count: number
      readonly paid: number
    }
  /** 大きな数のかけ算（2桁×2桁、3桁×2桁） */
  | { readonly kind: 'mulLarge'; readonly a: number; readonly b: number }
  /** 4桁のひき算 */
  | { readonly kind: 'subLarge'; readonly a: number; readonly b: number }
  /** 小数 × 1桁の整数（a は10倍した整数） */
  | { readonly kind: 'decimalMul'; readonly a: number; readonly b: number }
  /** 定価の p1% 引きから、さらに p2% 引き */
  | {
      readonly kind: 'discountTwice'
      readonly price: number
      readonly p1: number
      readonly p2: number
    }
  /** 時速（km）を秒速（m）に直す */
  | { readonly kind: 'kmhToMps'; readonly kmh: number }
  /** 4つの数の平均 */
  | { readonly kind: 'average'; readonly values: readonly number[] }

/** 小数の問題か（値が10倍した整数） */
export function isDecimal(spec: SansuSpec): boolean {
  return spec.kind === 'decimalAdd' || spec.kind === 'decimalSub' || spec.kind === 'decimalMul'
}

/** 小数を10倍した整数で表すときの倍率 */
export const TENTHS = 10
/** 百分率の分母 */
export const PERCENT = 100
/** 1km のメートル */
export const METERS_PER_KM = 1000
/** 1時間の秒 */
export const SECONDS_PER_HOUR = 3600

/** 数の合計 */
export function sumOf(values: readonly number[]): number {
  return values.reduce((s, v) => s + v, 0)
}

/** 2回の割引の、1回目の後の値段 */
export function afterFirstDiscount(spec: { readonly price: number; readonly p1: number }): number {
  return (spec.price * (PERCENT - spec.p1)) / PERCENT
}

/** 答え（小数の問題は10倍した整数） */
export function answerOf(spec: SansuSpec): number {
  switch (spec.kind) {
    case 'add':
    case 'decimalAdd':
      return spec.a + spec.b
    case 'sub':
    case 'decimalSub':
      return spec.a - spec.b
    case 'mul':
      return spec.a * spec.b
    case 'div':
      return spec.a / spec.b
    case 'area':
      return spec.width * spec.height
    case 'discount':
      return (spec.price * (PERCENT - spec.percent)) / PERCENT
    case 'distance':
      return spec.speed * spec.hours
    case 'speed':
      return spec.distance / spec.hours
    case 'change':
      return spec.paid - spec.price * spec.count
    case 'mulLarge':
    case 'decimalMul':
      return spec.a * spec.b
    case 'subLarge':
      return spec.a - spec.b
    case 'discountTwice':
      return (afterFirstDiscount(spec) * (PERCENT - spec.p2)) / PERCENT
    case 'kmhToMps':
      return (spec.kmh * METERS_PER_KM) / SECONDS_PER_HOUR
    case 'average':
      return sumOf(spec.values) / spec.values.length
  }
}

/** 10倍した整数を小数の表記にする（3 → "0.3"、15 → "1.5"、20 → "2"） */
export function formatTenths(value: number): string {
  const whole = Math.floor(value / TENTHS)
  const tenth = value % TENTHS
  return tenth === 0 ? `${whole}` : `${whole}.${tenth}`
}

/** 値を、その問題の表記にする */
export function formatValue(spec: SansuSpec, value: number): string {
  return isDecimal(spec) ? formatTenths(value) : `${value}`
}

export type SansuText = {
  readonly text: string
  readonly explanation: string
}

/** 問題文と解説（ふりがな記法。記法の外に漢字を残さない） */
export function renderSansu(spec: SansuSpec): SansuText {
  const answer = formatValue(spec, answerOf(spec))
  switch (spec.kind) {
    case 'add':
      return {
        text: `${spec.a} + ${spec.b} は いくつ？`,
        explanation: `${spec.a} + ${spec.b} = ${answer}`,
      }
    case 'sub':
      return {
        text: `${spec.a} − ${spec.b} は いくつ？`,
        explanation: `${spec.a} − ${spec.b} = ${answer}`,
      }
    case 'mul':
      return {
        text: `${spec.a} × ${spec.b} は いくつ？`,
        explanation: `${spec.a} × ${spec.b} = ${answer}`,
      }
    case 'div':
      return {
        text: `${spec.a} ÷ ${spec.b} は いくつ？`,
        explanation: `${spec.b} × ${answer} = ${spec.a} だから、${spec.a} ÷ ${spec.b} = ${answer}`,
      }
    case 'decimalAdd': {
      const [a, b] = [formatTenths(spec.a), formatTenths(spec.b)]
      return { text: `${a} + ${b} は いくつ？`, explanation: `${a} + ${b} = ${answer}` }
    }
    case 'decimalSub': {
      const [a, b] = [formatTenths(spec.a), formatTenths(spec.b)]
      return { text: `${a} − ${b} は いくつ？`, explanation: `${a} − ${b} = ${answer}` }
    }
    case 'area':
      return {
        text: `たて ${spec.height}cm、よこ ${spec.width}cm の {長方形|ちょうほうけい}の {面積|めんせき}は なん{平方|へいほう}cm？`,
        explanation: `{面積|めんせき}は たて × よこ。${spec.height} × ${spec.width} = ${answer}`,
      }
    case 'discount': {
      const off = (spec.price * spec.percent) / PERCENT
      return {
        text: `${spec.price}{円|えん}の ${spec.percent}%{引|び}きは なん{円|えん}？`,
        explanation: `${spec.price}{円|えん}の ${spec.percent}%は ${off}{円|えん}。${spec.price} − ${off} = ${answer}`,
      }
    }
    case 'distance':
      return {
        text: `{時速|じそく} ${spec.speed}km で ${spec.hours}{時間|じかん} すすむと、なんkm すすむ？`,
        explanation: `{道|みち}のりは {速|はや}さ × {時間|じかん}。${spec.speed} × ${spec.hours} = ${answer}`,
      }
    case 'speed':
      return {
        text: `${spec.distance}km を ${spec.hours}{時間|じかん}で すすむ {速|はや}さは、{時速|じそく} なんkm？`,
        explanation: `{速|はや}さは {道|みち}のり ÷ {時間|じかん}。${spec.distance} ÷ ${spec.hours} = ${answer}`,
      }
    case 'change': {
      const total = spec.price * spec.count
      return {
        text: `1こ ${spec.price}{円|えん}の りんごを ${spec.count}こ かって、${spec.paid}{円|えん} はらうと、おつりは なん{円|えん}？`,
        explanation: `${spec.price} × ${spec.count} = ${total}{円|えん}。${spec.paid} − ${total} = ${answer}`,
      }
    }
    case 'mulLarge': {
      const ones = spec.b % TENTHS
      const tens = spec.b - ones
      return {
        text: `${spec.a} × ${spec.b} は いくつ？`,
        explanation: `${spec.a} × ${tens} = ${spec.a * tens}、${spec.a} × ${ones} = ${spec.a * ones}。あわせて ${answer}`,
      }
    }
    case 'subLarge':
      return {
        text: `${spec.a} − ${spec.b} は いくつ？`,
        explanation: `${spec.a} − ${spec.b} = ${answer}`,
      }
    case 'decimalMul': {
      const a = formatTenths(spec.a)
      return {
        text: `${a} × ${spec.b} は いくつ？`,
        explanation: `${spec.a} × ${spec.b} = ${spec.a * spec.b} だから、${a} × ${spec.b} = ${answer}`,
      }
    }
    case 'discountTwice':
      return {
        text: `${spec.price}{円|えん}の ${spec.p1}%{引|び}きから、さらに ${spec.p2}%{引|び}きすると なん{円|えん}？`,
        explanation: `${spec.p1}%{引|び}きで ${afterFirstDiscount(spec)}{円|えん}。その ${spec.p2}%{引|び}きで ${answer}{円|えん}`,
      }
    case 'kmhToMps':
      return {
        text: `{時速|じそく} ${spec.kmh}km は、{秒速|びょうそく} なんm？`,
        explanation: `1{時間|じかん}は 3600{秒|びょう}。${spec.kmh * METERS_PER_KM}m ÷ 3600 = ${answer}`,
      }
    case 'average':
      return {
        text: `${spec.values.join('、')} の 4つの {数|かず}の {平均|へいきん}は？`,
        explanation: `ぜんぶ たすと ${sumOf(spec.values)}。${sumOf(spec.values)} ÷ ${spec.values.length} = ${answer}`,
      }
  }
}
