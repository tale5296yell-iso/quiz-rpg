import { expect, it } from 'vitest'
import { STORY_LABEL } from '../text/story.ts'
import { TYPE_CHAR_MS } from '../ui/view/typewriter.ts'
import { castleLetter, castlePages } from './castleScript.ts'
import { storyText } from './glue.ts'
import { type LogEntry, logAt, readLetter, speakerName, typedSoFar } from './logEntries.ts'

it('文字送りはルビの途中を切らず、開いたときよりも先を載せない', () => {
  const text = storyText('あ{明日|あした}ね', 'furigana')
  expect(typedSoFar(text, -1)).toBe('')
  expect(typedSoFar(text, TYPE_CHAR_MS * 2)).not.toContain('明')
  expect(typedSoFar(text, TYPE_CHAR_MS * 3)).toContain('{明日|あした}')
  expect(typedSoFar(text, TYPE_CHAR_MS * 3)).not.toContain('ね')
  expect(typedSoFar(text, TYPE_CHAR_MS * 4)).toBe(text)
})

it('一緒に話す場合も名札と同じ。地の文に話者を付けない', () => {
  expect(speakerName({ who: 'narration', text: '' })).toBeNull()
  expect(speakerName({ who: 'father', text: '' })).toBe(STORY_LABEL.father)
  expect(speakerName({ who: 'kinokon', together: true, text: '' }, 'キノコン')).toBe(
    'いそとキノコン',
  )
})

it('再開前とスキップした行を補わず、手紙は閉じた後だけ読める', () => {
  const history = new Map<number, LogEntry>()
  const a = { speaker: 'いそ', text: 'あれ？' }
  expect(logAt(history, 5, a)).toEqual([{ ...a, at: 5 }])
  history.set(5, a)
  expect(logAt(history, 12, null)).toEqual([{ ...a, at: 5 }])
  history.set(12, readLetter(castleLetter))
  history.set(4, { speaker: null, text: '前の文。' })
  expect(logAt(history, 13, null).map((entry) => entry.at)).toEqual([4, 5, 12])
  expect(logAt(history, 13, null).at(-1)?.text).toBe(castleLetter.lines.join('\n'))
  expect(logAt(history, 5, a).map((entry) => entry.at)).toEqual([4, 5])
})

it('城で同じ行を分けて表示した窓は別々に残し、戻った先以降は見せない', () => {
  const pages = castlePages({ kind: 'won', areaId: 'castle' })
  const history = new Map<number, LogEntry>()
  pages.forEach((p, i) => {
    if (p.id === 337 && p.text) history.set(i, { speaker: p.who, text: p.text })
  })
  const indices = [...history.keys()]
  expect(indices).toHaveLength(2)
  const last = indices.at(-1) ?? -1
  expect(logAt(history, last, null)).toHaveLength(1)
  expect(logAt(history, last + 1, null)).toHaveLength(2)
})
