import { describe, expect, it } from 'vitest'
import { castleText, storyText } from './glue.ts'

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

describe('城の会話の折り返し', () => {
  for (const mode of ['furigana', 'kanji'] as const) {
    it(`短い引用と語尾を途中で切らず、ルビ記法と本文を保つ（${mode}）`, () => {
      const text =
        '「{行|い}かないで」って。{手紙|てがみ}の「いそへ」。{指|ゆび}でなぞった。{座|すわ}っていた。'
      const output = castleText(text, mode)
      for (const word of ['いそへ', 'かないで', 'なぞった', 'っていた']) {
        expect(output).toContain([...word].join('\u2060'))
      }
      const plain = output.replace(/[\u2060\u200b\n]/gu, '')
      expect(plain).toBe(
        mode === 'kanji'
          ? '「行かないで」って。手紙の「いそへ」。指でなぞった。座っていた。'
          : text,
      )
    })
  }
})
