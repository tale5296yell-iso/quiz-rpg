import { describe, expect, it } from 'vitest'
import { BALANCE } from '../game/balance.ts'
import { checkQuestion, normalizeForCompare } from './checkQuestion.ts'
import type { QuestionBody } from './schema.ts'

const base: QuestionBody = {
  genre: 'ikimono',
  stars: 1,
  text: '{日本|にほん}で いちばん たかい やまは？',
  correct: '{富士山|ふじさん}',
  wrong: ['{高尾山|たかおさん}', '{阿蘇山|あそさん}', '{浅間山|あさまやま}'],
  explanation: '{富士山|ふじさん}は 3776メートル。',
}

function issuesOf(patch: Partial<QuestionBody>) {
  return checkQuestion({ ...base, ...patch }, BALANCE)
}

function levels(patch: Partial<QuestionBody>) {
  return issuesOf(patch).map((issue) => `${issue.level}:${issue.field}`)
}

describe('checkQuestion', () => {
  it('正しい問題には何も出ない', () => {
    expect(issuesOf({})).toEqual([])
  })

  it('ふりがな記法の誤りはエラー', () => {
    expect(levels({ text: '{日本|にほん で' })).toContain('error:text')
    expect(levels({ wrong: ['a', 'b', 'c}'] })).toContain('error:wrong3')
  })

  it('選択肢が表示の上で重複したらエラー（記法・全角半角・空白の違いは同じとみなす）', () => {
    expect(levels({ correct: 'ABC', wrong: ['ＡＢＣ', 'x', 'y'] })).toContain('error:-')
    expect(levels({ correct: '{富士山|ふじさん}', wrong: ['富 士 山', 'x', 'y'] })).toContain(
      'error:-',
    )
  })

  it('制御文字・半角の " ・NFC でない文字はエラー', () => {
    expect(levels({ text: 'a\tb' })).toContain('error:text')
    expect(levels({ explanation: 'a\nb' })).toContain('error:explanation')
    expect(levels({ correct: '"apple"' })).toContain('error:correct')
    expect(levels({ text: 'が' })).toContain('error:text') // が の分解された形
  })

  it('noRubyInChoices の問題で、選択肢にふりがながあればエラー（問題文はよい）', () => {
    const flags: QuestionBody['flags'] = ['noRubyInChoices', 'allowBareKanji']
    expect(levels({ flags })).toContain('error:correct')
    const wrong: QuestionBody['wrong'] = ['松', '梅', '杉']
    const ok = { flags, correct: '桜', wrong }
    expect(levels(ok)).toEqual([])
  })

  it('記法の外の漢字は警告。allowBareKanji で抑える', () => {
    expect(levels({ text: '日本で いちばん たかい 山は？' })).toEqual(['warning:text'])
    expect(levels({ text: '日本で いちばん たかい 山は？', flags: ['allowBareKanji'] })).toEqual([])
  })

  it('文字数の上限を超えたら警告（表示文字のコードポイントで数える）', () => {
    const long = 'あ'.repeat(BALANCE.contentLimits.questionText + 1)
    expect(levels({ text: long })).toEqual(['warning:text'])
    const justLimit = '🐻'.repeat(BALANCE.contentLimits.choice)
    expect(levels({ correct: justLimit })).toEqual([])
    expect(levels({ correct: `${justLimit}あ` })).toEqual(['warning:correct'])
    // ふりがなは数えない
    const ruby = '{日|ひ}'.repeat(BALANCE.contentLimits.choice)
    expect(levels({ correct: ruby })).toEqual([])
  })

  it('上限は balance で差し替えられる', () => {
    const balance = { ...BALANCE, contentLimits: { ...BALANCE.contentLimits, explanation: 3 } }
    expect(checkQuestion(base, balance).map((issue) => issue.field)).toEqual(['explanation'])
  })

  it('前後の空白、表計算ソフトが式とみなす先頭の文字は警告', () => {
    expect(levels({ text: ' なに？' })).toEqual(['warning:text'])
    for (const head of ['=', '+', '-', '@', "'"]) {
      expect(levels({ correct: `${head}1` })).toEqual(['warning:correct'])
    }
  })

  it('時期によって答えが変わりやすい語は警告', () => {
    expect(levels({ text: 'げんざいの せかいいち たかい ビルは？' })).toEqual(['warning:text'])
    expect(levels({ text: '{最新|さいしん}の でんしゃは？' })).toEqual(['warning:text'])
    expect(levels({ text: '{人口|じんこう}が いちばん おおい くには？' })).toEqual(['warning:text'])
    expect(levels({ text: 'じんこうえいせいは なにを する？' })).toEqual([])
    expect(levels({ text: 'いまから 100ねん まえは？' })).toEqual([])
  })
})

describe('normalizeForCompare', () => {
  it('記法を外し、NFKC で正規化し、空白を除く。不正な記法なら null', () => {
    expect(normalizeForCompare('{日本|にほん} の ＡＢＣ')).toBe('日本のABC')
    expect(normalizeForCompare('{日本|')).toBeNull()
  })
})
