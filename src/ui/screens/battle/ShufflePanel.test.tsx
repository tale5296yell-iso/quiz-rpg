import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { fixtureContext } from '../../../../tests/fixtures/content.ts'
import { act, battleOf, runOf } from '../../../../tests/fixtures/play.ts'
import { shuffleSaves } from '../../../../tests/fixtures/shuffleSave.ts'
import { toPlainText } from '../../../data/furigana.ts'
import type { Save } from '../../../data/saveSchema.ts'
import { createGameContext } from '../../../game/context.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { buildTimeline } from '../../effects/timeline.ts'
import { battleView } from '../../view/battleView.ts'
import { erabiboshiPickerView } from '../../view/erabiboshiView.ts'
import { CommandGrid } from './CommandGrid.tsx'
import { ErabiboshiPicker } from './ErabiboshiPicker.tsx'
import { MessageWindow } from './MessageWindow.tsx'

const ctx = fixtureContext()
const { before, after } = shuffleSaves(ctx)

function learned(save: Save): Save {
  return {
    ...save,
    progress: { ...save.progress, clearedAreaIds: Array.from({ length: 8 }, (_, i) => String(i)) },
  }
}

function viewOf(save: Save) {
  const view = battleView(save, ctx)
  if (!view) throw new Error('戦闘中ではありません')
  return view
}

it('通常札の位置を変えず、ランダムは元札のジャンルをDOMにも読み上げにも渡さない', () => {
  const onShuffle = vi.fn(() => vi.fn())
  const onGenre = vi.fn(() => vi.fn())
  const view = viewOf(before)
  const html = renderToStaticMarkup(
    <CommandGrid
      view={view}
      playing={false}
      highlight="stars"
      mode="furigana"
      onGenre={onGenre}
      onShuffle={onShuffle}
      onAnswer={vi.fn()}
    />,
  )
  expect(view.genres[0]).toEqual({
    genre: null,
    stars: 2,
    isWeakness: false,
    isFavorite: false,
    chainBonus: null,
  })
  expect(html.match(/<button/g)).toHaveLength(4)
  expect(html.match(/data-genre=/g)).toHaveLength(3)
  expect(html).not.toMatch(/eigo|英語/)
  expect(html).toContain('aria-label="？ ランダム ★2 正解で ダメージ1.3倍"')
  expect(onGenre.mock.calls).toEqual([['ikimono'], ['tabemono'], ['kotoba']])
  expect(onShuffle.mock.calls).toEqual([[0]])
})

it('旧セーブで敵と仲間が同じキノコンでも、通常札と選び星には仲間の得意だけを示す', () => {
  const save = learned({
    ...before,
    run: { ...runOf(before), battle: { ...battleOf(before), monsterId: 'kinokon-forest' } },
    bestiary: { 'kinokon-forest': { status: 'weaknessKnown', defeated: 1, favoriteKnown: true } },
  })
  const picker = erabiboshiPickerView(save, null, ctx)
  if (picker?.stage !== 'from') throw new Error('選び星の1段目が出ていません')
  const grid = (
    <CommandGrid
      view={viewOf(save)}
      playing={false}
      highlight={null}
      mode="kanji"
      onGenre={vi.fn()}
      onShuffle={vi.fn()}
      onAnswer={vi.fn()}
    />
  )
  const stars = (
    <ErabiboshiPicker
      view={picker}
      mode="kanji"
      onFrom={vi.fn()}
      onTo={vi.fn()}
      onBack={vi.fn()}
      onClose={vi.fn()}
    />
  )
  for (const panel of [grid, stars]) {
    const html = renderToStaticMarkup(panel)
    expect(html).toContain('弱点')
    expect(html).toContain('aria-label="仲間の 得意"')
    expect(html).toContain('↑')
    expect(html).not.toMatch(/敵の 得意|↓/)
  }
})

it('選んだ直後、問題の見出しに実ジャンルと倍率が出て、答えはまだ押せない', () => {
  const view = viewOf(act(before, { type: 'chooseShuffle', index: 0 }, ctx))
  const q = view.question
  if (!q) throw new Error('出題されていません')
  const tab = renderToStaticMarkup(
    <MessageWindow
      view={view}
      catalog={ctx.content.art}
      cue={null}
      cueStartedAt={null}
      revealed
      mode="kanji"
      boss={false}
      showQuestionId={false}
      win={null}
      carry={null}
      tip={null}
      chips={{
        danger: false,
        prepared: null,
        preparedName: undefined,
        preparedLeft: 0,
        preparedPlus: null,
        charging: false,
        sweepComing: false,
        shield: false,
        note: null,
      }}
      seq={0}
      next={null}
    />,
  )
  expect(tab).toContain('shuffle-reveal')
  expect(tab).toContain(toPlainText(say(GENRE_TEXT[q.genre].name)))
  expect(tab).toContain('×1.3')
  expect(tab).toContain('aria-label="★2"')
  const onAnswer = vi.fn()
  const html = renderToStaticMarkup(
    <CommandGrid
      view={view}
      playing={false}
      highlight={null}
      mode="kanji"
      onGenre={vi.fn()}
      onShuffle={vi.fn()}
      onAnswer={onAnswer}
    />,
  )
  expect(html).toContain('data-armed="false"')
  expect(onAnswer).not.toHaveBeenCalled()
})

