import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { StageRecord } from '../../../data/saveSchema.ts'
import { stageMissions } from '../../view/stageView.ts'
import { JournalPage } from './JournalPage.tsx'

function page(record: StageRecord | null) {
  const missions = stageMissions(record, [
    { kind: 'quick', questions: 20 },
    { kind: 'combo', combo: 4 },
    { kind: 'combo', combo: 5 },
  ])
  return renderToStaticMarkup(<JournalPage chip={{ missions, record }} mode="kanji" />)
}

const best = {
  clears: 1,
  bestCombo: 19,
  fewestQuestions: 19,
  noDamageClear: false,
  missions: [false, true, true],
}

it('未クリアの面は目標を3つ表示し、自己ベストは出さない', () => {
  const html = page(null)
  expect(html.match(/<li /g)).toHaveLength(3)
  expect(html).toContain('0 / 3 達成')
  expect(html).not.toContain('自己ベスト')
})

it('最少問題数から判定した王冠も数え、全達成後も目標と記録を読み返せる', () => {
  const html = page(best)
  expect(html.match(/<li /g)).toHaveLength(3)
  expect(html).toContain('3 / 3 達成')
  expect(html).toContain('最少 19問')
  expect(html).toContain('最大 19コンボ')
})

it('最少問題数がない記録では最大コンボだけを示す', () => {
  const html = page({ ...best, fewestQuestions: null })
  expect(html).toContain('2 / 3 達成')
  expect(html).not.toContain('最少')
  expect(html).toContain('最大 19コンボ')
})
