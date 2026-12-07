import { describe, expect, it } from 'vitest'
import { at } from '../game/array.ts'
import { nextInt, type RngState, seedRng } from '../game/random.ts'
import {
  findBareKanji,
  listReadings,
  parseFurigana,
  type Seg,
  stringifyFurigana,
  toPlainText,
} from './furigana.ts'

function segsOf(src: string): readonly Seg[] {
  const result = parseFurigana(src)
  if (!result.ok) throw new Error(result.error.message)
  return result.segs
}

describe('parseFurigana：正しい記法', () => {
  it('文字とルビに分ける', () => {
    expect(segsOf('{日本|にほん}で{一番|いちばん}{高|たか}い{山|やま}は？')).toEqual([
      { base: '日本', ruby: 'にほん' },
      { t: 'で' },
      { base: '一番', ruby: 'いちばん' },
      { base: '高', ruby: 'たか' },
      { t: 'い' },
      { base: '山', ruby: 'やま' },
      { t: 'は？' },
    ])
  })

  it('空の文字列は空の配列', () => {
    expect(segsOf('')).toEqual([])
  })

  it('読みにはカタカナと長音記号も使える', () => {
    expect(segsOf('{珈琲|コーヒー}')).toEqual([{ base: '珈琲', ruby: 'コーヒー' }])
  })

  it('エスケープ \\{ \\| \\} \\\\ は文字になり、隣の文字とまとまる', () => {
    expect(segsOf('a\\{b\\|c\\}d\\\\e')).toEqual([{ t: 'a{b|c}d\\e' }])
  })

  it('サロゲートペアの文字（絵文字や𠮷）も扱える', () => {
    expect(segsOf('🐻と{𠮷|よし}')).toEqual([{ t: '🐻と' }, { base: '𠮷', ruby: 'よし' }])
  })
})

describe('parseFurigana：不正な記法はエラー', () => {
  const cases: readonly [string, string][] = [
    ['{日本|にほん', '閉じ括弧がない'],
    ['日本|にほん}', '単独の |'],
    ['日本}', '単独の }'],
    ['{日本}', '| がない'],
    ['{|にほん}', '親文字が空'],
    ['{日本|}', '読みが空'],
    ['{日本|nihon}', '読みにローマ字'],
    ['{日本|にほん。}', '読みに句点'],
    ['{日本|に ほん}', '読みに空白'],
    ['{日{本|ほん}|にほん}', '入れ子'],
    ['{日|に|ほん}', '| が2つ'],
    ['a\\b', '不正なエスケープ'],
    ['末尾\\', '末尾の \\'],
    ['{日\\{|にち}', '記法の中の \\'],
    ['{\\\\|かっこ}', '記法の中の \\\\'],
  ]
  for (const [src, label] of cases) {
    it(`${label}: ${src}`, () => {
      expect(parseFurigana(src).ok).toBe(false)
    })
  }

  it('エラーの位置を返す', () => {
    const result = parseFurigana('あいう}')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.index).toBe(3)
  })
})

describe('stringifyFurigana', () => {
  it('記法の外の特殊な文字をエスケープする', () => {
    expect(stringifyFurigana([{ t: 'a{b|c}\\' }, { base: '字', ruby: 'じ' }])).toBe(
      'a\\{b\\|c\\}\\\\{字|じ}',
    )
  })

  it('正規形でない入力や、決まりに合わない親文字・読みは例外', () => {
    expect(() => stringifyFurigana([{ t: '' }])).toThrow()
    expect(() => stringifyFurigana([{ t: 'a' }, { t: 'b' }])).toThrow()
    expect(() => stringifyFurigana([{ base: '', ruby: 'あ' }])).toThrow()
    expect(() => stringifyFurigana([{ base: '{', ruby: 'あ' }])).toThrow()
    expect(() => stringifyFurigana([{ base: '字', ruby: 'ji' }])).toThrow()
  })
})

describe('往復', () => {
  const TEXT_CHARS = ['あ', 'カ', '漢', 'a', ' ', '{', '|', '}', '\\', '？', '🐻']
  const BASE_CHARS = ['漢', '字', 'a', '1', '🐻', '𠮷']
  const RUBY_CHARS = ['あ', 'ん', 'カ', 'ー', 'ゖ', 'ヺ']

  function randomString(state: RngState, chars: readonly string[], maxLen: number) {
    let [len, s] = nextInt(state, 1, maxLen)
    let out = ''
    for (let i = 0; i < len; i++) {
      const [k, s2] = nextInt(s, 0, chars.length - 1)
      out += at(chars, k)
      s = s2
    }
    return [out, s] as const
  }

  /** ランダムな正規形の Seg[] */
  function randomSegs(state: RngState): readonly [Seg[], RngState] {
    let [count, s] = nextInt(state, 0, 6)
    const segs: Seg[] = []
    for (let i = 0; i < count; i++) {
      const prev = segs.at(-1)
      const [kind, s1] = nextInt(s, 0, 1)
      s = s1
      if (kind === 0 && (prev === undefined || 'base' in prev)) {
        const [t, s2] = randomString(s, TEXT_CHARS, 4)
        segs.push({ t })
        s = s2
      } else {
        const [base, s2] = randomString(s, BASE_CHARS, 3)
        const [ruby, s3] = randomString(s2, RUBY_CHARS, 4)
        segs.push({ base, ruby })
        s = s3
      }
    }
    return [segs, s]
  }

  it('正規形の Seg[] を文字列にして分け直すと、元に戻る（1000件）', () => {
    let s = seedRng(20261208)
    for (let n = 0; n < 1000; n++) {
      const [segs, next] = randomSegs(s)
      s = next
      expect(segsOf(stringifyFurigana(segs))).toEqual(segs)
    }
  })

  it('ランダムな文字列は「エラー」か「分けて戻すと元と同じ」のどちらか（5000件）', () => {
    const chars = ['{', '|', '}', '\\', '漢', 'か', 'a']
    let s = seedRng(42)
    let accepted = 0
    for (let n = 0; n < 5000; n++) {
      const [src, next] = randomString(s, chars, 8)
      s = next
      const result = parseFurigana(src)
      if (result.ok) {
        accepted += 1
        expect(stringifyFurigana(result.segs), src).toBe(src)
      }
    }
    // 受け付ける例も十分に含まれていること（テストが空回りしていない）
    expect(accepted).toBeGreaterThan(500)
  })
})

describe('表示用の関数', () => {
  it('toPlainText は読みを外し、エスケープを戻す', () => {
    expect(toPlainText('{日本|にほん}の\\{山\\}')).toBe('日本の{山}')
  })

  it('toPlainText は不正な記法で例外', () => {
    expect(() => toPlainText('{日本|')).toThrow()
  })

  it('listReadings はルビの部分を順に返す', () => {
    expect(listReadings('{日本|にほん}の{山|やま}')).toEqual([
      { base: '日本', ruby: 'にほん' },
      { base: '山', ruby: 'やま' },
    ])
  })

  it('findBareKanji は記法の外の漢字（々を含む）だけを返す', () => {
    expect(findBareKanji(segsOf('{日本|にほん}の山と人々'))).toEqual(['山', '人', '々'])
    expect(findBareKanji(segsOf('{日本|にほん}のやま'))).toEqual([])
    // 〇 は〇×の記号として使うので、漢字とみなさない
    expect(findBareKanji(segsOf('〇か×か？'))).toEqual([])
  })
})
