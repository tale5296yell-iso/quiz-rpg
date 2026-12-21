// 手紙の手書きの字のゆれ（M22 の D5）。純粋関数。文字の位置から決まる値だけを使うので、毎回同じ形になる。
// 弱りは薄さで見せない（インクの色は全段階で同じ）。strong＝太く迷いがない、thin＝少し細く、ところどころ力が抜ける、
// shaky＝ここではじめて、かすかな震えと行の乱れ（5章から。いその指摘 2026-12-17：はっきり震わせると狙いが見えすぎて
// オチが読めてしまう。「少し弱々しくなってきた」くらいに抑える）。はっきりした震えは faint（9章から）に回す。
// 値の元は見本 prototype/v1.0/letter.html。

import { isRubySeg, parseFurigana } from '../data/furigana.ts'
import type { LetterStage } from '../text/story.ts'

export type Hand = {
  /** 線の太さ（足すふちの幅。px） */
  readonly stroke: number
  /** 線のふちのゆがみ（SVG フィルターの強さ）と細かさ */
  readonly edge: number
  readonly grain: number
  /** 1字ごとの傾き（度）・上下（px）・大きさのゆれ（割合） */
  readonly tilt: number
  readonly rise: number
  readonly scale: number
  /** 行の傾き（度）と、行ごとのゆれ */
  readonly slope: number
  readonly slopeJitter: number
  /** 字の大きさ（px） */
  readonly size: number
  /** 語の終わりで力が抜ける割合（0〜1） */
  readonly fading: number
}

const STRONG: Hand = {
  stroke: 1.25,
  edge: 1,
  grain: 0.05,
  tilt: 1.3,
  rise: 0.6,
  scale: 0.035,
  slope: -0.4,
  slopeJitter: 0.15,
  size: 22.5,
  fading: 0,
}
/**
 * はっきり震える字（M22 の見本 prototype/v1.0/letter.html の、もとの shaky の値）。いまは faint の仮の値。
 * 9章で faint を作るときは、SHAKY との間くらいから始め、ここまでの震えは 11〜12章（読めるのは「おおきく なったな」
 * だけ）に取っておく（8章 → 9章で急に跳ねると、また狙いが見えすぎる。2026-12-17 のシナリオ役の推奨）
 */
export const TREMBLING: Hand = {
  stroke: 0.62,
  edge: 4.2,
  grain: 0.1,
  tilt: 4.6,
  rise: 2.6,
  scale: 0.1,
  slope: 1.3,
  slopeJitter: 0.8,
  size: 21.5,
  fading: 0.3,
}

/** かすかに震える字（5〜8章）。thin より少しゆれと行の乱れが増えるが、ひと目で「震えている」とは分からない程度 */
const SHAKY: Hand = {
  stroke: 0.58,
  edge: 1.8,
  grain: 0.06,
  tilt: 2.3,
  rise: 1.2,
  scale: 0.055,
  slope: 0.35,
  slopeJitter: 0.35,
  size: 21.5,
  fading: 0.26,
}

/**
 * はっきり震える字（9章から。M28）。SHAKY と TREMBLING の間くらいから始め、線のふちのゆがみは はっきり上げる
 * （8章 → 9章で「震えている」と分かる段。TREMBLING の強さは 11〜12章に取っておく）。値は仮公開で いそが見て決める
 */
const FAINT: Hand = {
  stroke: 0.6,
  edge: 3.7,
  grain: 0.08,
  tilt: 3.4,
  rise: 1.9,
  scale: 0.075,
  slope: 0.8,
  slopeJitter: 0.55,
  size: 21.5,
  fading: 0.28,
}

/** 段階ごとの書きぶり。faint（9章から）と friend（13章から）は、そのエリアを作るときに決める（それまでは近い形） */
export const HANDS: Readonly<Record<LetterStage, Hand>> = {
  strong: STRONG,
  thin: {
    stroke: 0.6,
    edge: 1.1,
    grain: 0.05,
    tilt: 1.6,
    rise: 0.8,
    scale: 0.045,
    slope: -0.1,
    slopeJitter: 0.2,
    size: 21.5,
    fading: 0.22,
  },
  shaky: SHAKY,
  faint: FAINT,
  friend: STRONG,
}

export type Glyph = {
  readonly ch: string
  readonly stroke: number
  readonly rise: number
  readonly tilt: number
  readonly scale: number
  /** 右の字との間（em） */
  readonly gap: number
}
/** 字のかたまり。ruby があれば、その上に活字のふりがな */
export type GlyphGroup = { readonly glyphs: readonly Glyph[]; readonly ruby: string | null }
export type HandWord = readonly GlyphGroup[]
export type HandLine = {
  readonly words: readonly HandWord[]
  readonly slope: number
  readonly indent: number
  /** 最後の行（父より）は右に寄せる */
  readonly sign: boolean
}

/** 位置から決まる -1〜1 の値 */
export function wobble(a: number, b: number): number {
  let x = Math.imul(a * 374761393 + b * 668265263, 1274126177)
  x = (x ^ (x >>> 13)) >>> 0
  return (x % 2001) / 1000 - 1
}

const KANJI = /[一-鿿]/

/** 手紙の段落を、1字ずつの形にする */
export function handLines(lines: readonly string[], hand: Hand): HandLine[] {
  let at = 0
  let wordAt = 0
  return lines.map((line, i) => {
    const words = line
      .split(' ')
      .filter((w) => w !== '')
      .map((word): HandWord => {
        wordAt += 1
        const parsed = parseFurigana(word)
        const segs = parsed.ok ? parsed.segs : [{ t: word }]
        const total = segs.reduce((s, g) => s + [...(isRubySeg(g) ? g.base : g.t)].length, 0)
        const fades = (wobble(wordAt, 21) + 1) / 2 < hand.fading
        let inWord = 0
        const glyph = (ch: string): Glyph => {
          at += 1
          const t = total > 1 ? inWord / (total - 1) : 0
          inWord += 1
          const drop = fades ? hand.stroke * 0.95 * t : 0
          return {
            ch,
            stroke: Math.max(0.08, hand.stroke * (1 + wobble(at, 5) * 0.12) - drop),
            rise: wobble(at, 2) * hand.rise + (fades ? t * 1.2 : 0),
            tilt: wobble(at, 1) * hand.tilt,
            // 漢字は少し大きく、かなは少し小さく
            scale: (1 + wobble(at, 3) * hand.scale) * (KANJI.test(ch) ? 1.05 : 0.95),
            gap: wobble(at, 4) * 0.03 - 0.02,
          }
        }
        return segs.map((seg) =>
          isRubySeg(seg)
            ? { glyphs: [...seg.base].map(glyph), ruby: seg.ruby }
            : { glyphs: [...seg.t].map(glyph), ruby: null },
        )
      })
    return {
      words,
      slope: hand.slope + wobble(i + 2, 9) * hand.slopeJitter,
      indent: Math.abs(wobble(i, 7) * hand.slopeJitter * 6),
      sign: i === lines.length - 1,
    }
  })
}

/** 手紙で使う字（ふりがなは活字なので入れない）。pnpm letter-font が、この字だけの書体を作る */
export function letterGlyphs(letters: readonly { readonly lines: readonly string[] }[]): string {
  const chars = letters.flatMap(({ lines }) =>
    handLines(lines, STRONG).flatMap((l) =>
      l.words.flatMap((w) => w.flatMap((g) => g.glyphs.map((x) => x.ch))),
    ),
  )
  return [...new Set(chars)].sort().join('')
}
