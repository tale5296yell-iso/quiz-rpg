// M27 の技とスキル：テンモンの ほしよみ（D2・Q9）と、いその えらびぼし（D3 の案 D）、
// とくいよび・みちしお が分かっている弱点の枠を入れ替えない直し（計画レビュー E1）。
// 共有の fixtures は変えず、テストの中でモンスターの技を差し替えた ctx を作る（ほしよみ の子は monsters.json に まだ無い）。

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
import { decodeSave } from '../db/decode.ts'
import { type Balance, BALANCE as REAL_BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { partyAttack } from './damage.ts'
import { activeFavorites, companionInfo } from './party.ts'
import { resolveStars } from './questionPicker.ts'
import { skillStatus } from './skills.ts'
import { canCast, erabiboshiGenres, erabiboshiOptions } from './spells.ts'
import { GENRE_IDS, type GenreId } from './types.ts'

// 敵の攻撃の ゆれは 0
const BALANCE: Balance = { ...REAL_BALANCE, enemyDamageSpread: 0 }

const KINOKON = 'kinokon-forest'
const MOKOMOKO = 'mokomoko-forest'
const DONGURI = 'donguri-forest'
const PARTY = [KINOKON, MOKOMOKO, DONGURI]
const CLEARS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

function ctxWith(
  patches: Readonly<Record<string, Partial<Monster>>> = {},
  dropGenre: GenreId | null = null,
): GameContext {
  const content = fixtureContent('full')
  return createGameContext(
    {
      ...content,
      monsters: content.monsters.map((m) => ({ ...m, ...patches[m.id] })),
      questions: content.questions.filter((q) => q.genre !== dropGenre),
    },
    BALANCE,
  )
}

/** ぬしを clears 体 倒したプレイヤー（顔ぶれは PARTY） */
function player(clears: number, exp = 0): Save {
  const v = veteran(exp, PARTY)
  return { ...v, progress: { ...v.progress, clearedAreaIds: CLEARS.slice(0, clears) } }
}

/** エリアに入り、1体目の戦闘のジャンル選択まで進める。スキルはすぐ使え、敵の HP は多く（倒れない）、仲間の HP も多い */
function battleWith(save: Save, c: GameContext, seed = 4): Save {
  const entered = enter(save, c, seed)
  const run = runOf(entered)
  return {
    ...entered,
    run: {
      ...run,
      members: run.members.map((m) => ({ ...m, cooldown: 0, hp: 99 })),
      battle: { ...battleOf(entered), enemyHp: 999 },
    },
  }
}

function withBattle(save: Save, patch: Partial<ReturnType<typeof battleOf>>): Save {
  return { ...save, run: { ...runOf(save), battle: { ...battleOf(save), ...patch } } }
}

describe('ほしよみ（starRead。M27 の D2・Q9）', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'starRead' } })
  const skills = BALANCE.party.skills

  it('★＋2 で★5 で止まる（ほしあげ と同じ ため の式）', () => {
    const prepared = { kind: 'starUp', by: KINOKON, power: 2, left: 2, keepOnMiss: false } as const
    const one = (stars: 1 | 2 | 3 | 4 | 5) =>
      partyAttack(
        {
          stars,
          weakness: false,
          resisted: false,
          prepared,
          attackers: [{ id: KINOKON, level: 1, favorite: false }],
        },
        BALANCE,
      ).total
    expect([one(1), one(2), one(3), one(4), one(5)]).toEqual([3, 4, 5, 5, 5])
  })

  it('ジャンル選択のときだけ・ため の枠を使う（starUp・＋2・2回）。CT 4。ため が埋まっていれば押せない', () => {
    const save = battleWith(player(1), c)
    expect(skillStatus(save, KINOKON, c)).toEqual({ usable: true })
    const used = act(save, { type: 'useSkill', companionId: KINOKON }, c)
    expect(used.events).toEqual([
      { type: 'companionSkill', companionId: KINOKON, skill: 'starRead' },
    ])
    expect(battleOf(used).prepared).toEqual({
      kind: 'starUp',
      by: KINOKON,
      power: skills.starRead.power,
      left: skills.starRead.uses,
      keepOnMiss: false,
    })
    expect(skills.starRead).toMatchObject({ power: 2, uses: 2, evolvedUses: 3, cooldown: 4 })
    expect(runOf(used).members.find((m) => m.id === KINOKON)?.cooldown).toBe(4)
    expect(skillStatus(choose(battleWith(player(1), c), c), KINOKON, c)).toEqual({
      usable: false,
      reason: 'phase',
    })
    const full = withBattle(save, {
      prepared: { kind: 'double', by: MOKOMOKO, power: 2, left: 1, keepOnMiss: false },
    })
    expect(skillStatus(full, KINOKON, c)).toEqual({ usable: false, reason: 'slot' })
  })

  it('正解で1つずつ減り、2回で消える。まちがえたら消える', () => {
    const used = act(battleWith(player(1), c), { type: 'useSkill', companionId: KINOKON }, c)
    const first = answerRight(choose(used, c), c)
    expect(battleOf(first).prepared?.left).toBe(1)
    const second = answerRight(choose(act(first, { type: 'next' }, c), c), c)
    expect(battleOf(second).prepared).toBeNull()

    const missed = answerWrong(choose(used, c), c)
    expect(battleOf(missed).prepared).toBeNull()
    expect(missed.events).toContainEqual({ type: 'preparedLost', prepared: 'starUp' })
  })

  it('進化（Lv25）で3回。CT は 4 のまま', () => {
    const exp = BALANCE.expTable[BALANCE.party.evolveLevel - 1] ?? 0
    const save = battleWith(player(1, exp), c)
    expect(companionInfo(save, KINOKON, c)).toMatchObject({ evolved: true, cooldown: 4 })
    const used = act(save, { type: 'useSkill', companionId: KINOKON }, c)
    expect(battleOf(used).prepared).toMatchObject({ kind: 'starUp', power: 2, left: 3 })
  })
})

