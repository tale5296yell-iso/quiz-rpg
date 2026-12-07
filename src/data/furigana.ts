// ふりがな記法 {漢字|かんじ} のパーサー（design.md 8.6）。
// 検証（scripts）と画面（M3 の <Ruby>）の両方から使う。Vite にも DOM にも依存しない。
//
// 決まり：
// - 親文字（| の左）は1文字以上で、{ | } \ を含まない
// - 読み（| の右）は、ひらがな・カタカナ・長音記号だけ
// - 入れ子は禁止。記法の中では \ を使えない
// - 記法の外で { | } \ を文字として書くときは、\{ \| \} \\ とエスケープする

export type TextSeg = { readonly t: string }
export type RubySeg = { readonly base: string; readonly ruby: string }
export type Seg = TextSeg | RubySeg

export type FuriganaError = { readonly index: number; readonly message: string }
export type ParseResult =
  | { readonly ok: true; readonly segs: readonly Seg[] }
  | { readonly ok: false; readonly error: FuriganaError }

const READING = /^[ぁ-ゖァ-ヺー]+$/u
const SPECIAL = new Set(['{', '|', '}', '\\'])
/** 漢字（〇 は Han に含まれるが、〇× の記号として使うので除く） */
const HAN = /(?!〇)\p{Script=Han}/gu

export function isRubySeg(seg: Seg): seg is RubySeg {
  return 'base' in seg
}

/** 読みに使える文字だけでできているか */
export function isValidReading(ruby: string): boolean {
  return READING.test(ruby)
}

function fail(index: number, message: string): ParseResult {
  return { ok: false, error: { index, message } }
}

/**
 * 記法つきの文字列を、文字の部分とルビの部分に分ける。
 * 返す segs は正規形（文字の部分が連続せず、空の文字の部分がない）。
 */
export function parseFurigana(src: string): ParseResult {
  const segs: Seg[] = []
  let text = ''
  const flush = () => {
    if (text !== '') {
      segs.push({ t: text })
      text = ''
    }
  }

  let i = 0
  while (i < src.length) {
    const ch = src.charAt(i)
    if (ch === '\\') {
      const next = src.charAt(i + 1)
      if (next !== '' && SPECIAL.has(next)) {
        text += next
        i += 2
        continue
      }
      return fail(i, '「\\」のあとには { | } \\ のどれかを書きます（エスケープ）')
    }
    if (ch === '|' || ch === '}') {
      return fail(i, `記法の外に「${ch}」があります。文字として書くときは「\\${ch}」とします`)
    }
    if (ch !== '{') {
      text += ch
      i += 1
      continue
    }

    // { から } までを読む
    let bar = -1
    let j = i + 1
    for (; j < src.length; j++) {
      const c = src.charAt(j)
      if (c === '}') break
      if (c === '{') return fail(j, '記法の中に「{」があります（入れ子はできません）')
      if (c === '\\') return fail(j, '記法の中では「\\」を使えません')
      if (c === '|') {
        if (bar >= 0) return fail(j, '記法の中に「|」が2つ以上あります')
        bar = j
      }
    }
    if (j >= src.length) return fail(i, '「{」に対応する「}」がありません')
    if (bar < 0) return fail(i, '記法の中に「|」がありません（{漢字|かんじ} の形で書きます）')
    const base = src.slice(i + 1, bar)
    const ruby = src.slice(bar + 1, j)
    if (base === '') return fail(i, '親文字（「|」の左）が空です')
    if (ruby === '') return fail(i, '読み（「|」の右）が空です')
    if (!isValidReading(ruby)) {
      return fail(bar + 1, `読み「${ruby}」に、ひらがな・カタカナ・ー 以外の文字があります`)
    }
    flush()
    segs.push({ base, ruby })
    i = j + 1
  }
  flush()
  return { ok: true, segs }
}

function escapeText(t: string): string {
  let out = ''
  for (const ch of t) {
    out += SPECIAL.has(ch) ? `\\${ch}` : ch
  }
  return out
}

/**
 * 分けたものを記法の文字列に戻す。parseFurigana の逆。
 * 正規形でない入力や、親文字・読みが決まりに合わない入力には例外を投げる。
 */
export function stringifyFurigana(segs: readonly Seg[]): string {
  let out = ''
  let prevWasText = false
  for (const seg of segs) {
    if (isRubySeg(seg)) {
      if (seg.base === '' || [...seg.base].some((ch) => SPECIAL.has(ch))) {
        throw new Error(`親文字が決まりに合いません: ${seg.base}`)
      }
      if (!isValidReading(seg.ruby)) {
        throw new Error(`読みが決まりに合いません: ${seg.ruby}`)
      }
      out += `{${seg.base}|${seg.ruby}}`
      prevWasText = false
    } else {
      if (seg.t === '') throw new Error('空の文字の部分があります（正規形ではありません）')
      if (prevWasText) throw new Error('文字の部分が続いています（正規形ではありません）')
      out += escapeText(seg.t)
      prevWasText = true
    }
  }
  return out
}

function parseOrThrow(src: string): readonly Seg[] {
  const result = parseFurigana(src)
  if (!result.ok) {
    throw new Error(`ふりがな記法の誤り（${result.error.index}文字目）: ${result.error.message}`)
  }
  return result.segs
}

/** 漢字モードの見え方（読みを外し、エスケープを戻した文字列）。不正な記法なら例外 */
export function toPlainText(src: string): string {
  return parseOrThrow(src)
    .map((seg) => (isRubySeg(seg) ? seg.base : seg.t))
    .join('')
}

/** ルビの部分の一覧（確認用 TSV の「よみ」列に使う）。不正な記法なら例外 */
export function listReadings(src: string): RubySeg[] {
  return parseOrThrow(src).filter(isRubySeg)
}

/** 記法の外（文字の部分）に残った漢字。ふりがなの付け忘れの検出に使う */
export function findBareKanji(segs: readonly Seg[]): string[] {
  return segs.flatMap((seg) => (isRubySeg(seg) ? [] : (seg.t.match(HAN) ?? [])))
}
