import { describe, expect, it } from 'vitest'
import { storyText } from './glue.ts'

describe('物語の文の区切り', () => {
  for (const mode of ['furigana', 'kanji'] as const) {
    it(`文末の全角空白を次の行に持ち越さない（${mode}）`, () => {
      expect(storyText('おはよう！　{城|しろ}にご{用|よう}ですか？　 はい。　どうぞ。', mode)).toBe(
        'おはよう！\n{城|しろ}\u2060にご\u2060{用|よう}\u2060ですか？\nはい。\nどうぞ。',
      )
    })

    it(`引用内の間と既存の改行を保つ（${mode}）`, () => {
      const text = '「おはよう！　もういい？　はい」\n『てっぺんで　まってる』'
      expect(storyText(text, mode)).toBe(text)
    })
  }
})