describe('えらびぼし（erabiboshi。M27 の D3 の案 D）', () => {
  const c = ctxWith()
  const ready = (clears = 8, ctx = c) => battleWith(player(clears), ctx)
  const optionsOf = (save: Save) => battleOf(save).genreOptions

  it('ぬしを8体 倒すと覚える。ジャンル選択のときだけ', () => {
    expect(canCast(ready(), 'erabiboshi', c)).toBe(true)
    expect(canCast(ready(7), 'erabiboshi', c)).toBe(false)
    expect(canCast(choose(ready(), c), 'erabiboshi', c)).toBe(false)
  })

  it('選んだ枠が選んだジャンルに替わり、★は その枠の★のまま。ほかの枠は そのまま。CT が始まる', () => {
    const save = ready()
    const genre = erabiboshiGenres(save, c)[0]
    const before = optionsOf(save)
    const slot = before[1]
    if (genre === undefined || slot === undefined) throw new Error('前提が合いません')
    const used = act(save, { type: 'castSpell', spell: 'erabiboshi', index: 1, genre }, c)
    const after = optionsOf(used)
    expect(after[1]?.genre).toBe(genre)
    const stars =
      slot.stars === undefined
        ? undefined
        : resolveStars(genre, slot.stars, save.questions.seenIds, runOf(save).recentQuestionIds, c)
    expect(after[1]?.stars).toBe(stars)
    expect([after[0], after[2], after[3]]).toEqual([before[0], before[2], before[3]])
    expect(used.events).toEqual([
      { type: 'spellCast', spell: 'erabiboshi', from: slot.genre, genre },
      { type: 'genreOptionsRefreshed' },
    ])
    expect(runOf(used).spellCooldowns.erabiboshi).toBe(BALANCE.spells.erabiboshi.cooldown)
    // 乱数を引かない（予想どおりに働く）
    expect(runOf(used).rngState).toEqual(runOf(save).rngState)
    // ターンを使わない：答えた数・仲間の貯まり・ほかのスキルの残りは進まない
    expect(battleOf(used).questionCount).toBe(battleOf(save).questionCount)
    expect(runOf(used).members).toEqual(runOf(save).members)
    expect(canCast(used, 'erabiboshi', c)).toBe(false)
  })

  it('★が その ジャンルに無ければ、questionPicker の決まりで近い★にする', () => {
    const save = ready()
    const genre = erabiboshiGenres(save, c)[0]
    if (genre === undefined) throw new Error('前提が合いません')
    const all = [1, 2, 3, 4, 5] as const
    for (const stars of all) {
      const patched = withBattle(save, {
        genreOptions: optionsOf(save).map((o, i): GenreOption => (i === 0 ? { ...o, stars } : o)),
      })
      const next = erabiboshiOptions(patched, 0, genre, c)
      expect(next?.[0]).toEqual({
        genre,
        stars: resolveStars(genre, stars, save.questions.seenIds, runOf(save).recentQuestionIds, c),
      })
    }
    // ★の先出しが無い枠は、★を持たせない
    const plain = withBattle(save, {
      genreOptions: optionsOf(save).map((o): GenreOption => ({ genre: o.genre })),
    })
    expect(erabiboshiOptions(plain, 2, genre, c)?.[2]).toEqual({ genre })
  })

  it('受け付けない入力は null（step も save をそのまま返す）', () => {
    const save = ready()
    const genre = erabiboshiGenres(save, c)[0]
    const offered = optionsOf(save)[0]?.genre
    if (genre === undefined || offered === undefined) throw new Error('前提が合いません')
    const bad: { index?: number; genre?: GenreId }[] = [
      {},
      { index: 0 },
      { genre },
      { index: 4, genre },
      { index: -1, genre },
      { index: 0.5, genre },
      { index: Number.NaN, genre },
      // 今の候補にある ジャンル
      { index: 1, genre: offered },
    ]
    for (const input of bad) {
      expect(erabiboshiOptions(save, input.index, input.genre, c)).toBeNull()
      expect(tryAct(save, { type: 'castSpell', spell: 'erabiboshi', ...input }, c)).toBe(save)
    }
  })

  it('問題の無い ジャンルには替えられない', () => {
    const missing = GENRE_IDS.find((g) => g !== 'sansu')
    if (missing === undefined) throw new Error('前提が合いません')
    const dropped = ctxWith({}, missing)
    const save = ready(8, dropped)
    expect(erabiboshiGenres(save, dropped)).not.toContain(missing)
    expect(
      tryAct(save, { type: 'castSpell', spell: 'erabiboshi', index: 0, genre: missing }, dropped),
    ).toBe(save)
  })

  it('ジャンル選択でない・知恵比べ・修行では使えない', () => {
    const save = ready()
    const genre = erabiboshiGenres(save, c)[0]
    if (genre === undefined) throw new Error('前提が合いません')
    const cast = { type: 'castSpell', spell: 'erabiboshi', index: 0, genre } as const
    const asked = choose(save, c)
    expect(tryAct(asked, cast, c)).toBe(asked)
    const tutorial = withBattle(save, { isTutorial: true })
    expect(canCast(tutorial, 'erabiboshi', c)).toBe(false)
    expect(tryAct(tutorial, cast, c)).toBe(tutorial)
    const training: Save = { ...save, run: { ...runOf(save), mode: 'training' } }
    expect(erabiboshiGenres(training, c)).toEqual([])
    expect(canCast(training, 'erabiboshi', c)).toBe(false)
    expect(tryAct(training, cast, c)).toBe(training)
  })

  it('今の候補に無いジャンル（問題のあるもの）が1つも無ければ押せない', () => {
    const save = ready()
    const all = c.index.availableGenres.map((genre): GenreOption => ({ genre }))
    expect(canCast(withBattle(save, { genreOptions: all }), 'erabiboshi', c)).toBe(false)
  })

  it('保存を読み直しても同じ状態で、続きの step も同じ結果（decode → step）', () => {
    // 保存の修復（HP・敵の HP の上限）に掛からない、ふつうの値の戦闘から
    const save = enter(player(8), c, 4)
    const genre = erabiboshiGenres(save, c)[0]
    if (genre === undefined) throw new Error('前提が合いません')
    const used = act(save, { type: 'castSpell', spell: 'erabiboshi', index: 2, genre }, c)
    const decoded = decodeSave(JSON.parse(JSON.stringify(used)), c)
    if (!decoded.ok) throw new Error('読めません')
    expect(decoded.repairs).toEqual([])
    expect(decoded.save).toEqual(used)
    expect(choose(decoded.save, c, genre)).toEqual(choose(used, c, genre))
  })
})