it('選び星で「？」から元札と同じジャンルも選べる。変更前の名前は演出にも残さない', () => {
  const save = learned(before)
  const view = erabiboshiPickerView(save, null, ctx)
  if (view?.stage !== 'from') throw new Error('選び星の1段目が出ていません')
  const html = renderToStaticMarkup(
    <ErabiboshiPicker
      view={view}
      mode="kanji"
      onFrom={vi.fn()}
      onTo={vi.fn()}
      onBack={vi.fn()}
      onClose={vi.fn()}
    />,
  )
  expect(html).toContain('？ ランダム')
  expect(html).not.toMatch(/eigo|英語/)
  const next = erabiboshiPickerView(save, 0, ctx)
  if (next?.stage !== 'to') throw new Error('選び星の2段目が出ていません')
  expect(next.from.genre).toBeNull()
  expect(next.genres.find((g) => g.genre === 'eigo')).toMatchObject({
    stars: 2,
    losesShuffle: true,
  })
  const used = act(save, { type: 'castSpell', spell: 'erabiboshi', index: 0, genre: 'rika' }, ctx)
  const cue = buildTimeline(save, used, ctx).find((c) => c.kind === 'erabiboshi')
  expect(cue?.text).toContain('ランダム')
  expect(JSON.stringify(cue)).not.toMatch(/eigo|英語/)
})

it('別枠の選び星で候補が1つだけになるとき、変更前に解除が分かる', () => {
  const seenIds = ctx.content.questions
    .filter((q) => q.genre !== 'eigo' && q.genre !== 'rika')
    .map((q) => q.id)
  const save = learned({
    ...before,
    questions: { ...before.questions, seenIds },
    run: { ...runOf(before), battle: { ...battleOf(before), monsterId: 'kinokon-forest' } },
  })
  const view = erabiboshiPickerView(save, 1, ctx)
  if (view?.stage !== 'to') throw new Error('選び星の2段目が出ていません')
  expect(view.genres.find((g) => g.genre === 'rika')?.losesShuffle).toBe(true)
  expect(view.genres.find((g) => g.genre === 'sansu')?.losesShuffle).toBe(false)
  const used = act(save, { type: 'castSpell', spell: 'erabiboshi', index: 1, genre: 'rika' }, ctx)
  expect(battleOf(used).shuffleIndex).toBeUndefined()
})

it('サービス問題の予告も候補不足なら普通の札と★だけを示す', () => {
  const seenIds = ctx.content.questions.filter((q) => q.stars === 1).map((q) => q.id)
  const save = learned({ ...before, questions: { ...before.questions, seenIds } })
  const changes = viewOf(save).spells.find((s) => s.spell === 'saabisu')?.changes
  expect(changes?.[0]?.from).toBe('？ ランダム ★2')
  expect(toPlainText(changes?.[0]?.to ?? '')).toBe('→ 普通の 札 ★1')
  expect(
    battleOf(act(save, { type: 'castSpell', spell: 'saabisu' }, ctx)).shuffleIndex,
  ).toBeUndefined()
})

it('別の道で未表示の同じ★の別問がない場合だけ、倍率が消えることを予告する', () => {
  const q = battleOf(after).current?.question
  if (!q) throw new Error('出題されていません')
  const extra = { ...q, id: 'eigo-0100' }
  const more = createGameContext(
    { ...ctx.content, questions: [...ctx.content.questions, extra] },
    ctx.balance,
  )
  const preview = (save: Save) =>
    battleView(learned(save), more)?.spells.find((s) => s.spell === 'betsunomichi')
  expect(preview(after)?.castable).toBe(true)
  expect(preview(after)?.changes).toBeUndefined()
  const seen = learned({ ...after, questions: { ...after.questions, seenIds: [q.id, extra.id] } })
  expect(toPlainText(preview(seen)?.changes?.[0]?.to ?? '')).toBe('ダメージ1.3倍が 消える')
  expect(
    battleOf(act(seen, { type: 'castSpell', spell: 'betsunomichi' }, more)).current?.shuffleBonus,
  ).toBeUndefined()
})
