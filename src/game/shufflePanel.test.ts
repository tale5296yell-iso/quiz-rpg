import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  enter,
  runOf,
  veteran,
} from '../../tests/fixtures/play.ts'
import { shuffleSaves } from '../../tests/fixtures/shuffleSave.ts'
import { type Save, SaveSchema } from '../data/saveSchema.ts'
import { at } from './array.ts'
import { BALANCE } from './balance.ts'
import { activeFavorites } from './party.ts'
import { repairSave } from './repair.ts'
import { step } from './run.ts'
import {
  boostShuffle,
  changedPanels,
  dealPanels,
  drawShuffle,
  shuffleAlternates,
  visiblePanels,
} from './shufflePanel.ts'
import { erabiboshiGenres, erabiboshiOptions, saabisuOptions } from './spells.ts'

const ctx = fixtureContext('full')
const { before, dealt } = shuffleSaves(ctx)
const pick = { type: 'chooseShuffle', index: 0 } as const
const asked = act(before, pick, ctx)
const saved = (save: Save) =>
  repairSave(SaveSchema.parse(JSON.parse(JSON.stringify(save))), ctx).save

describe('シャッフル', () => {
  it('同じ乱数・同じ★の4枚。弱点、仲間の得意、唯一の最低★を隠さない', () => {
    const no = fixtureContext('full', { ...BALANCE, shuffleChance: 0 })
    let count = 0
    for (let seed = 1; seed <= 300; seed++) {
      const save = enter(veteran(), ctx, seed),
        orig = enter(veteran(), no, seed)
      const battle = battleOf(save),
        run = runOf(save),
        i = battle.shuffleIndex
      expect(battle.genreOptions).toEqual(battleOf(orig).genreOptions)
      expect(run.rngState).toBe(runOf(orig).rngState)
      if (i === undefined) continue
      count++
      const hidden = at(battle.genreOptions, i)
      expect(activeFavorites(run.members, ctx)).not.toContain(hidden.genre)
      expect(ctx.index.monsterById.get(battle.monsterId)?.weakness).not.toBe(hidden.genre)
      expect(
        battle.genreOptions.some((o, j) => i !== j && (o.stars ?? 6) <= (hidden.stars ?? 0)),
      ).toBe(true)
      const q = drawShuffle(save, run, battle, ctx)
      expect(q?.stars).toBe(hidden.stars)
      expect(visiblePanels(battle).map((o) => o.genre)).not.toContain(q?.genre)
      expect(q?.genre).not.toBe(ctx.index.monsterById.get(battle.monsterId)?.favorite)
      expect(q?.genre).not.toBe('sansu')
    }
    expect(count).toBeGreaterThan(25)
    expect(count).toBeLessThan(90)
  })
  it('チュートリアル・ぬし・修行・引き直し・★非表示では出ない', () => {
    const b = battleOf(before),
      run = runOf(before)
    const yes = fixtureContext('full', { ...BALANCE, shuffleChance: 1 })
    for (const props of [{ isTutorial: true }, { isBoss: true }, { rerolled: true }])
      expect(dealPanels(before, run, { ...b, ...props }, 1, yes).shuffleIndex).toBeUndefined()
    expect(dealPanels(before, { ...run, mode: 'training' }, b, 1, yes).shuffleIndex).toBeUndefined()
    expect(
      dealPanels(before, run, b, 1, { ...yes, balance: { ...yes.balance, starPreview: false } })
        .shuffleIndex,
    ).toBeUndefined()
  })
  it('元ジャンルの直接選択、違う枠、二重選択を拒否し、中断前後は同じ問題と印', () => {
    const seq = before.eventSeq
    expect(step(before, { type: 'chooseGenre', genre: 'eigo', seq }, ctx)).toBe(before)
    expect(step(before, { ...pick, index: 1, seq }, ctx)).toBe(before)
    expect(step(dealt, { ...pick, seq: dealt.eventSeq }, ctx)).toBe(dealt)
    expect(step(asked, { ...pick, seq: asked.eventSeq }, ctx)).toBe(asked)
    expect(act(saved(before), pick, ctx)).toEqual(asked)
    expect(saved(asked)).toEqual(asked)
    const b = battleOf(asked)
    expect(b.shuffleIndex).toBeUndefined()
    expect(b.current?.shuffleBonus).toBe(true)
    expect(b.current?.question.stars).toBe(2)
    expect(asked.questions.stats[b.current?.question.id ?? '']?.shown).toBe(1)
    expect(shuffleAlternates(asked, ctx).every((q) => !asked.questions.stats[q.id]?.shown)).toBe(
      true,
    )
  })
  it('見えている別枠が変わって未表示が1ジャンルになると即解除。枯渇時も復帰可能', () => {
    const b = battleOf(before),
      run = runOf(before)
    const keep = ctx.index.availableGenres
      .filter(
        (g) =>
          !b.genreOptions.some((o) => o.genre === g) &&
          ctx.index.byGenre.get(g)?.some((q) => q.stars === 2) &&
          g !== ctx.index.monsterById.get(b.monsterId)?.favorite,
      )
      .slice(0, 2)
    const stats = Object.fromEntries(
      ctx.content.questions
        .filter((q) => !keep.includes(q.genre))
        .map((q) => [q.id, { shown: 1, correct: 0 }]),
    )
    const few = { ...before, questions: { ...before.questions, stats } }
    expect(drawShuffle(few, run, b, ctx)).not.toBeNull()
    const opts = erabiboshiOptions(few, 1, at(keep, 0), ctx)
    if (!opts) throw Error('交換不可')
    expect(changedPanels(few, run, b, opts, ctx, 1).shuffleIndex).toBeUndefined()
    const none = {
      ...few,
      questions: { ...few.questions, seenIds: ctx.content.questions.map((q) => q.id) },
    }
    expect(battleOf(repairSave(none, ctx).save).shuffleIndex).toBeUndefined()
    expect(visiblePanels(b).filter((o) => o.genre === null)).toHaveLength(1)
    expect(erabiboshiGenres(before, ctx)).toContain('eigo')
    expect(changedPanels(before, run, b, b.genreOptions, ctx, 0).shuffleIndex).toBeUndefined()
  })
  it('丸めは累積。誤答は攻撃せず、回答後は印を消す', () => {
    for (const [damage, want] of [
      [0, 0],
      [1, 2],
      [3, 4],
      [9, 12],
      [18, 23],
    ] as const) {
      const hits = [
        { by: 'a', damage, favorite: false },
        { by: 'b', damage: 0, favorite: false },
      ]
      expect(boostShuffle({ hits, total: damage }, BALANCE).total).toBe(want)
    }
    const hits = ['a', 'b', 'c'].map((by) => ({ by, damage: 3, favorite: false }))
    expect(boostShuffle({ hits, total: 9 }, BALANCE).hits.map((h) => h.damage)).toEqual([4, 4, 4])
    const right = answerRight(asked, ctx),
      wrong = answerWrong(asked, ctx)
    expect(answerRight(saved(asked), ctx)).toEqual(right)
    expect(answerWrong(saved(asked), ctx)).toEqual(wrong)
    expect(battleOf(wrong).enemyHp).toBe(battleOf(asked).enemyHp)
    expect(battleOf(right).current?.shuffleBonus).toBeUndefined()
    expect(battleOf(wrong).current?.shuffleBonus).toBeUndefined()
    const attack = right.events.find((e) => e.type === 'playerAttack')
    expect(attack?.damage).toBe(attack?.hits.reduce((n, h) => n + h.damage, 0))
    expect(battleOf(right).damageDealt).toBe(Math.min(attack?.damage ?? 0, battleOf(asked).enemyHp))
  })
})

it('サービス問題でシャッフルが通常に戻っても★が下がらなければ消費しない', () => {
  const b = battleOf(before),
    run = runOf(before)
  const save: Save = {
    ...before,
    questions: {
      ...before.questions,
      seenIds: ctx.content.questions.filter((q) => q.stars === 1).map((q) => q.id),
    },
    run: {
      ...run,
      battle: {
        ...b,
        difficulty: 'normal',
        genreOptions: b.genreOptions.map((o, i) => (i ? { ...o, stars: 1 } : o)),
      },
    },
  }
  expect(saabisuOptions(save, ctx)).toBeNull()
})
