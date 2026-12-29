// M25 の技とスキル：ミケオンドの おおにぎわい（D2 の案 A）と、いその サービス もんだい（D3 の案 A・決め事 (a)(b)(c)）。
// 共有の fixtures は変えず、テストの中でモンスターの技・問題を差し替えた ctx を作る。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  runOf,
  tryAct,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { GenreOption, Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { type Balance, BALANCE as REAL_BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { attackDamage, grownOonigiwai } from './damage.ts'
import { companionLevel } from './party.ts'
import { resolveStars } from './questionPicker.ts'
import { simulateArea } from './simulate.ts'
import { skillStatus } from './skills.ts'
import { canCast, lowestOptionStars, saabisuOptions } from './spells.ts'
import type { GenreId } from './types.ts'

// 敵の攻撃の ゆれは 0
const BALANCE: Balance = { ...REAL_BALANCE, enemyDamageSpread: 0 }

const KINOKON = 'kinokon-forest'
const MOKOMOKO = 'mokomoko-forest'
const DONGURI = 'donguri-forest'
const PARTY = [KINOKON, MOKOMOKO, DONGURI]

function ctxWith(
  patches: Readonly<Record<string, Partial<Monster>>> = {},
  balance: Balance = BALANCE,
  keepQuestion: (q: { readonly genre: GenreId; readonly stars: number }) => boolean = () => true,
): GameContext {
  const content = fixtureContent('full')
  return createGameContext(
    {
      ...content,
      monsters: content.monsters.map((m) => ({ ...m, ...patches[m.id] })),
      questions: content.questions.filter(keepQuestion),
    },
    balance,
  )
}

/** エリアに入り、1体目の戦闘のジャンル選択まで進める。スキルはすぐ使え、敵の HP は多く（倒れない）、仲間の HP も多い */
function battleWith(save: Save, c: GameContext, seed = 4): Save {
  const entered = enter(save, c, seed)
  const run = runOf(entered)
  return {
    ...entered,
    run: {
      ...run,
      members: run.members.map((m) => ({ ...m, cooldown: 0, hp: 999 })),
      battle: { ...battleOf(entered), enemyHp: 999 },
    },
  }
}

function withBattle(save: Save, patch: Partial<ReturnType<typeof battleOf>>): Save {
  return { ...save, run: { ...runOf(save), battle: { ...battleOf(save), ...patch } } }
}

/** 候補を ジャンル1つにして選ぶ */
function chooseOnly(save: Save, genre: GenreId, c: GameContext): Save {
  return choose(withBattle(save, { genreOptions: [{ genre }] }), c, genre)
}

/** 正解の後、次のジャンル選択へ（敵の番の後の「次へ」） */
function nextTurn(save: Save, c: GameContext): Save {
  const next = act(save, { type: 'next' }, c)
  return withBattle(next, { enemyHp: 999 })
}

/** 答えた攻撃の、1匹ずつの上乗せ（ため なしの式との差）。全員が同じ上乗せなら その数 */
function bonusOf(answered: Save, before: Save, c: GameContext): number[] {
  const event = answered.events.find((e) => e.type === 'playerAttack')
  const question = battleOf(before).current?.question
  if (event?.type !== 'playerAttack' || question === undefined) throw new Error('攻撃がない')
  return event.hits.map(
    (h) =>
      h.damage -
      attackDamage(
        {
          stars: question.stars,
          level: companionLevel(before, h.by, c.balance),
          weakness: event.weakness,
          favorite: h.favorite,
          resisted: event.resisted,
          prepared: null,
        },
        c.balance,
      ),
  )
}

describe('おおにぎわい（oonigiwai。M25 の D2 の案 A）', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'oonigiwai' } })
  const { cap, uses } = BALANCE.party.skills.oonigiwai

  it('上乗せは k 回目の正解で min(k, cap)（grownOonigiwai は1つ足して cap で止める）', () => {
    expect(grownOonigiwai(1, 3)).toBe(2)
    expect(grownOonigiwai(3, 3)).toBe(3)
    expect(grownOonigiwai(2, 2)).toBe(2)
  })

  it('ため の枠に入る（power 1 から・回数 uses・まちがえたら消える）。枠が埋まっていれば押せない', () => {
    const base = battleWith(veteran(0, PARTY), c)
    expect(skillStatus(base, KINOKON, c)).toEqual({ usable: true })
    const used = act(base, { type: 'useSkill', companionId: KINOKON }, c)
    expect(used.events).toEqual([
      { type: 'companionSkill', companionId: KINOKON, skill: 'oonigiwai' },
    ])
    expect(battleOf(used).prepared).toEqual({
      kind: 'oonigiwai',
      by: KINOKON,
      power: 1,
      left: uses,
      keepOnMiss: false,
    })
    const two = ctxWith({
      [KINOKON]: { skill: 'oonigiwai' },
      [MOKOMOKO]: { skill: 'double' },
    })
    const filled = act(
      battleWith(veteran(0, PARTY), two),
      { type: 'useSkill', companionId: MOKOMOKO },
      two,
    )
    expect(skillStatus(filled, KINOKON, two)).toEqual({ usable: false, reason: 'slot' })
    expect(tryAct(filled, { type: 'useSkill', companionId: KINOKON }, two)).toBe(filled)
  })

  it('出題中は押せない（ため は ジャンル選択のときだけ）', () => {
    const asked = chooseOnly(battleWith(veteran(0, PARTY), c), 'rika', c)
    expect(skillStatus(asked, KINOKON, c)).toEqual({ usable: false, reason: 'phase' })
  })

  it('押した後の正解で、攻撃した全員に ＋1・＋2・＋3 と育ち、uses 回で終わる（run.combo は使わない）', () => {
    let save = act(battleWith(veteran(0, PARTY), c), { type: 'useSkill', companionId: KINOKON }, c)
    // コンボを大きくしても上乗せは変わらない（design.md 4.5 の決定）
    save = { ...save, run: { ...runOf(save), combo: 9 } }
    for (let k = 1; k <= uses; k++) {
      const asked = chooseOnly(save, 'rika', c)
      const hit = answerRight(asked, c)
      expect(hit.events.find((e) => e.type === 'playerAttack')).toMatchObject({
        kind: 'oonigiwai',
        by: KINOKON,
      })
      expect(bonusOf(hit, asked, c)).toEqual(PARTY.map(() => Math.min(k, cap)))
      const after = battleOf(hit).prepared
      if (k < uses) {
        expect(after).toMatchObject({ kind: 'oonigiwai', power: Math.min(k + 1, cap) })
        expect(after?.left).toBe(uses - k)
      } else {
        expect(after).toBeNull()
      }
      save = nextTurn(hit, c)
    }
  })

  it('上乗せは cap で止まる（cap 2・回数 3 なら ＋1・＋2・＋2）', () => {
    const capped: Balance = {
      ...BALANCE,
      party: {
        ...BALANCE.party,
        skills: {
          ...BALANCE.party.skills,
          oonigiwai: { ...BALANCE.party.skills.oonigiwai, cap: 2 },
        },
      },
    }
    const c2 = ctxWith({ [KINOKON]: { skill: 'oonigiwai' } }, capped)
    let save = act(
      battleWith(veteran(0, PARTY), c2),
      { type: 'useSkill', companionId: KINOKON },
      c2,
    )
    const seen: number[] = []
    for (let k = 1; k <= 3; k++) {
      const asked = chooseOnly(save, 'rika', c2)
      const hit = answerRight(asked, c2)
      seen.push(bonusOf(hit, asked, c2)[0] ?? -1)
      save = nextTurn(hit, c2)
    }
    expect(seen).toEqual([1, 2, 2])
  })

  it('まちがえたら消える（育った後でも）', () => {
    const used = act(
      battleWith(veteran(0, PARTY), c),
      { type: 'useSkill', companionId: KINOKON },
      c,
    )
    const once = nextTurn(answerRight(chooseOnly(used, 'rika', c), c), c)
    expect(battleOf(once).prepared?.power).toBe(2)
    const lost = answerWrong(chooseOnly(once, 'rika', c), c)
    expect(lost.events).toContainEqual({ type: 'preparedLost', prepared: 'oonigiwai' })
    expect(battleOf(lost).prepared).toBeNull()
  })
})