describe('とくいよび・みちしお は、分かっている敵の弱点の枠を入れ替えない（M27 の計画レビュー E1）', () => {
  for (const skill of ['favoriteCall', 'favoriteStar'] as const) {
    it(skill, () => {
      const c = ctxWith({ [KINOKON]: { skill } })
      const base = battleWith(player(1), c)
      const monster = c.index.monsterById.get(battleOf(base).monsterId)
      if (monster === undefined) throw new Error('敵がいません')
      const favorites = activeFavorites(runOf(base).members, c)
      expect(favorites).not.toContain(monster.weakness)
      // 候補：弱点＋得意でない3つ（得意が候補に無いので、とくいよび は入れ替えになる）
      const others = c.index.availableGenres.filter(
        (g) => g !== monster.weakness && !favorites.includes(g),
      )
      const genreOptions: GenreOption[] = [
        { genre: monster.weakness, stars: 3 },
        ...others.slice(0, 3).map((genre): GenreOption => ({ genre, stars: 2 })),
      ]
      const known: Save = {
        ...withBattle(base, { genreOptions }),
        bestiary: {
          ...base.bestiary,
          [monster.id]: { status: 'weaknessKnown', defeated: 0, favoriteKnown: false },
        },
      }
      for (let seed = 1; seed <= 12; seed++) {
        const seeded = { ...known, run: { ...runOf(known), rngState: seed } }
        const used = act(seeded, { type: 'useSkill', companionId: KINOKON }, c)
        expect(battleOf(used).genreOptions[0]).toEqual({ genre: monster.weakness, stars: 3 })
      }
      // 弱点が分かっていなければ、今までどおり どの枠も入れ替わりうる（弱点の枠を守るのは分かっているときだけ）
      const unknown = withBattle(base, { genreOptions })
      expect(skillStatus(unknown, KINOKON, c)).toEqual({ usable: true })
      // 入れ替えられる枠が無ければ押せない（候補が弱点だけ）
      const onlyWeakness = withBattle(known, { genreOptions: [{ genre: monster.weakness }] })
      expect(skillStatus(onlyWeakness, KINOKON, c)).toEqual({ usable: false, reason: 'noEffect' })
    })
  }
})
