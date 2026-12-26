// 手紙の手書きの字のゆれ（M22 の D5）。純粋関数。文字の位置から決まる値だけを使うので、毎回同じ形になる。
// インクの色は固定。確認用台本で決めた章ごとの筆圧・行の傾き・線の揺れを使う。
import { isRubySeg, parseFurigana } from '../data/furigana.ts'
import { letterPhrases } from '../text/letterPhrases.ts'
import type { LetterStage, StoryLetter } from '../text/story.ts'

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

/** 線をかすれさせずに、ペン先の細さと行の乱れを少しずつ変える。 */
function pen(stroke: number, slope: number, edge: number): Hand {
  const progress = (1.22 - stroke) / 0.72
  return {
    stroke,
    slope,
    edge,
    grain: 0.076,
    tilt: 1.3 + 1.9 * progress,
    rise: 0.6 + 1.1 * progress,
    scale: 0.035 + 0.035 * progress,
    slopeJitter: 0.15 + 0.33 * progress,
    size: 22.5 - progress,
    fading: 0.21 * progress,
  }
}

const PENS = [
  pen(1.22, -0.35, 0),
  pen(1.17, -0.32, 0),
  pen(1.09, -0.28, 0.5),
  pen(1, -0.22, 0.7),
  pen(0.92, -0.14, 0.95),
  pen(0.85, -0.06, 1.15),
  pen(0.78, 0.04, 1.4),
  pen(0.71, 0.14, 1.7),
  pen(0.64, 0.24, 2),
  pen(0.57, 0.36, 2.4),
  pen(0.5, 0.49, 2.9),
  pen(0.45, 0.59, 3.15),
] as const

/** 開発用の比較画面では段階ごとの見本を選べる */
export const HANDS: Readonly<Record<LetterStage, Hand>> = {
  strong: PENS[0],
  thin: PENS[2],
  shaky: PENS[4],
  faint: PENS[8],
  trembling: PENS[10],
  // 代筆は筆の止め・払いがはっきりした佑字 肅。わずかに右上がりで、父のように書き終わりで力が抜けない。
  friend: {
    stroke: 0.38,
    edge: 0.65,
    grain: 0.076,
    tilt: 2.1,
    rise: 0.85,
    scale: 0.045,
    slope: -0.64,
    slopeJitter: 0.24,
    size: 24,
    fading: 0,
  },
}

export const handForLetter = (letter: StoryLetter): Hand =>
  PENS[letter.chapter - 1] ?? HANDS[letter.stage]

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

/** 筆跡が決まってから文節に分ける。ルビの親文字は常にひとまとまり。 */
function wrapWord(word: HandWord): HandWord[] {
  const text = word.flatMap((group) => group.glyphs.map((g) => g.ch)).join('')
  const phrases = text
    .replaceAll(/([、。])(?![」』])/gu, '$1 ')
    .trimEnd()
    .split(' ')
    .flatMap((part) => letterPhrases.get(part) ?? [part])
  if (phrases.length === 1) return [word]

  const result: HandWord[] = []
  let phrase: GlyphGroup[] = []
  let size = 0
  for (const group of word) {
    const units =
      group.ruby === null ? group.glyphs.map((g) => ({ glyphs: [g], ruby: null })) : [group]
    for (const unit of units) {
      phrase.push(unit)
      size += unit.glyphs.length
      if (size !== phrases[result.length]?.length) continue
      result.push(phrase)
      phrase = []
      size = 0
    }
  }
  if (phrase.length > 0) result.push(phrase)
  return result
}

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
      words: words.flatMap(wrapWord),
      slope: hand.slope + wobble(i + 2, 9) * hand.slopeJitter,
      indent: Math.abs(wobble(i, 7) * hand.slopeJitter * 6),
      sign: lines.length > 1 && i === lines.length - 1,
    }
  })
}

/** 手紙で使う字（ふりがなは活字なので入れない）。pnpm letter-font が、この字だけの書体を作る */
export function letterGlyphs(letters: readonly { readonly lines: readonly string[] }[]): string {
  const chars = letters.flatMap(({ lines }) =>
    handLines(lines, HANDS.strong).flatMap((l) =>
      l.words.flatMap((w) => w.flatMap((g) => g.glyphs.map((x) => x.ch))),
    ),
  )
  return [...new Set(chars)].sort().join('')
}