describe('サービス もんだい（saabisu。M25 の D3 の案 A）', () => {
  const ctx = ctxWith()
  /** ぬしを clears 体 倒したプレイヤー */
  const cleared = (clears: number): Save => {
    const v = veteran()
    return {
      ...v,
      progress: {
        ...v.progress,
        clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, clears),
      },
    }
  }
  const options: GenreOption[] = [
    { genre: 'rika', stars: 3 },
    { genre: 'chiri', stars: 1 },
    { genre: 'rekishi', stars: 5 },
    { genre: 'kotoba', stars: 2 },
  ]
  const ready = (c: GameContext = ctx) =>
    withBattle(battleWith(cleared(6), c), { genreOptions: options })

  it('ぬしを6体 倒すと覚える（5体では覚えていない）', () => {
    expect(canCast(ready(), 'saabisu', ctx)).toBe(true)
    const five = withBattle(battleWith(cleared(5), ctx), { genreOptions: options })
    expect(canCast(five, 'saabisu', ctx)).toBe(false)
  })

  it('候補の★を それぞれ1つ下げる。★1 は そのまま。lowered は下げた数。クールタイムが始まる', () => {
    const save = ready()
    const used = act(save, { type: 'castSpell', spell: 'saabisu' }, ctx)
    const expected = options.map((o) =>
      o.stars === undefined || o.stars === 1
        ? o
        : {
            genre: o.genre,
            stars: resolveStars(
              o.genre,
              o.stars === 5 ? 4 : o.stars === 3 ? 2 : 1,
              save.questions.seenIds,
              runOf(save).recentQuestionIds,
              ctx,
            ),
          },
    )
    expect(battleOf(used).genreOptions).toEqual(expected)
    expect(battleOf(used).genreOptions.map((o) => o.stars)).toEqual([2, 1, 4, 1])
    expect(used.events).toEqual([{ type: 'spellCast', spell: 'saabisu', lowered: 3 }])
    expect(runOf(used).spellCooldowns.saabisu).toBe(BALANCE.spells.saabisu.cooldown)
  })

  it('(b) 下の★に出せる問題が無い候補は そのまま（りかの問題が ★3 だけ）', () => {
    const c = ctxWith({}, BALANCE, (q) => q.genre !== 'rika' || q.stars === 3)
    const result = saabisuOptions(ready(c), c)
    expect(result?.options[0]).toEqual({ genre: 'rika', stars: 3 })
    expect(result?.lowered).toBe(2)
  })

  it('1つも下がらなければ押せない（全部 ★1）', () => {
    const low = withBattle(battleWith(cleared(6), ctx), {
      genreOptions: options.map((o) => ({ genre: o.genre, stars: 1 })),
    })
    expect(saabisuOptions(low, ctx)).toBeNull()
    expect(canCast(low, 'saabisu', ctx)).toBe(false)
    expect(tryAct(low, { type: 'castSpell', spell: 'saabisu' }, ctx)).toBe(low)
  })

  it('(a) ★の先出しがオフ（候補に★が無い）なら押せない', () => {
    const off = withBattle(battleWith(cleared(6), ctx), {
      genreOptions: options.map((o) => ({ genre: o.genre })),
    })
    expect(canCast(off, 'saabisu', ctx)).toBe(false)
    expect(lowestOptionStars(off)).toBeNull()
  })

  it('ジャンル選択のときだけ。知恵比べ（チュートリアル）では使えない', () => {
    const asked = choose(ready(), ctx, 'rika')
    expect(canCast(asked, 'saabisu', ctx)).toBe(false)
    const tutorial = withBattle(ready(), { isTutorial: true })
    expect(canCast(tutorial, 'saabisu', ctx)).toBe(false)
  })

  it('(c) 候補の★を書き換えるだけで印を残さない（後で入れ替わった候補には効かない）', () => {
    const save = ready()
    const used = act(save, { type: 'castSpell', spell: 'saabisu' }, ctx)
    expect({ ...battleOf(used), genreOptions: [] }).toEqual({
      ...battleOf(save),
      genreOptions: [],
    })
  })

  it('lowestOptionStars は候補の いちばん低い★', () => {
    expect(lowestOptionStars(ready())).toBe(1)
  })
})

