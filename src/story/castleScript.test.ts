import { expect, it } from 'vitest'
import { readyState } from '../../tests/fixtures/appState.ts'
import { act, fightUntilEnd, toBossGate, veteran } from '../../tests/fixtures/play.ts'
import { parseFurigana, toPlainText } from '../data/furigana.ts'
import { loadContent } from '../data/load.ts'
import { BALANCE } from '../game/balance.ts'
import { createGameContext } from '../game/context.ts'
import data from '../text/castleStory.ts'
import { appReducer } from '../ui/state/appReducer.ts'
import { currentSave } from '../ui/state/appState.ts'
import { mapSpots } from '../ui/view/mapView.ts'
import { battleScene, endingScene } from '../ui/view/storyView.ts'
import { images, sounds } from './castleImages.ts'
import { castleLetter, castlePages, questions } from './castleScript.ts'

const areaId = 'castle'
const finale = castlePages({ kind: 'won', areaId })
it('城の入口から星空までの確認稿全372行を順に一度ずつ読み、手紙と三問を挟む', () => {
  const pages = [
    ...castlePages({ kind: 'entry', areaId }),
    ...Array.from({ length: 8 }, (_, stageIndex) =>
      castlePages({ kind: 'road', areaId, stageIndex }),
    ).flat(),
    ...castlePages({ kind: 'boss', areaId, first: true }),
    ...finale,
  ]
  const spoken = pages.filter((p) => p.kind === 'line')
  expect([...new Set(spoken.map((p) => p.id))]).toEqual(
    Array.from({ length: 372 }, (_, i) => i + 1),
  )
  for (const l of data.lines) {
    expect(
      spoken
        .filter((p) => p.id === l.id)
        .map((p) => p.text)
        .join(''),
    ).toBe(l.text)
    expect(parseFurigana(l.text).ok).toBe(true)
  }
  for (const page of pages) {
    if (!['letter', 'black'].includes(page.art)) expect(images[page.art], page.art).toBeTruthy()
    if (page.sound) expect(sounds[page.sound]).toBeTruthy()
  }
  expect(pages.filter((p) => p.kind === 'letter')).toHaveLength(1)
  expect(castleLetter.stage).toBe('strong')
  expect(pages.flatMap((p) => (p.question === undefined ? [] : [p.question]))).toEqual([0, 1, 2])
  expect(questions.map((q) => q.art[q.answer])).toEqual(['kumagon', 'mother', 'star'])
  expect(finale.at(-1)?.kind).toBe('end')
  expect(toPlainText(finale.at(-2)?.text ?? '')).toBe('おやすみ、お父さん。')
})
it('墓の前と帰宅の沈黙は読み手の操作を挟み、小箱は最後の板をはめてから光る', () => {
  for (const id of [155, 168, 247, 340, 372]) expect(finale.find((p) => p.id === id)?.text).toBe('')
  expect(finale.find((p) => p.id === 158)?.art).toBe('garden')
  expect(finale.find((p) => p.id === 159)?.art).toBe('k8')
  expect(finale.filter((p) => p.id === 338).map((p) => toPlainText(p.text))).toEqual([
    'うん。',
    '……ごめんね。いそ。',
  ])
  expect(finale.filter((p) => p.id >= 328 && p.id <= 343).every((p) => p.art === 'homeHug')).toBe(
    true,
  )
  expect(finale.find((p) => p.kind === 'light')?.id).toBe(247)
})
it('こまの音は台詞をまたいで続き、森の呼び声と城の返事には葉ずれの間がある', () => {
  const soundsAt = (from: number, to: number) =>
    finale.filter((p) => p.id >= from && p.id <= to).map((p) => p.sound)
  expect(soundsAt(205, 209)).toEqual(Array(5).fill('spin'))
  expect(soundsAt(213, 219)).toEqual([...Array(7).fill('spin'), undefined])
  expect(soundsAt(275, 276)).toEqual(['together', 'call'])
  expect(soundsAt(292, 294)).toEqual(['call', 'leaves', undefined, 'reply'])
})
it('魔王初勝利を中断しても三問に戻れ、帰宅は一度だけ。手紙・仲間・クリアを残して森の地図へ', async () => {
  const game = createGameContext(await loadContent(), BALANCE)
  const vet = veteran(999999, ['kinokon-forest', 'shizumori-darkforest', 'amatsubasa-skytemple'])
  const ready = {
    ...vet,
    progress: { ...vet.progress, clearedAreaIds: game.content.areas.slice(0, 15).map((a) => a.id) },
  }
  const gate = toBossGate(ready, game, 42, areaId)
  const victory = fightUntilEnd(act(gate, { type: 'advance' }, game), game, true)
  const won = { ...victory, tutorial: { ...victory.tutorial, seenTips: ['story:castle:boss'] } }
  expect(battleScene(won, '1', null, () => true)?.kind).toBe('won')
  expect(endingScene(won, () => true)).toEqual({ kind: 'ending', areaId })
  const state = {
    ...readyState([won]),
    content: { status: 'ready' as const, ctx: game, content: game.content, baseBalance: BALANCE },
    currentId: won.id,
    route: 'play' as const,
  }
  const result = appReducer(state, { type: 'castleHome', now: 100 })
  const home = currentSave(result)
  if (!home) throw Error('帰宅後の記録がありません')
  expect(result.route).toBe('map')
  expect(home.run).toBeNull()
  expect(home.progress.companions).toEqual(won.progress.companions)
  expect(home.tutorial.seenTips).toContain('story:castle:letter')
  expect(endingScene(home, () => true)).toBeNull()
  expect(
    mapSpots(game.content.areas, game.content.art, home, {}).find((s) => s.marks.here)?.id,
  ).toBe('forest')
  expect(appReducer(result, { type: 'castleHome', now: 101 })).toBe(result)
})
