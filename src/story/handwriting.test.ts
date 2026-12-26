import { expect, it } from 'vitest'
import { toPlainText } from '../data/furigana.ts'
import { STORY_CHAPTERS } from '../text/story.ts'
import { castleLetter } from './castleScript.ts'
import { type HandWord, handForLetter, handLines } from './handwriting.ts'

const plain = (word: HandWord) => word.flatMap((group) => group.glyphs.map((x) => x.ch)).join('')

it('全16通で文面とルビを保って折り返す。句読点は前の語に付け、画面幅を超える長い語を作らない', () => {
  const letters = [...Object.values(STORY_CHAPTERS).map((c) => c.letter), castleLetter]
  expect(letters).toHaveLength(16)
  for (const letter of letters) {
    const lines = handLines(letter.lines, handForLetter(letter))
    for (const [i, { words }] of lines.entries()) {
      const line = letter.lines[i] ?? ''
      const original = line.replaceAll(' ', '')
      const rebuilt = words.flat().map((group) => {
        const text = plain([group])
        return group.ruby === null ? text : `{${text}|${group.ruby}}`
      })
      expect(rebuilt.join('')).toBe(original)
      for (const word of words.map(plain)) {
        expect(word, toPlainText(line)).not.toMatch(/^[、。！？）」』っゃゅょを]|[「『]$/u)
        expect(word.length, word).toBeLessThanOrEqual(10)
      }
    }
  }
})

it('空の神殿の手紙は「字が」「もう、」「書いて」を切らずに、文節の合間で折り返せる', () => {
  const letter = STORY_CHAPTERS.skytemple?.letter
  if (!letter) throw new Error('空の神殿の手紙がない')
  const lines = handLines(letter.lines, handForLetter(letter)).map((line) => line.words.map(plain))
  expect(lines).toContainEqual(['ところで、', '字が', '違うだろう。'])
  expect(lines).toContainEqual([
    'おれの',
    '手は、',
    'もう、',
    'うまく字が',
    '書けなく',
    'なってしまった。',
  ])
  expect(lines).toContainEqual(['だから、', '友達に', '書いて', 'もらっている。'])
})
