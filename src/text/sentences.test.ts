import { expect, it } from 'vitest'
import { toPlainText } from '../data/furigana.ts'
import { quizSentences } from './sentences.ts'

it('漢字の問題と解説は分かち書きを見せず、語の切れ目で折り返せる', () => {
  const text =
    'ヨーグルトの {表面|ひょうめん}に {出|で}て くる、{薄|うす}い {黄色|きいろ}の {液体|えきたい}の {名前|なまえ}は？'
  const result = toPlainText(quizSentences(text, 'kanji'))
  expect(result).toContain('表面に\u200b出て')
  expect(result.replaceAll('\u200b', '')).toBe(
    'ヨーグルトの表面に出てくる、薄い黄色の液体の名前は？',
  )
  expect(quizSentences(text, 'furigana')).toBe(text)
  expect(quizSentences('台に のせると、重さが 数字で 分かるよ。', 'kanji')).toBe(
    '台に\u200bのせると、重さが\u200b数字で\u200b分かるよ。',
  )
})

it('英語、空欄、算式、数字の区切りを保ち、文末で改行する', () => {
  const text = 'I （ ） swim. 25 × 3 × 4 は いくつ？ 上から {2番目|にばんめ}は？'
  expect(quizSentences(text, 'kanji')).toBe(
    'I （ ） swim. 25 × 3 × 4 は\u200bいくつ？\n上から {2番目|にばんめ}は？',
  )
})
