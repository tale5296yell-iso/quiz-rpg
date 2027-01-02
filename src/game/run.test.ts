// step（エリアの進行と戦闘）のテスト（M2 の 2.3、M7 の D1〜D5、M13 の D3、M19 の D2〜D9）。
// fixtures の森：キノコン（HP4・攻撃1・経験値5・弱点いきもの・得意たべもの・2ばい・ふつう。知恵比べ）、
// クマゴン（ボス。HP16・攻撃3・経験値30・弱点たべもの・なんどでも）。
// 仲間の最大HP は型で決まる（ふつう Lv1 は BALANCE.party.hpTypes.normal.base）。

import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../tests/fixtures/content.ts'
import { deepFreeze } from '../../tests/fixtures/deepFreeze.ts'
import {
  type Act,
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  FIRST_COMPANION,
  fightUntilEnd,
  fresh,
  runOf,
  startAction,
  toBossGate,
  toStageClear,
  tryAct,
  turn,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { BALANCE as REAL_BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { enemyStats } from './enemy.ts'
import { companionInfo } from './party.ts'
import { canExit, step } from './run.ts'
import { resetTutorial, setDifficulty } from './save.ts'
import type { GenreId } from './types.ts'

// 経験値の数を前提にしたテストなので、必要経験値の表を固定する（本番の表は sim で調整する）
// 敵の攻撃の ゆれは 0（量を決まった値で確かめる。ゆれは enemy の別のテストで確かめる）
const BALANCE = {
  ...REAL_BALANCE,
  expTable: [0, 10, 22, 45, 70, 100, 140, 190, 250, 320],
  enemyDamageSpread: 0,
  // 表が Lv10 までなので、進化も Lv10 に固定する（本番は Lv25。M20 の いその決定）
  party: { ...REAL_BALANCE.party, evolveLevel: 10 },
}
const ctx = fixtureContext('full', BALANCE)
const NORMAL_LV1 = BALANCE.party.hpTypes.normal.base
const KINOKON = FIRST_COMPANION

/** エリアに入り、フィールドから1体目の戦闘まで進める */
const start = (save: Save, seed = 1, c: GameContext = ctx) =>
  act(act(save, startAction(save, seed), c), { type: 'advance' }, c)

/** モンスターの一部を差し替えたコンテンツの ctx */
function ctxWith(patches: Readonly<Record<string, Partial<Monster>>>): GameContext {
  const content = fixtureContent('full')
  return createGameContext(
    {
      ...content,
      monsters: content.monsters.map((m) => ({ ...m, ...patches[m.id] })),
    },
    BALANCE,
  )
}

/** 顔ぶれのスキルを、すぐ使えるようにする */
const ready = (save: Save): Save => ({
  ...save,
  run: { ...runOf(save), members: runOf(save).members.map((m) => ({ ...m, cooldown: 0 })) },
})

/** 顔ぶれの HP を変える */
const withHp = (save: Save, hp: Readonly<Record<string, number>>): Save => ({
  ...save,
  run: {
    ...runOf(save),
    members: runOf(save).members.map((m) => ({ ...m, hp: hp[m.id] ?? m.hp })),
  },
})

const memberOf = (save: Save, id: string) => {
  const m = runOf(save).members.find((x) => x.id === id)
  if (m === undefined) throw new Error(`顔ぶれにいません: ${id}`)
  return m
}

const monsterOf = (save: Save, c: GameContext = ctx): Monster => {
  const m = c.index.monsterById.get(battleOf(save).monsterId)
  if (m === undefined) throw new Error('モンスターがいません')
  return m
}

/** 出題中の問題に正解したときの与ダメージ（D8 の式。ため なし） */
function expectedDamage(save: Save, favorites: readonly GenreId[]): number {
  const q = battleOf(save).current?.question
  if (q === undefined) throw new Error('出題中ではありません')
  const m = monsterOf(save)
  return q.stars * (q.genre === m.weakness ? 2 : 1) + (favorites.includes(q.genre) ? 1 : 0)
}

/** 候補にない、問題のあるジャンル */
function genreNotIn(save: Save): GenreId {
  const options = battleOf(save).genreOptions.map((o) => o.genre)
  const genre = ctx.index.availableGenres.find((g) => !options.includes(g))
  if (genre === undefined) throw new Error('候補にないジャンルがありません')
  return genre
}

/** 正解すると弱点を突けないジャンル（候補にあれば） */
function nonWeaknessOption(save: Save): GenreId {
  const battle = battleOf(save)
  const weakness = ctx.index.monsterById.get(battle.monsterId)?.weakness
  const option = battle.genreOptions.find((o) => o.genre !== weakness)
  if (option === undefined) throw new Error('弱点以外の候補がありません')
  return option.genre
}

describe('ステージの開始と顔ぶれ（M19 の D9・D10）', () => {
  it('仲間がいなくて1体目が知恵比べなら、空の顔ぶれで始まる', () => {
    const field = act(fresh(), startAction(fresh()), ctx)
    expect(runOf(field).battle).toBeNull()
    expect(runOf(field).members).toEqual([])
    expect(field.events).toEqual([{ type: 'fieldEntered', reasons: [] }])
    const save = act(field, { type: 'advance' }, ctx)
    expect(battleOf(save)).toMatchObject({
      monsterId: KINOKON,
      isTutorial: true,
      enemyHp: BALANCE.tutorial.correctToWin,
    })
    expect(save.bestiary[KINOKON]).toEqual({ status: 'met', defeated: 0, favoriteKnown: false })
  })

  it('仲間がいれば、つれていく子が全快・スキルは要る正解の数から・いそ の スキルは すぐ使える', () => {
    const save = start(veteran())
    const run = runOf(save)
    expect(run.members).toEqual([{ id: KINOKON, hp: NORMAL_LV1, cooldown: 3 }])
    expect(run).toMatchObject({ spellCooldowns: {}, skillUses: 0, readyIdle: 0, combo: 0 })
    expect(save.progress.party).toEqual([KINOKON])
    expect(save.progress.lastAreaId).toBe('forest')
  })

  it('受け付けない顔ぶれ（仲間にいない・重複・4匹以上・仲間がいるのに空・知恵比べでないのに空）', () => {
    const v = veteran(0, [
      'kinokon-forest',
      'mokomoko-forest',
      'piyokoro-forest',
      'hanapyon-forest',
    ])
    const invalid = (save: Save, party: readonly string[]) =>
      expect(tryAct(save, { ...startAction(save), party }, ctx)).toBe(save)
    invalid(veteran(), ['mokomoko-forest'])
    invalid(veteran(), [KINOKON, KINOKON])
    invalid(v, ['kinokon-forest', 'mokomoko-forest', 'piyokoro-forest', 'hanapyon-forest'])
    invalid(veteran(), [])
    // 仲間がいなくても、知恵比べが終わっていれば（1体目が知恵比べでなければ）始められない
    const noCompanion: Save = { ...fresh(), tutorial: { firstBattleDone: true, seenTips: [] } }
    invalid(noCompanion, [])
    // 3匹までなら選んで始められ、次の札の顔ぶれとして残る
    const three = act(v, { ...startAction(v), party: ['piyokoro-forest', KINOKON] }, ctx)
    expect(three.progress.party).toEqual(['piyokoro-forest', KINOKON])
    expect(runOf(three).members.map((m) => m.id)).toEqual(['piyokoro-forest', KINOKON])
  })

  it('ステージに出るザコの中から、図鑑で未遭遇のザコを優先して選ぶ（M13 の D3）', () => {
    const met = ['kinokon-forest', 'mokomoko-forest']
    const base = veteran()
    const save: Save = {
      ...base,
      bestiary: Object.fromEntries(
        met.map((id) => [id, { status: 'met' as const, defeated: 1, favoriteKnown: false }]),
      ),
    }
    for (const seed of [1, 2, 3, 4, 5]) {
      const ids = runOf(start(save, seed)).zakoIds
      expect(ids).toHaveLength(2)
      expect(ids).toContain('piyokoro-forest')
    }
  })

  it('最初の相手を決められる。数も乱数の流れも変わらず、同じ子は2度出ない（M22）', () => {
    const save = veteran()
    for (const seed of [1, 2, 3, 4, 5]) {
      const plain = runOf(act(save, startAction(save, seed), ctx))
      const run = runOf(
        act(save, { ...startAction(save, seed), firstZako: 'mokomoko-forest' }, ctx),
      )
      expect(run.zakoIds[0]).toBe('mokomoko-forest')
      expect(run.zakoIds).toHaveLength(plain.zakoIds.length)
      expect(new Set(run.zakoIds).size).toBe(run.zakoIds.length)
      expect(run.rngState).toEqual(plain.rngState)
      // そのステージにいない子なら、ないのと同じ
      const other = act(save, { ...startAction(save, seed), firstZako: 'fukuron-forest' }, ctx)
      expect(runOf(other).zakoIds).toEqual(plain.zakoIds)
    }
  })

  it('同じシードなら同じ展開', () => {
    expect(start(veteran(), 7)).toStrictEqual(start(veteran(), 7))
  })
})

describe('無効な行動（同じ参照を返し、eventSeq も変わらない。C5）', () => {
  const invalid = (save: Save, action: Act, c: GameContext = ctx) => {
    expect(tryAct(save, action, c)).toBe(save)
  }

  it('seq が save.eventSeq と違う（連打や古い画面からの行動）', () => {
    const save = start(veteran())
    const answered = answerRight(choose(save, ctx), ctx)
    const next = act(answered, { type: 'next' }, ctx)
    expect(step(next, { type: 'next', seq: answered.eventSeq }, ctx)).toBe(next)
    expect(step(save, { type: 'chooseGenre', genre: 'ikimono', seq: 99 }, ctx)).toBe(save)
  })

  it('run があるときの startStage、存在しない・解放されていないエリア、たどり着いていないステージ', () => {
    const save = start(veteran())
    invalid(save, startAction(save))
    invalid(veteran(), startAction(veteran(), 1, 'nowhere'))
    invalid(veteran(), startAction(veteran(), 1, 'forest', 1))
    invalid(veteran(), startAction(veteran(), 1, 'forest', 9))
  })

  it('その場面で許されない行動', () => {
    const save = start(veteran())
    invalid(save, { type: 'answer', choice: 'せいかい1' })
    invalid(save, { type: 'next' })
    invalid(save, { type: 'advance' })
    invalid(save, { type: 'retryBoss' })
    invalid(save, { type: 'restartStage' })
    invalid(save, { type: 'nextStage' })
    invalid(save, { type: 'chooseGenre', genre: genreNotIn(save) })
    const asked = choose(save, ctx)
    invalid(asked, { type: 'answer', choice: 'ない選択肢' })
    const answered = answerRight(asked, ctx)
    invalid(answered, { type: 'castSpell', spell: 'iyashi' })
    invalid(answered, { type: 'useSkill', companionId: KINOKON })
    invalid(fresh(), { type: 'next' })
  })

  it('覚えていない・待ちの・効き目がない いそ の スキル', () => {
    const save = start(veteran())
    // ぬしを倒していないので まもりのたて は覚えていない。HP が満タンなので いやし も効かない
    invalid(save, { type: 'castSpell', spell: 'mamorinotate' })
    invalid(save, { type: 'castSpell', spell: 'iyashi' })
    const hurt = withHp(save, { [KINOKON]: 3 })
    const waiting: Save = { ...hurt, run: { ...runOf(hurt), spellCooldowns: { iyashi: 2 } } }
    invalid(waiting, { type: 'castSpell', spell: 'iyashi' })
  })
})

describe('知恵比べ（M19 の N8・D9）', () => {
  it('正解で「あと ○問」が1つ減る。敵の番はなく、HP はない', () => {
    const save = choose(start(fresh()), ctx, 'ikimono')
    expect(battleOf(save).current?.drawnStars).toBe(1)
    const hit = answerRight(save, ctx)
    expect(battleOf(hit).enemyHp).toBe(2)
    expect(hit.events.map((e) => e.type)).toEqual(['answered', 'tutorialPoint', 'weaknessRevealed'])
    expect(hit.events).toContainEqual({ type: 'tutorialPoint', left: 2 })
    expect(hit.bestiary[KINOKON]?.status).toBe('weaknessKnown')
  })

  it('まちがえても負けない（答えを見せるだけ）。撤退はできる', () => {
    let save = start(fresh())
    for (let i = 0; i < 5; i++) {
      const missed = answerWrong(choose(save, ctx, nonWeaknessOption(save)), ctx)
      expect(missed.events.some((e) => e.type === 'enemyAttack')).toBe(false)
      expect(canExit(missed)).toBe(true)
      save = act(missed, { type: 'next' }, ctx)
      expect(battleOf(save).phase).toBe('selectGenre')
    }
    expect(act(save, { type: 'exit' }, ctx).run).toBeNull()
  })

  it('知恵比べでは いそ の スキルも 仲間の スキルも使えない', () => {
    const save = start(fresh())
    expect(tryAct(save, { type: 'castSpell', spell: 'miyaburu' }, ctx)).toBe(save)
  })

  it('3問正解で勝ち、キノコン が仲間に。このステージの残りの戦闘から一緒に戦う', () => {
    const won = fightUntilEnd(start(fresh()), ctx, true)
    expect(battleOf(won).phase).toBe('won')
    expect(won.events).toContainEqual({ type: 'companionJoined', companionId: KINOKON })
    expect(won.progress.companions).toEqual([{ id: KINOKON, exp: 5, visits: 1 }])
    expect(won.progress.party).toEqual([KINOKON])
    expect(won.tutorial.firstBattleDone).toBe(true)
    const run = runOf(won)
    expect(run.members).toEqual([{ id: KINOKON, hp: NORMAL_LV1, cooldown: 3 }])
    // 残りの並びに、仲間になった子を出さない
    expect(run.zakoIds.slice(1)).not.toContain(KINOKON)
    const next = act(act(won, { type: 'next' }, ctx), { type: 'advance' }, ctx)
    expect(battleOf(next).isTutorial).toBe(false)
  })

  it('チュートリアルのリセットの後は、仲間を つれて知恵比べ。勝っても仲間は増えない', () => {
    const joined = act(
      act(fightUntilEnd(start(fresh()), ctx, true), { type: 'next' }, ctx),
      {
        type: 'exit',
      },
      ctx,
    )
    const reset = resetTutorial(joined)
    const save = start(reset)
    expect(battleOf(save).isTutorial).toBe(true)
    expect(runOf(save).members.map((m) => m.id)).toEqual([KINOKON])
    const won = fightUntilEnd(save, ctx, true)
    expect(won.events.some((e) => e.type === 'companionJoined')).toBe(false)
    expect(won.progress.companions).toHaveLength(1)
  })
})

describe('戦闘（4.4・4.9、M19 の D5・D8）', () => {
  it('正解：★ × 弱点倍率 ＋ 仲間の得意。コンボ +1。相手が生きていれば相手の番', () => {
    const save = choose(start(veteran(), 4), ctx)
    const damage = expectedDamage(save, ['tabemono'])
    const hit = answerRight(save, ctx)
    const attack = hit.events.find((e) => e.type === 'playerAttack')
    expect(attack).toMatchObject({ damage, kind: 'normal', by: null })
    expect(battleOf(hit).damageDealt).toBe(damage)
    expect(runOf(hit).combo).toBe(1)
    if (battleOf(hit).enemyHp > 0) {
      expect(hit.events).toContainEqual(
        expect.objectContaining({
          type: 'enemyAttack',
          hits: [
            {
              targetId: KINOKON,
              damage: monsterOf(hit).attack,
              hpAfter: NORMAL_LV1 - monsterOf(hit).attack,
              fainted: false,
            },
          ],
          sweep: false,
        }),
      )
    }
  })

  it.each([false, true])(
    '敵の得意と重なっても★1の攻撃を軽減せず、発見も起こらない（旧記録 %s）',
    (favoriteKnown) => {
      const save = start(veteran(0, [KINOKON, 'mokomoko-forest']))
      const id = battleOf(save).monsterId
      const c = ctxWith({ [id]: { favorite: 'tabemono', weakness: 'ikimono' } })
      const battle = {
        ...battleOf(save),
        shuffleIndex: undefined,
        genreOptions: [{ genre: 'tabemono', stars: 1 } as const],
      }
      const before: Save = {
        ...save,
        bestiary: { [id]: { status: 'met', defeated: 0, favoriteKnown } },
        run: { ...runOf(save), battle },
      }
      const hit = answerRight(choose(before, c, 'tabemono'), c)
      expect(hit.events.find((e) => e.type === 'playerAttack')).toMatchObject({
        resisted: false,
        damage: 3,
        hits: [
          { damage: 2, favorite: true },
          { damage: 1, favorite: false },
        ],
      })
      expect(hit.events.some((e) => e.type === 'favoriteRevealed')).toBe(false)
      expect(hit.bestiary).toEqual(before.bestiary)
    },
  )

  it('不正解：ねらわれた子の HP が減り、コンボが0。全員 気絶したら負け', () => {
    const save = start(veteran(), 4)
    const attack = monsterOf(save).attack
    const missed = answerWrong(choose(save, ctx), ctx)
    expect(memberOf(missed, KINOKON).hp).toBe(NORMAL_LV1 - attack)
    expect(runOf(missed).damageTaken).toBe(attack)
    const low = withHp(save, { [KINOKON]: 1 })
    const dead = answerWrong(choose(low, ctx), ctx)
    expect(dead.events).toContainEqual(
      expect.objectContaining({
        type: 'enemyAttack',
        hits: [{ targetId: KINOKON, damage: monsterOf(low).attack, hpAfter: 0, fainted: true }],
        fatal: true,
      }),
    )
    expect(canExit(dead)).toBe(false)
    expect(battleOf(act(dead, { type: 'next' }, ctx)).phase).toBe('lost')
  })

  it('2匹なら、気絶した子は もう ねらわれず、得意・スキルに出ない。ステージが終わるまで起きない', () => {
    const v = veteran(0, [KINOKON, 'piyokoro-forest'])
    const save = withHp(start(v, 2), { 'piyokoro-forest': 0 })
    const missed = answerWrong(choose(save, ctx), ctx)
    const event = missed.events.find((e) => e.type === 'enemyAttack')
    expect(event?.type === 'enemyAttack' ? event.hits.map((h) => h.targetId) : []).toEqual([
      KINOKON,
    ])
    expect(event).toMatchObject({ fatal: false })
    // 気絶している子のスキルは進まない
    const hit = answerRight(choose(save, ctx), ctx)
    expect(memberOf(hit, 'piyokoro-forest').cooldown).toBe(
      memberOf(save, 'piyokoro-forest').cooldown,
    )
    const readied = ready(save)
    expect(tryAct(readied, { type: 'useSkill', companionId: 'piyokoro-forest' }, ctx)).toBe(readied)
    // いやし は気絶した子を起こさない
    const hurt = withHp(save, { [KINOKON]: 3 })
    const healed = act(hurt, { type: 'castSpell', spell: 'iyashi' }, ctx)
    expect(memberOf(healed, 'piyokoro-forest').hp).toBe(0)
    expect(memberOf(healed, KINOKON).hp).toBe(
      3 + Math.ceil(NORMAL_LV1 * BALANCE.spells.iyashi.healRate),
    )
  })

  it('全体攻撃を かばう で受けると、その子が全員の分をまとめて受ける（いその決定 2026-12-11）', () => {
    const c = ctxWith({ 'mokomoko-forest': { sweep: true }, 'kinokon-forest': { sweep: true } })
    const v = veteran(0, [KINOKON, 'piyokoro-forest'])
    for (const seed of [1, 2, 3, 4, 5]) {
      const save = start(v, seed, c)
      if (battleOf(save).monsterId === 'piyokoro-forest') continue
      const run = runOf(save)
      const battle = battleOf(save)
      const covering: Save = {
        ...save,
        run: {
          ...run,
          battle: {
            ...battle,
            cover: { by: KINOKON, left: 2 },
            enemyTurns: BALANCE.bossSweep.every - 1,
          },
        },
      }
      const missed = answerWrong(choose(covering, c), c)
      const event = missed.events.find((e) => e.type === 'enemyAttack')
      expect(event).toMatchObject({ sweep: true, covered: true })
      expect(event?.type === 'enemyAttack' ? event.hits.map((h) => h.targetId) : []).toEqual([
        KINOKON,
      ])
      const one = memberOf(save, 'piyokoro-forest').hp - memberOf(missed, 'piyokoro-forest').hp
      expect(one).toBe(0)
      expect(event?.type === 'enemyAttack' ? event.damage : 0).toBeGreaterThan(0)
      const monster = c.index.monsterById.get(battle.monsterId)
      if (monster === undefined) throw new Error('敵がいません')
      const single = enemyStats(monster, battle.difficulty, BALANCE).attack
      // 全体攻撃の1匹ぶん（攻撃力 × multiplier の切り上げ）× 2匹ぶん
      expect(event?.type === 'enemyAttack' ? event.damage : 0).toBe(
        Math.ceil(single * BALANCE.bossSweep.multiplier) * 2,
      )
      expect(battleOf(missed).cover).toEqual({ by: KINOKON, left: 1 })
      return
    }
    throw new Error('全体攻撃の敵に会うシードがありません')
  })

  it('全体攻撃の強敵は、every 回ごとに 気絶していない全員に当て、1つ前の番の終わりに予告する', () => {
    const c = ctxWith({ 'mokomoko-forest': { sweep: true }, 'kinokon-forest': { sweep: true } })
    const v = veteran(0, [KINOKON, 'piyokoro-forest'])
    for (const seed of [1, 2, 3, 4, 5]) {
      const save = start(v, seed, c)
      if (battleOf(save).monsterId === 'piyokoro-forest') continue
      // 1回目の番：ふつうの攻撃（1匹）
      const first = answerWrong(choose(save, c), c)
      const firstAttack = first.events.find((e) => e.type === 'enemyAttack')
      expect(firstAttack).toMatchObject({ sweep: false })
      // every 回目の前の番：予告が出る
      const run = runOf(save)
      const before: Save = {
        ...save,
        run: { ...run, battle: { ...battleOf(save), enemyTurns: BALANCE.bossSweep.every - 2 } },
      }
      const warned = answerWrong(choose(before, c), c)
      expect(warned.events.some((e) => e.type === 'sweepWarning')).toBe(true)
      // every 回目の番：全員に当たる
      const sweepSave: Save = {
        ...save,
        run: { ...run, battle: { ...battleOf(save), enemyTurns: BALANCE.bossSweep.every - 1 } },
      }
      const missed = answerWrong(choose(sweepSave, c), c)
      const event = missed.events.find((e) => e.type === 'enemyAttack')
      expect(event).toMatchObject({ sweep: true })
      expect(event?.type === 'enemyAttack' ? event.hits.map((h) => h.targetId).sort() : []).toEqual(
        [KINOKON, 'piyokoro-forest'].sort(),
      )
      return
    }
    throw new Error('全体攻撃の敵に会うシードがありません')
  })

  it('正解で、気絶していない子のスキルが1つ進む（その子の得意のジャンルなら2つ）', () => {
    const save = choose(start(veteran(), 3), ctx)
    const genre = battleOf(save).current?.question.genre
    const hit = answerRight(save, ctx)
    expect(memberOf(hit, KINOKON).cooldown).toBe(3 - (genre === 'tabemono' ? 2 : 1))
    // まちがえたら進まない
    const missed = answerWrong(choose(start(veteran(), 3), ctx), ctx)
    expect(memberOf(missed, KINOKON).cooldown).toBe(3)
  })
})

describe('仲間の スキル（M19 の D7、docs/monster-roster.md 3章）', () => {
  it('2ばい：ため の枠に入り、次の正解が2倍。使った子は要る正解の数に戻り、1ターン1回', () => {
    const save = ready(start(veteran(), 4))
    const used = act(save, { type: 'useSkill', companionId: KINOKON }, ctx)
    expect(used.events).toEqual([{ type: 'companionSkill', companionId: KINOKON, skill: 'double' }])
    expect(battleOf(used).prepared).toEqual({
      kind: 'double',
      by: KINOKON,
      power: 2,
      left: 1,
      keepOnMiss: false,
    })
    expect(memberOf(used, KINOKON).cooldown).toBe(3)
    expect(runOf(used).skillUses).toBe(1)
    // 1ターン1回（クールタイムを戻しても、同じターンには使えない）
    const again = ready(used)
    expect(tryAct(again, { type: 'useSkill', companionId: KINOKON }, ctx)).toBe(again)
    const asked = choose(used, ctx)
    const hit = answerRight(asked, ctx)
    expect(hit.events.find((e) => e.type === 'playerAttack')).toMatchObject({
      kind: 'double',
      by: KINOKON,
      damage: expectedDamage(asked, ['tabemono']) * 2,
    })
    expect(battleOf(hit).prepared).toBeNull()
  })

  it('ため を外すと消える。なんどでも（クマゴン）は 正解するまで残る', () => {
    const lost = answerWrong(
      choose(act(ready(start(veteran(), 4)), { type: 'useSkill', companionId: KINOKON }, ctx), ctx),
      ctx,
    )
    expect(lost.events).toContainEqual({ type: 'preparedLost', prepared: 'double' })
    expect(battleOf(lost).prepared).toBeNull()
    const boss = 'kumagon-forest'
    const kept = answerWrong(
      choose(
        act(ready(start(veteran(0, [boss]), 4)), { type: 'useSkill', companionId: boss }, ctx),
        ctx,
      ),
      ctx,
    )
    expect(kept.events.some((e) => e.type === 'preparedLost')).toBe(false)
    expect(battleOf(kept).prepared).toMatchObject({ kind: 'double', keepOnMiss: true })
  })

  it('みのりの うた（トロピケラ。M23）：3回の正解まで、仲間1匹ずつに ＋power。外すと消える（keepOnMiss は BALANCE）', () => {
    const boss = 'kumagon-forest'
    const c = ctxWith({ [boss]: { skill: 'harvest' } })
    const s = BALANCE.party.skills.harvest
    const used = act(
      ready(start(veteran(0, [boss]), 4, c)),
      { type: 'useSkill', companionId: boss },
      c,
    )
    expect(used.events).toEqual([{ type: 'companionSkill', companionId: boss, skill: 'harvest' }])
    expect(battleOf(used).prepared).toEqual({
      kind: 'plus',
      by: boss,
      power: s.power,
      left: s.uses,
      keepOnMiss: s.keepOnMiss,
    })
    // 敵の HP を多くして、1回の正解では倒れないようにする
    const tough: Save = {
      ...used,
      run: { ...runOf(used), battle: { ...battleOf(used), enemyHp: 99 } },
    }
    const asked = choose(tough, c)
    const hit = answerRight(asked, c)
    const attack = hit.events.find((e) => e.type === 'playerAttack')
    expect(attack).toMatchObject({ kind: 'plus', by: boss })
    const plain = answerRight(
      choose(
        { ...tough, run: { ...runOf(tough), battle: { ...battleOf(tough), prepared: null } } },
        c,
      ),
      c,
    ).events.find((e) => e.type === 'playerAttack')
    const attackers = runOf(asked).members.filter((m) => m.hp > 0).length
    if (attack?.type === 'playerAttack' && plain?.type === 'playerAttack') {
      expect(attack.damage).toBe(plain.damage + s.power * attackers)
    }
    expect(battleOf(hit).prepared).toMatchObject({ kind: 'plus', left: s.uses - 1 })
    const lost = answerWrong(choose(tough, c), c)
    expect(lost.events).toContainEqual({ type: 'preparedLost', prepared: 'plus' })
    expect(battleOf(lost).prepared).toBeNull()
  })

  it('ほしあげ：★ を1つ上に数える。進化（evolveLevel）すると3回の正解まで効く', () => {
    const donguri = 'donguri-forest'
    const used = act(
      ready(start(veteran(0, [donguri]), 4)),
      { type: 'useSkill', companionId: donguri },
      ctx,
    )
    expect(battleOf(used).prepared).toMatchObject({ kind: 'starUp', power: 1, left: 2 })
    const evolved = act(
      ready(start(veteran(BALANCE.expTable[BALANCE.party.evolveLevel - 1] ?? 0, [donguri]), 4)),
      { type: 'useSkill', companionId: donguri },
      ctx,
    )
    expect(battleOf(evolved).prepared).toMatchObject({ kind: 'starUp', left: 3 })
  })

  it('かばう：次の敵の攻撃を、その子が代わりに受ける', () => {
    const moko = 'mokomoko-forest'
    const save = ready(start(veteran(0, ['piyokoro-forest', moko]), 2))
    const covered = act(save, { type: 'useSkill', companionId: moko }, ctx)
    expect(battleOf(covered).cover).toEqual({ by: moko, left: 1 })
    const missed = answerWrong(choose(covered, ctx), ctx)
    expect(missed.events.find((e) => e.type === 'enemyAttack')).toMatchObject({
      covered: true,
      hits: [expect.objectContaining({ targetId: moko })],
    })
    expect(battleOf(missed).cover).toBeNull()
  })

  it('とくいよび：候補の1つを、つれている子の得意のジャンルにする（候補に もう得意があれば、その★を1つ上に）', () => {
    const hana = 'hanapyon-forest'
    for (const seed of [1, 2, 3, 4, 5]) {
      const save = ready(start(veteran(0, [hana]), seed))
      const had = battleOf(save).genreOptions.find((o) => o.genre === 'geijutsu')
      const used = act(save, { type: 'useSkill', companionId: hana }, ctx)
      expect(used.events).toContainEqual({ type: 'genreOptionsRefreshed' })
      const now = battleOf(used).genreOptions.find((o) => o.genre === 'geijutsu')
      expect(now).toBeDefined()
      if (had?.stars !== undefined && had.stars < 5) {
        expect(now?.stars).toBeGreaterThan(had.stars)
      }
    }
  })

  it('はやよみ：いそ の スキルの残りを へらす。ちえのおしえ：ほかの子の クールタイムを 0 に', () => {
    const c = ctxWith({
      'fukuron-forest': { skill: 'quickRead' },
      'nossori-forest': { skill: 'resetAllies' },
    })
    const quick = ready(start(veteran(0, ['fukuron-forest']), 1, c))
    const waiting: Save = {
      ...quick,
      run: { ...runOf(quick), spellCooldowns: { iyashi: 5, miyaburu: 1 } },
    }
    const read = act(waiting, { type: 'useSkill', companionId: 'fukuron-forest' }, c)
    expect(runOf(read).spellCooldowns).toEqual({ iyashi: 3 })
    // 待ちがなければ押せない
    expect(tryAct(quick, { type: 'useSkill', companionId: 'fukuron-forest' }, c)).toBe(quick)

    const save = start(veteran(0, ['nossori-forest', KINOKON]), 1, c)
    const resetter: Save = {
      ...save,
      run: {
        ...runOf(save),
        members: runOf(save).members.map((m) => ({ ...m, cooldown: m.id === KINOKON ? 3 : 0 })),
      },
    }
    const reset = act(resetter, { type: 'useSkill', companionId: 'nossori-forest' }, c)
    expect(memberOf(reset, KINOKON).cooldown).toBe(0)
    expect(memberOf(reset, 'nossori-forest').cooldown).toBeGreaterThan(0)
  })

  it('使える仲間のスキルを使わずに答えると readyIdle が増え、使うと 0 に戻る（光らせる案内。D12）', () => {
    const save = ready(start(veteran(), 4))
    const idle = answerWrong(choose(save, ctx), ctx)
    expect(runOf(idle).readyIdle).toBe(1)
    const used = act(ready(save), { type: 'useSkill', companionId: KINOKON }, ctx)
    expect(runOf(used).readyIdle).toBe(0)
  })
})

describe('いそ の スキル（M19 の D6。MP なし・クールタイム）', () => {
  it('いやし：気絶していない子の HP を最大HP の healRate 戻し、答えるたびに残りが1つ戻る', () => {
    const save = withHp(start(veteran(), 4), { [KINOKON]: 3 })
    const healed = act(save, { type: 'castSpell', spell: 'iyashi' }, ctx)
    const amount = Math.ceil(NORMAL_LV1 * BALANCE.spells.iyashi.healRate)
    expect(memberOf(healed, KINOKON).hp).toBe(3 + amount)
    expect(healed.events).toEqual([{ type: 'spellCast', spell: 'iyashi', healed: amount }])
    expect(runOf(healed).spellCooldowns).toEqual({ iyashi: BALANCE.spells.iyashi.cooldown })
    const answered = answerWrong(choose(healed, ctx), ctx)
    expect(runOf(answered).spellCooldowns).toEqual({ iyashi: BALANCE.spells.iyashi.cooldown - 1 })
  })

  it('みやぶる：弱点だけを明かし、図鑑に記録する', () => {
    const save = start(veteran(), 4)
    const cast = act(save, { type: 'castSpell', spell: 'miyaburu' }, ctx)
    const m = monsterOf(save)
    expect(cast.events).toEqual([
      { type: 'spellCast', spell: 'miyaburu', genre: m.weakness },
      { type: 'weaknessRevealed', by: 'spell' },
    ])
    expect(cast.bestiary[m.id]).toMatchObject({ status: 'weaknessKnown', favoriteKnown: false })
  })

  it('ふたつけし は 洞窟の ぬしの後。まもりのたて は 森の ぬしの後（K2）', () => {
    const one: Save = {
      ...veteran(),
      progress: { ...veteran().progress, clearedAreaIds: ['forest'] },
    }
    const save = start(one, 4)
    const shield = act(save, { type: 'castSpell', spell: 'mamorinotate' }, ctx)
    expect(battleOf(shield).shield).toBe(true)
    const asked = choose(save, ctx)
    expect(tryAct(asked, { type: 'castSpell', spell: 'futatsukeshi' }, ctx)).toBe(asked)
  })
})

describe('勝利と成長（4.7、M19 の D4）', () => {
  it('つれている子は経験値を全部、つれていない仲間は半分もらう', () => {
    const base = veteran(0, [KINOKON, 'piyokoro-forest'])
    const save: Save = { ...base, progress: { ...base.progress, party: [KINOKON] } }
    const won = fightUntilEnd(start(save, 4), ctx, true)
    const exp = ctx.index.monsterById.get(battleOf(won).monsterId)?.exp ?? 0
    expect(won.events).toContainEqual({ type: 'expGained', amount: exp, reason: 'victory' })
    expect(won.progress.companions).toEqual([
      { id: KINOKON, exp, visits: 1 },
      { id: 'piyokoro-forest', exp: Math.floor(exp / 2), visits: 1 },
    ])
  })

  it('レベルアップで、増えた最大HP の分だけ回復する。仲間ごとに levelUp', () => {
    const save = withHp(start(veteran(8), 4), { [KINOKON]: 10 })
    const won = fightUntilEnd(save, ctx, true)
    const gain = BALANCE.party.hpTypes.normal.perLevel
    expect(won.events).toContainEqual({
      type: 'levelUp',
      companionId: KINOKON,
      from: 1,
      to: 2,
      maxHpGain: gain,
      evolved: false,
    })
    expect(memberOf(won, KINOKON).hp).toBe(10 - runOf(won).damageTaken + gain)
  })

  it('次のザコに進んでも、HP は回復しない（4.6 の持ち越し）', () => {
    const hurt = withHp(start(veteran(1000), 4), { [KINOKON]: 10 })
    const won = fightUntilEnd(hurt, ctx, true)
    const hp = memberOf(won, KINOKON).hp
    const next = act(act(won, { type: 'next' }, ctx), { type: 'advance' }, ctx)
    expect(memberOf(next, KINOKON).hp).toBe(hp)
  })
})

describe('ボス戦と敗北（4.10、M19 の N7）', () => {
  it('ボスに勝つとエリアクリア。はじめてなら いそ が スキルを1つ覚える', () => {
    const gate = toBossGate(veteran(1000), ctx)
    const won = fightUntilEnd(act(gate, { type: 'advance' }, ctx), ctx, true)
    expect(won.progress.clearedAreaIds).toEqual(['forest'])
    expect(won.events).toContainEqual(
      expect.objectContaining({ type: 'areaCleared', areaId: 'forest', firstClear: true }),
    )
    expect(won.events).toContainEqual({ type: 'spellLearned', spell: 'mamorinotate' })
    expect(act(won, { type: 'next' }, ctx).run).toBeNull()
  })

  it('もういちど：全員 全快して気絶から戻り、いそ の スキルは すぐ使える。仲間のスキルの貯まりは残す', () => {
    const gate = toBossGate(veteran(), ctx)
    const boss = act(gate, { type: 'advance' }, ctx)
    const lost = fightUntilEnd(boss, ctx, false)
    expect(battleOf(lost).phase).toBe('lost')
    const withWait: Save = { ...lost, run: { ...runOf(lost), spellCooldowns: { iyashi: 3 } } }
    const retried = act(withWait, { type: 'retryBoss' }, ctx)
    const info = companionInfo(retried, KINOKON, ctx)
    expect(memberOf(retried, KINOKON).hp).toBe(info?.maxHp)
    expect(memberOf(retried, KINOKON).cooldown).toBe(memberOf(lost, KINOKON).cooldown)
    expect(runOf(retried).spellCooldowns).toEqual({})
    expect(retried.progress.lossStreaks.forest).toEqual({ area: 1, boss: 1 })
  })

  it('ザコに負けたら、そのステージの頭（全快・気絶から戻る）から', () => {
    const lost = act(fightUntilEnd(start(veteran(), 4), ctx, false), { type: 'restartStage' }, ctx)
    expect(runOf(lost).members).toEqual([{ id: KINOKON, hp: NORMAL_LV1, cooldown: 3 }])
    expect(runOf(lost).battle).toBeNull()
  })
})

describe('ステージ（M13 の D3、M19 の D14）', () => {
  it('ボスのいないステージの最後のザコを倒すとステージクリア。［次の ステージへ］で全快・スキルは要る数から', () => {
    const cleared = toStageClear(start(veteran(1000)), ctx)
    expect(cleared.progress.reachedStage).toEqual({ forest: 1 })
    expect(cleared.events).toContainEqual(
      expect.objectContaining({ type: 'stageCleared', stageIndex: 0, firstClear: true }),
    )
    const hurt: Save = {
      ...withHp(cleared, { [KINOKON]: 3 }),
      run: {
        ...runOf(withHp(cleared, { [KINOKON]: 3 })),
        spellCooldowns: { iyashi: 2 },
        skillUses: 2,
      },
    }
    const next = act(hurt, { type: 'nextStage' }, ctx)
    const info = companionInfo(next, KINOKON, ctx)
    expect(runOf(next)).toMatchObject({
      stageIndex: 1,
      members: [{ id: KINOKON, hp: info?.maxHp, cooldown: info?.cooldown }],
      spellCooldowns: {},
      skillUses: 0,
      questionsAnswered: 0,
      stageAnswers: [],
      stageShards: 0,
    })
  })
})

describe('撤退と、難易度の変更（4.14・4.2・M19 の D13）', () => {
  it('戦闘中も撤退できる。入り直すと全快', () => {
    const missed = answerWrong(choose(start(veteran(), 4), ctx), ctx)
    expect(canExit(missed)).toBe(true)
    const out = act(missed, { type: 'exit' }, ctx)
    expect(out.run).toBeNull()
    expect(memberOf(start(out), KINOKON).hp).toBe(NORMAL_LV1)
  })

  it('難易度で敵の HP・攻撃力が変わる（戦闘の頭の難易度で決まる）', () => {
    const relaxed = start(veteran(), 4)
    const hard = start(setDifficulty(veteran(), 'challenge'), 4)
    const m = monsterOf(relaxed)
    expect(battleOf(relaxed).enemyHp).toBe(enemyStats(m, 'relaxed', BALANCE).hp)
    expect(battleOf(hard).enemyHp).toBe(enemyStats(m, 'challenge', BALANCE).hp)
    expect(battleOf(hard).enemyHp).toBeGreaterThan(battleOf(relaxed).enemyHp)
    // 戦闘中に変えても、この戦闘の強さは変わらない
    const changed = setDifficulty(relaxed, 'challenge')
    expect(battleOf(changed).difficulty).toBe('relaxed')
  })
})

describe('入力を書き換えない（C4）', () => {
  it('凍結した save とコンテンツで、すべての行動が通る', () => {
    const frozen = createGameContext(deepFreeze(fixtureContent('full')), BALANCE)
    const f = (save: Save, action: Act) => act(deepFreeze(save), action, frozen)
    let save = f(fresh(), startAction(fresh(), 5))
    save = f(save, { type: 'advance' })
    save = fightUntilEnd(deepFreeze(save), frozen, true)
    save = f(save, { type: 'next' })
    save = f(withHp(save, { [KINOKON]: 3 }), { type: 'castSpell', spell: 'iyashi' })
    save = f(save, { type: 'advance' })
    save = f(save, { type: 'castSpell', spell: 'miyaburu' })
    save = f(ready(save), { type: 'useSkill', companionId: KINOKON })
    save = f(save, { type: 'chooseGenre', genre: battleOf(save).genreOptions[0]?.genre ?? 'sansu' })
    save = f(save, { type: 'answer', choice: battleOf(save).current?.question.correct ?? '' })
    save = f(save, { type: 'next' })
    save = f(save, { type: 'exit' })
    // 1匹だけでも新しいぬしに再挑戦して勝てるよう、ここで仲間をLv10にする。
    const companions = save.progress.companions.map((m) => ({ ...m, exp: 320 }))
    save = toBossGate(deepFreeze({ ...save, progress: { ...save.progress, companions } }), frozen)
    save = f(save, { type: 'advance' })
    save = fightUntilEnd(deepFreeze(save), frozen, false)
    save = f(save, { type: 'retryBoss' })
    save = f(save, { type: 'advance' })
    save = fightUntilEnd(deepFreeze(save), frozen, true)
    expect(battleOf(save).phase).toBe('won')
    save = f(save, { type: 'next' })
    expect(save.run).toBeNull()
  })
})

describe('turn の手助け（テストの書き間違いを防ぐ）', () => {
  it('1ターン進めると、結果表示の次の場面になる', () => {
    const save = turn(start(veteran(), 4), ctx, false)
    expect(['selectGenre', 'lost']).toContain(battleOf(save).phase)
  })
})