describe('sim のボット（M25）', () => {
  it('サービス もんだい：候補の いちばん低い★が botMinStars 以上なら使う。none なら使わない', () => {
    const balance: Balance = {
      ...BALANCE,
      // 戦闘の長さや乱数に左右されず、必ず使用条件の★2を提示する。
      difficultyWeights: { ...BALANCE.difficultyWeights, relaxed: [0, 100, 0, 0, 0] },
      spells: { ...BALANCE.spells, saabisu: { ...BALANCE.spells.saabisu, botMinStars: 2 } },
    }
    const c = ctxWith({}, balance)
    const v = veteran()
    const save: Save = {
      ...v,
      progress: { ...v.progress, clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f'] },
    }
    const play = (saabisu: 'hard' | 'none') =>
      simulateArea({
        ctx: c,
        policy: {
          knowledge: () => 0.9,
          genreChoice: 'lowestStar',
          spells: 'use',
          afterBossLoss: 'retry',
          saabisu,
        },
        seed: 3,
        areaId: 'forest',
        maxQuestions: 300,
        save,
      })
    expect(play('hard').spellsCast.saabisu).toBeGreaterThan(0)
    expect(play('none').spellsCast.saabisu).toBe(0)
  })

  it('おおにぎわい：押せるとき使い、使った回数と上乗せを記録する', () => {
    const result = simulateArea({
      ctx: ctxWith({ [KINOKON]: { skill: 'oonigiwai' } }),
      policy: {
        knowledge: () => 0.95,
        genreChoice: 'lowestStar',
        spells: 'use',
        afterBossLoss: 'retry',
      },
      seed: 5,
      areaId: 'forest',
      maxQuestions: 300,
      save: veteran(0, [KINOKON]),
    })
    expect(result.boosts.oonigiwai.uses).toBeGreaterThan(0)
    expect(result.boosts.oonigiwai.bonus).toBeGreaterThan(0)
    expect(result.boosts.harvest).toEqual({ uses: 0, bonus: 0 })
  })
})
