// step（エリアの進行と戦闘）のテスト（M2 の 2.3、C4・C5・C11〜C19、M7 の D1〜D5）。
// fixtures の森：キノコン（HP4・攻撃1・経験値5・弱点いきもの。チュートリアル）、
// クマゴン（ボス。HP16・攻撃3・経験値30・弱点たべもの）。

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
  fightUntilEnd,
  fresh,
  runOf,
  toBossGate,
  toStageClear,
  tryAct,
  turn,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { BALANCE as REAL_BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { missionDone } from './missions.ts'
import { nextLevelExp, playerLevel } from './progression.ts'
import { floorByRate } from './rate.ts'
import { canExit, step } from './run.ts'
import { lossAdvice, setDifficulty } from './save.ts'
import type { GenreId } from './types.ts'

// 経験値の数を前提にしたテストなので、必要経験値の表を固定する（本番の表は sim で調整する）
const BALANCE = { ...REAL_BALANCE, expTable: [0, 10, 22, 45, 70, 100, 140, 190, 250, 320] }
const ctx = fixtureContext('full', BALANCE)
/** エリアに入り、フィールドから1体目の戦闘まで進める */
const start = (save: Save, seed = 1, c: GameContext = ctx) =>
  act(
    act(save, { type: 'startStage', areaId: 'forest', stageIndex: 0, seed }, c),
    { type: 'advance' },
    c,
  )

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

describe('エリアの開始', () => {
  it('フィールドから始まり、止まる理由はない（HP・MP 全快、次はザコ。M7 の D5）', () => {
    const field = act(
      fresh(),
      { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 1 },
      ctx,
    )
    expect(runOf(field).battle).toBeNull()
    expect(field.eventSeq).toBe(1)
    expect(field.events).toEqual([{ type: 'fieldEntered', reasons: [], learned: [] }])
  })

  it('HP・MP が全快で、advance で1体目の戦闘が始まる。新しいプレイヤーの1体目はチュートリアルのザコ', () => {
    const save = start(fresh())
    const run = runOf(save)
    expect(run.hp).toBe(BALANCE.player.baseHp)
    expect(run.mp).toBe(5)
    expect(run.combo).toBe(0)
    expect(run.gauge).toBe(0)
    expect(run.stageIndex).toBe(0)
    // fixtures の森のステージ1はザコ2体
    expect(run.zakoIds).toHaveLength(2)
    expect(new Set(run.zakoIds).size).toBe(2)
    expect(run.zakoIds[0]).toBe('kinokon-forest')
    const battle = battleOf(save)
    expect(battle).toMatchObject({
      monsterId: 'kinokon-forest',
      isTutorial: true,
      phase: 'selectGenre',
    })
    expect(save.bestiary['kinokon-forest']).toEqual({ status: 'met', defeated: 0 })
    expect(battle.prepared).toBeNull()
    expect(save.eventSeq).toBe(2)
    expect(save.events).toEqual([
      {
        type: 'battleStart',
        monsterId: 'kinokon-forest',
        isBoss: false,
        isTutorial: true,
        weaknessKnown: false,
      },
    ])
  })

  it('ステージに出るザコの中から、図鑑で未遭遇のザコを優先して選ぶ（D5・M13 の D3）', () => {
    const met = ['kinokon-forest', 'mokomoko-forest']
    const base = veteran()
    const save = {
      ...base,
      bestiary: Object.fromEntries(met.map((id) => [id, { status: 'met' as const, defeated: 1 }])),
    }
    for (const seed of [1, 2, 3, 4, 5]) {
      const ids = runOf(start(save, seed)).zakoIds
      expect(ids).toHaveLength(2)
      expect(ids).toContain('piyokoro-forest')
      // ステージ1に出ないザコは選ばない
      for (const id of ids) {
        expect(['kinokon-forest', 'mokomoko-forest', 'piyokoro-forest']).toContain(id)
      }
    }
  })

  it('ステージのザコの種類が zakoCount より少なければ、足りない分だけ重複を許す', () => {
    const content = fixtureContent('full')
    const area = content.areas[0]
    if (area === undefined) throw new Error('エリアがありません')
    const small = createGameContext(
      {
        ...content,
        areas: [
          {
            ...area,
            stages: [
              {
                zakoCount: 4,
                monsterIds: ['kinokon-forest', 'mokomoko-forest'],
                missions: [
                  { kind: 'noMiss' },
                  { kind: 'quick', questions: 9 },
                  { kind: 'combo', combo: 2 },
                ],
              },
              ...area.stages.slice(1),
            ],
          },
        ],
      },
      BALANCE,
    )
    const ids = runOf(start(veteran(), 1, small)).zakoIds
    expect(ids).toHaveLength(4)
    expect(new Set(ids)).toEqual(new Set(['kinokon-forest', 'mokomoko-forest']))
  })

  it('同じシードなら同じ展開', () => {
    expect(start(fresh(), 7)).toStrictEqual(start(fresh(), 7))
  })
})

describe('無効な行動（同じ参照を返し、eventSeq も変わらない。C5）', () => {
  const invalid = (save: Save, action: Act, c: GameContext = ctx) => {
    expect(tryAct(save, action, c)).toBe(save)
  }

  it('seq が save.eventSeq と違う（連打や古い画面からの行動）', () => {
    const save = start(fresh())
    const asked = choose(save, ctx)
    const answered = answerRight(asked, ctx)
    const won = act(answered, { type: 'next' }, ctx)
    // 同じ seq の「次へ」がもう一度届いても無視する
    expect(step(won, { type: 'next', seq: answered.eventSeq }, ctx)).toBe(won)
    expect(step(save, { type: 'chooseGenre', genre: 'ikimono', seq: 99 }, ctx)).toBe(save)
  })

  it('古い seq のいやし（2回目の連打）は唱えない', () => {
    const hurt = act(answerWrong(choose(start(fresh()), ctx), ctx), { type: 'next' }, ctx)
    const healed = act(hurt, { type: 'castSpell', spell: 'iyashi' }, ctx)
    expect(step(healed, { type: 'castSpell', spell: 'iyashi', seq: hurt.eventSeq }, ctx)).toBe(
      healed,
    )
  })

  it('run があるときの startStage、存在しない・解放されていないエリア、たどり着いていないステージ', () => {
    const save = start(fresh())
    invalid(save, { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 1 })
    invalid(fresh(), { type: 'startStage', areaId: 'nowhere', stageIndex: 0, seed: 1 })
    invalid(fresh(), { type: 'startStage', areaId: 'forest', stageIndex: 1, seed: 1 })
    invalid(fresh(), { type: 'startStage', areaId: 'forest', stageIndex: -1, seed: 1 })
    invalid(fresh(), { type: 'startStage', areaId: 'forest', stageIndex: 9, seed: 1 })
    const content = fixtureContent('full')
    const forest = content.areas[0]
    if (forest === undefined) throw new Error('エリアがありません')
    const twoAreas = createGameContext(
      { ...content, areas: [forest, { ...forest, id: 'sea', order: 2 }] },
      BALANCE,
    )
    invalid(fresh(), { type: 'startStage', areaId: 'sea', stageIndex: 0, seed: 1 }, twoAreas)
  })

  it('その場面で許されない行動', () => {
    const save = start(fresh())
    invalid(save, { type: 'answer', choice: 'せいかい1' })
    invalid(save, { type: 'next' })
    invalid(save, { type: 'advance' })
    invalid(save, { type: 'retryBoss' })
    invalid(save, { type: 'restartStage' })
    invalid(save, { type: 'nextStage' })
    invalid(save, { type: 'chooseGenre', genre: genreNotIn(save) })
    const asked = choose(save, ctx)
    invalid(asked, { type: 'chooseGenre', genre: 'ikimono' })
    invalid(asked, { type: 'answer', choice: 'ない選択肢' })
    const answered = answerRight(asked, ctx)
    invalid(answered, { type: 'answer', choice: battleOf(asked).current?.question.correct ?? '' })
    invalid(answered, { type: 'castSpell', spell: 'iyashi' })
    invalid(fresh(), { type: 'next' })
  })

  it('習得していない・MP が足りない・効果がない呪文', () => {
    const save = start(fresh())
    // Lv1：みやぶる・ふたつけしは未習得。HP が満タンなのでいやしも効果がない
    invalid(save, { type: 'castSpell', spell: 'miyaburu' })
    invalid(save, { type: 'castSpell', spell: 'iyashi' })
    invalid(save, { type: 'castSpell', spell: 'yobinaoshi' })
    const run = runOf(save)
    const hurtNoMp = { ...save, run: { ...run, hp: 3, mp: 2 } }
    invalid(hurtNoMp, { type: 'castSpell', spell: 'iyashi' })
  })

  it('ザコに負けたときの retryBoss', () => {
    const lost = fightUntilEnd(start(fresh()), ctx, false)
    expect(battleOf(lost).phase).toBe('lost')
    invalid(lost, { type: 'retryBoss' })
  })

  it('ふたつけしで消した選択肢は選べない', () => {
    const save = choose(start(veteran(22)), ctx)
    const cast = act(save, { type: 'castSpell', spell: 'futatsukeshi' }, ctx)
    const removed = battleOf(cast).current?.removed ?? []
    expect(removed).toHaveLength(2)
    for (const choice of removed) invalid(cast, { type: 'answer', choice })
    invalid(cast, { type: 'castSpell', spell: 'futatsukeshi' })
  })
})

describe('チュートリアル戦（D6・D19）', () => {
  it('1問目は、どのジャンルでも★1（ちょうせんでも）', () => {
    const save = start(fresh({ profile: { ...fresh().profile, difficulty: 'challenge' } }))
    const asked = choose(save, ctx, nonWeaknessOption(save))
    expect(battleOf(asked).current?.drawnStars).toBe(1)
  })

  it('弱点のジャンルが毎ターン候補にある', () => {
    let save = start(fresh(), 3)
    for (let i = 0; i < 3; i++) {
      expect(battleOf(save).genreOptions.map((o) => o.genre)).toContain('ikimono')
      save = turn(save, ctx, false, nonWeaknessOption(save))
    }
  })

  it('いやしが回復量どおりに効く HP まで初めて減ったとき、いやしの説明のきっかけを1回だけ出す', () => {
    // Lv1 の最大HP（24）から、いやしの回復量（12）を引いた HP まで、キノコン（攻撃力1）の攻撃で減ったときに出す
    const healTips = (s: Save) => s.events.filter((e) => e.type === 'tip').length
    const maxHp = BALANCE.player.baseHp
    const healAt = maxHp - Math.ceil(maxHp * BALANCE.spells.iyashi.healRate)
    let save = start(fresh())
    for (let hp = maxHp - 1; hp > healAt; hp--) {
      save = answerWrong(choose(save, ctx), ctx)
      expect(runOf(save).hp).toBe(hp)
      expect(healTips(save)).toBe(0)
      save = act(save, { type: 'next' }, ctx)
    }
    save = answerWrong(choose(save, ctx), ctx)
    expect(runOf(save).hp).toBe(healAt)
    expect(save.events).toContainEqual({ type: 'tip', tip: 'healIntro' })
    expect(save.tutorial.seenTips).toEqual(['healIntro'])
    const again = answerWrong(choose(act(save, { type: 'next' }, ctx), ctx), ctx)
    expect(healTips(again)).toBe(0)
  })

  it('危険時の案内が出る HP まで一気に減ったときは、いやしの説明を出さない', () => {
    const save = start(fresh())
    const nearDeath: Save = { ...save, run: { ...runOf(save), hp: 2 } }
    const hit = answerWrong(choose(nearDeath, ctx), ctx)
    expect(runOf(hit).hp).toBe(1)
    expect(hit.events.some((e) => e.type === 'tip')).toBe(false)
  })

  it('勝ったらチュートリアル戦は終わり、次の挑戦の1体目はチュートリアルではない', () => {
    const won = fightUntilEnd(start(fresh()), ctx, true)
    expect(won.tutorial.firstBattleDone).toBe(true)
    const between = act(won, { type: 'next' }, ctx)
    const next = act(between, { type: 'advance' }, ctx)
    expect(battleOf(next).isTutorial).toBe(false)
  })

  it('負けたら、入口からの次の挑戦の1体目もチュートリアル戦', () => {
    const lost = fightUntilEnd(start(fresh()), ctx, false)
    expect(lost.tutorial.firstBattleDone).toBe(false)
    const again = act(act(lost, { type: 'restartStage' }, ctx), { type: 'advance' }, ctx)
    expect(battleOf(again)).toMatchObject({ monsterId: 'kinokon-forest', isTutorial: true })
  })
})

describe('戦闘（4.4・4.5・4.9）', () => {
  it('正解：★ × 弱点倍率のダメージ、コンボ +1、弱点が判明して図鑑に記録', () => {
    const save = choose(start(fresh()), ctx, 'ikimono')
    const current = battleOf(save).current
    expect(current?.question.stars).toBe(1)
    const hit = answerRight(save, ctx)
    const battle = battleOf(hit)
    expect(battle.phase).toBe('result')
    expect(battle.enemyHp).toBe(2)
    expect(battle.damageDealt).toBe(2)
    expect(battle.weaknessHit).toBe(true)
    expect(runOf(hit).combo).toBe(1)
    expect(hit.bestiary['kinokon-forest']?.status).toBe('weaknessKnown')
    expect(hit.questions.stats[current?.question.id ?? '']).toEqual({ shown: 1, correct: 1 })
    expect(hit.events).toContainEqual({
      type: 'playerAttack',
      damage: 2,
      kind: 'normal',
      weakness: true,
      enemyHpAfter: 2,
      finishing: false,
    })
    expect(hit.events).toContainEqual({ type: 'weaknessRevealed', by: 'answer' })
  })

  it('不正解：敵の攻撃力ぶん HP が減り、コンボが0になる', () => {
    let save = start(veteran(), 4)
    save = turn(save, ctx, true)
    save = turn(save, ctx, true)
    // シードを変えて、2問で倒してしまうと何も確かめずに終わるので、場面を確かめておく
    expect(battleOf(save).phase).toBe('selectGenre')
    const before = runOf(save)
    const monster = ctx.index.monsterById.get(battleOf(save).monsterId)
    const missed = answerWrong(choose(save, ctx), ctx)
    expect(runOf(missed).hp).toBe(before.hp - (monster?.attack ?? 0))
    expect(runOf(missed).combo).toBe(0)
    expect(runOf(missed).damageTaken).toBe(before.damageTaken + (monster?.attack ?? 0))
    expect(missed.events).toContainEqual({ type: 'comboReset', previous: before.combo })
  })

  it('交代制：正解しても相手が生きていれば相手の攻撃が来る。とどめを刺したら来ない（M7 の D15）', () => {
    const hit = answerRight(choose(start(fresh()), ctx, 'ikimono'), ctx)
    expect(battleOf(hit).enemyHp).toBe(2)
    const maxHp = BALANCE.player.baseHp
    // キノコンの攻撃力は1
    expect(hit.events.map((e) => e.type)).toEqual([
      'answered',
      'playerAttack',
      'weaknessRevealed',
      'gaugeChanged',
      'enemyAttack',
    ])
    expect(hit.events).toContainEqual({
      type: 'enemyAttack',
      damage: 1,
      hpAfter: maxHp - 1,
      fatal: false,
      charged: false,
      shielded: false,
      blocked: 0,
    })
    expect(runOf(hit)).toMatchObject({ hp: maxHp - 1, damageTaken: 1 })
    const finish = answerRight(choose(act(hit, { type: 'next' }, ctx), ctx, 'ikimono'), ctx)
    expect(battleOf(finish).enemyHp).toBe(0)
    expect(finish.events.some((e) => e.type === 'enemyAttack')).toBe(false)
    expect(runOf(finish).hp).toBe(maxHp - 1)
  })

  it('交代制：正解の後の相手の攻撃で HP が0になったら負け', () => {
    const save = choose(start(fresh()), ctx, 'ikimono')
    const low: Save = { ...save, run: { ...runOf(save), hp: 1 } }
    const hit = answerRight(low, ctx)
    expect(hit.events).toContainEqual({
      type: 'enemyAttack',
      damage: 1,
      hpAfter: 0,
      fatal: true,
      charged: false,
      shielded: false,
      blocked: 0,
    })
    expect(battleOf(act(hit, { type: 'next' }, ctx)).phase).toBe('lost')
  })

  it('結果表示の次へで、新しい候補のジャンル選択に戻る', () => {
    const save = act(answerWrong(choose(start(fresh()), ctx), ctx), { type: 'next' }, ctx)
    const battle = battleOf(save)
    expect(battle.phase).toBe('selectGenre')
    expect(battle.current).toBeNull()
    expect(battle.genreOptions).toHaveLength(4)
  })

  it('2回目に同じ敵に会ったときは、最初から弱点が判明している', () => {
    let save = start(fresh())
    while (battleOf(save).phase !== 'won') save = turn(save, ctx, true, 'ikimono')
    expect(save.bestiary['kinokon-forest']).toEqual({ status: 'weaknessKnown', defeated: 1 })
    // 撤退して、キノコンだけのエリアに入り直すと、battleStart で弱点が既知と分かる
    const exited = act(act(save, { type: 'next' }, ctx), { type: 'exit' }, ctx)
    const content = fixtureContent('full')
    const area = content.areas[0]
    if (area === undefined) throw new Error('エリアがありません')
    const onlyKinokon = createGameContext(
      {
        ...content,
        areas: [
          {
            ...area,
            stages: [
              {
                zakoCount: 2,
                monsterIds: ['kinokon-forest'],
                missions: [
                  { kind: 'noMiss' },
                  { kind: 'quick', questions: 9 },
                  { kind: 'combo', combo: 2 },
                ],
              },
              ...area.stages.slice(1),
            ],
          },
        ],
      },
      BALANCE,
    )
    const met = start(exited, 1, onlyKinokon)
    expect(met.events[0]).toMatchObject({ type: 'battleStart', weaknessKnown: true })
  })
})

describe('呪文（4.8。ターンを消費しない）', () => {
  it('いやし：最大HPの50%（切り上げ）回復し、敵は攻撃しない', () => {
    const save = start(fresh())
    const hurt = { ...save, run: { ...runOf(save), hp: 2 } }
    const healed = act(hurt, { type: 'castSpell', spell: 'iyashi' }, ctx)
    // Lv1 の最大HP 24 の 50% ＝ 12
    expect(runOf(healed).hp).toBe(14)
    expect(runOf(healed).mp).toBe(2)
    expect(battleOf(healed).phase).toBe('selectGenre')
    expect(healed.events).toEqual([{ type: 'spellCast', spell: 'iyashi', healed: 12 }])
    // 最大HPで止まる
    const nearlyFull = { ...save, run: { ...runOf(save), hp: 23 } }
    expect(runOf(act(nearlyFull, { type: 'castSpell', spell: 'iyashi' }, ctx)).hp).toBe(24)
  })

  it('いやしの回復量の丸めは、割合を差し替えても1ずれない（0.3 × 10 = 3）', () => {
    const c = fixtureContext('full', {
      ...BALANCE,
      player: { ...BALANCE.player, baseHp: 10 },
      spells: { ...BALANCE.spells, iyashi: { ...BALANCE.spells.iyashi, healRate: 0.3 } },
    })
    const save = start(fresh(), 1, c)
    const hurt = { ...save, run: { ...runOf(save), hp: 2 } }
    expect(runOf(act(hurt, { type: 'castSpell', spell: 'iyashi' }, c)).hp).toBe(5)
  })

  it('みやぶる：弱点が判明して図鑑に記録。判明済みなら唱えられない', () => {
    const save = start(veteran(10))
    const cast = act(save, { type: 'castSpell', spell: 'miyaburu' }, ctx)
    const monsterId = battleOf(save).monsterId
    expect(cast.bestiary[monsterId]?.status).toBe('weaknessKnown')
    expect(runOf(cast).mp).toBe(runOf(save).mp - 1)
    expect(cast.events).toContainEqual({ type: 'weaknessRevealed', by: 'spell' })
    expect(tryAct(cast, { type: 'castSpell', spell: 'miyaburu' }, ctx)).toBe(cast)
  })

  it('ふたつけし：出題中だけ。まちがいを2つ消す', () => {
    const save = start(veteran(22))
    expect(tryAct(save, { type: 'castSpell', spell: 'futatsukeshi' }, ctx)).toBe(save)
    const asked = choose(save, ctx)
    const cast = act(asked, { type: 'castSpell', spell: 'futatsukeshi' }, ctx)
    const current = battleOf(cast).current
    expect(current?.removed).toHaveLength(2)
    expect(current?.removed).not.toContain(current?.question.correct)
    expect(runOf(cast).mp).toBe(runOf(asked).mp - 2)
  })
})

describe('勝利と成長（4.7）', () => {
  it('ザコに勝つと経験値が付き、次へで戦闘の間、advance で次のザコ', () => {
    const won = fightUntilEnd(start(fresh()), ctx, true)
    expect(battleOf(won).phase).toBe('won')
    expect(won.progress.exp).toBe(5)
    expect(runOf(won).defeatedCount).toBe(1)
    expect(won.events[0]).toEqual({ type: 'enemyDefeated', monsterId: 'kinokon-forest' })
    expect(won.events).toContainEqual({ type: 'expGained', amount: 5, reason: 'victory' })
    const between = act(won, { type: 'next' }, ctx)
    expect(runOf(between).battle).toBeNull()
    const next = act(between, { type: 'advance' }, ctx)
    expect(battleOf(next).monsterId).toBe(runOf(next).zakoIds[1])
  })

  it('次のザコに進んでも、HP・MP は回復しない（4.6 の持ち越し）', () => {
    // レベルが上がりきった状態で、レベルアップの回復が起きないようにする
    const save = start(veteran(1000))
    const peeked = act(save, { type: 'castSpell', spell: 'miyaburu' }, ctx)
    const hurt = act(answerWrong(choose(peeked, ctx), ctx), { type: 'next' }, ctx)
    const won = fightUntilEnd(hurt, ctx, true)
    const { hp, mp } = runOf(won)
    const { maxHp, maxMp } = playerLevel(won.progress.exp, BALANCE)
    expect(hp).toBeLessThan(maxHp)
    expect(mp).toBeLessThan(maxMp)
    const next = act(act(won, { type: 'next' }, ctx), { type: 'advance' }, ctx)
    expect(runOf(next)).toMatchObject({ hp, mp })
  })

  it('レベルアップで、HP・MP が増えた分だけ回復し、呪文を覚える', () => {
    const base = fresh()
    const save = start({ ...base, progress: { ...base.progress, exp: 8 } })
    const hurt = answerWrong(choose(save, ctx), ctx)
    const won = fightUntilEnd(act(hurt, { type: 'next' }, ctx), ctx, true)
    expect(won.progress.exp).toBe(13)
    // Lv1 の最大HP から受けたダメージを引き、レベルアップで増えた分（+6）だけ回復する
    expect(runOf(won).hp).toBe(BALANCE.player.baseHp - runOf(won).damageTaken + 6)
    expect(runOf(won).mp).toBe(5 + 1)
    expect(won.events).toContainEqual({
      type: 'levelUp',
      from: 1,
      to: 2,
      maxHpGain: 6,
      maxMpGain: 1,
    })
    expect(won.events).toContainEqual({ type: 'spellLearned', spell: 'miyaburu' })
  })
})

describe('ボス戦と敗北（4.5・4.10、D7・D8）', () => {
  it('ボスに負けると、与えたダメージに応じた経験値が付く（回復はしない）', () => {
    const boss = act(toBossGate(veteran(), ctx), { type: 'advance' }, ctx)
    const hit = turn(boss, ctx, true, nonWeaknessOption(boss))
    const dealt = battleOf(hit).damageDealt
    const expBefore = hit.progress.exp
    const lost = fightUntilEnd(hit, ctx, false)
    expect(battleOf(lost).phase).toBe('lost')
    expect(runOf(lost).hp).toBe(0)
    const expected = Math.floor((30 * dealt) / 16)
    expect(lost.progress.exp).toBe(expBefore + expected)
    expect(lost.events).toContainEqual({
      type: 'expGained',
      amount: expected,
      reason: 'bossDefeat',
    })
    expect(lost.progress.lossStreaks.forest).toEqual({ area: 1, boss: 1 })
  })

  it('ボスに負けた経験値でレベルアップしても、HP は0のまま（C13）', () => {
    const boss = act(toBossGate(veteran(), ctx), { type: 'advance' }, ctx)
    const hit = turn(boss, ctx, true, nonWeaknessOption(boss))
    // 次のレベルまで経験値1の状態にしてから負ける（与えたダメージは1以上なので、経験値は1以上付く）
    const { level } = playerLevel(hit.progress.exp, BALANCE)
    const almost = {
      ...hit,
      progress: { ...hit.progress, exp: (nextLevelExp(level, BALANCE) ?? 0) - 1 },
    }
    const lost = fightUntilEnd(almost, ctx, false)
    expect(battleOf(lost).phase).toBe('lost')
    expect(lost.events).toContainEqual(expect.objectContaining({ type: 'levelUp' }))
    expect(runOf(lost).hp).toBe(0)
  })

  it('ボス敗北時の経験値の割合を差し替えても、丸めが1ずれない（C14。0.29）', () => {
    const c = fixtureContext('full', { ...BALANCE, bossDefeatExpRate: 0.29 })
    const boss = act(toBossGate(veteran(), c), { type: 'advance' }, c)
    let hit = boss
    for (let i = 0; i < 2; i++) hit = turn(hit, c, true, nonWeaknessOption(hit))
    const dealt = battleOf(hit).damageDealt
    const lost = fightUntilEnd(hit, c, false)
    const expected = floorByRate(30 * dealt, 0.29, 16)
    // 割合を先に掛けると 0.29 × 30 = 8.7 の誤差で1少なくなる値がある。期待値は誤差を補正した丸め
    expect(expected).toBe(Math.floor((29 * 30 * dealt) / (100 * 16)))
    expect(lost.events).toContainEqual({
      type: 'expGained',
      amount: expected,
      reason: 'bossDefeat',
    })
  })

  it('ボスに1ダメージも与えずに負けたときは、経験値0で expGained を出さない', () => {
    const boss = act(toBossGate(veteran(), ctx), { type: 'advance' }, ctx)
    const lost = fightUntilEnd(boss, ctx, false)
    expect(battleOf(lost).damageDealt).toBe(0)
    expect(lost.events).toEqual([{ type: 'playerDefeated' }])
  })

  it('もういちど：HP・MP 全快、コンボ0で、ボスの手前のフィールドから。記録のカウンタとゲージは続ける', () => {
    const lost = fightUntilEnd(
      act(toBossGate(veteran(), ctx), { type: 'advance' }, ctx),
      ctx,
      false,
    )
    const withGauge: Save = { ...lost, run: { ...runOf(lost), gauge: 2 } }
    const retry = act(withGauge, { type: 'retryBoss' }, ctx)
    const run = runOf(retry)
    const { maxHp, maxMp } = playerLevel(retry.progress.exp, BALANCE)
    expect(run.hp).toBe(maxHp)
    expect(run.mp).toBe(maxMp)
    expect(run.combo).toBe(0)
    expect(run.gauge).toBe(2)
    expect(run.questionsAnswered).toBe(runOf(lost).questionsAnswered)
    expect(run.battle).toBeNull()
    expect(retry.events).toEqual([{ type: 'fieldEntered', reasons: ['boss'], learned: [] }])
    const boss = act(retry, { type: 'advance' }, ctx)
    expect(battleOf(boss)).toMatchObject({ isBoss: true, damageDealt: 0, prepared: null })
  })

  it('入口から：ザコの並びを決め直し、カウンタを0に。直近の問題と連続敗北数は引き継ぐ', () => {
    const lost = fightUntilEnd(
      act(toBossGate(veteran(), ctx), { type: 'advance' }, ctx),
      ctx,
      false,
    )
    const withGauge: Save = { ...lost, run: { ...runOf(lost), gauge: 2 } }
    const restart = act(act(withGauge, { type: 'restartStage' }, ctx), { type: 'advance' }, ctx)
    const run = runOf(restart)
    expect(run.gauge).toBe(0)
    expect(run.defeatedCount).toBe(0)
    expect(run.questionsAnswered).toBe(0)
    expect(run.damageTaken).toBe(0)
    expect(run.recentQuestionIds).toEqual(runOf(lost).recentQuestionIds)
    expect(battleOf(restart).isBoss).toBe(false)
    expect(restart.progress.lossStreaks.forest).toEqual({ area: 1, boss: 1 })
  })

  it('負けた後にエリアを出ても、連続敗北数は消えない（D8・D20）', () => {
    const lost = fightUntilEnd(start(veteran()), ctx, false)
    const exited = act(lost, { type: 'exit' }, ctx)
    expect(exited.run).toBeNull()
    expect(exited.progress.lossStreaks.forest).toEqual({ area: 1, boss: 0 })
    const again = fightUntilEnd(start(exited), ctx, false)
    expect(lossAdvice(again, 'forest', BALANCE)).toEqual({
      suggestRelaxed: false,
      recommendRetry: false,
    })
    const challenger = setDifficulty(again, 'normal')
    expect(lossAdvice(challenger, 'forest', BALANCE).suggestRelaxed).toBe(true)
  })

  it('ボスに勝つとエリアクリア（記録・クリア済み・連続敗北数を0）。次へで冒険マップ', () => {
    const base = veteran()
    const withStreak = {
      ...base,
      progress: { ...base.progress, lossStreaks: { forest: { area: 1, boss: 0 } } },
    }
    const gate = toBossGate(withStreak, ctx)
    const won = fightUntilEnd(act(gate, { type: 'advance' }, ctx), ctx, true)
    expect(won.progress.clearedAreaIds).toEqual(['forest'])
    expect(won.progress.lossStreaks).toEqual({})
    const record = won.records.forest
    expect(record?.clears).toBe(1)
    // ボスのステージの記録は boss の枠（M13 の D2）。ほかのステージはステージクリアのときに付いている
    expect(Object.keys(record?.stages ?? {}).sort()).toEqual(['0', '1'])
    // 交代制なので、正解だけでも相手の番でダメージを受ける（ノーダメージは一撃で倒し続けたときだけ）
    const noDamage = runOf(won).damageTaken === 0
    // ミッションの王冠（M13 の 7.2）：最後のステージの missions を、勝ったときの run で判定する
    const bossMissions = ctx.index.areaById.get('forest')?.stages.at(-1)?.missions ?? []
    const { maxHp } = playerLevel(won.progress.exp, ctx.balance)
    const crowns = bossMissions.map((m) => missionDone(m, runOf(won), maxHp))
    expect(record?.boss?.noDamageClear).toBe(noDamage)
    expect(record?.boss?.missions).toEqual(crowns)
    expect(record?.boss?.fewestQuestions).toBe(runOf(won).questionsAnswered)
    expect(won.events).toContainEqual({
      type: 'areaCleared',
      areaId: 'forest',
      firstClear: true,
      newRecords: ['bestCombo', 'fewestQuestions', ...(noDamage ? ['noDamageClear'] : [])],
      newMissions: crowns.flatMap((done, i) => (done ? [i] : [])),
    })
    const done = act(won, { type: 'next' }, ctx)
    expect(done.run).toBeNull()
    // 2回目のクリアは firstClear が false、クリア回数は 2
    const again = fightUntilEnd(act(toBossGate(done, ctx, 2), { type: 'advance' }, ctx), ctx, true)
    expect(again.records.forest?.clears).toBe(2)
    expect(again.events).toContainEqual(
      expect.objectContaining({ type: 'areaCleared', firstClear: false }),
    )
  })
})

describe('ステージ（M13 の D3）', () => {
  it('ボスのいないステージの最後のザコを倒すとステージクリア（たどり着いたステージ・記録）', () => {
    const cleared = toStageClear(start(fresh()), ctx)
    const run = runOf(cleared)
    expect(run.stageIndex).toBe(0)
    expect(run.defeatedCount).toBe(2)
    expect(battleOf(cleared).phase).toBe('won')
    expect(cleared.progress.reachedStage).toEqual({ forest: 1 })
    const record = cleared.records.forest
    expect(record?.clears).toBe(0)
    expect(record?.boss).toBeNull()
    expect(record?.stages['0']).toMatchObject({
      clears: 1,
      fewestQuestions: run.questionsAnswered,
      bestCombo: run.bestComboInRun,
    })
    expect(cleared.events).toContainEqual(
      expect.objectContaining({
        type: 'stageCleared',
        areaId: 'forest',
        stageIndex: 0,
        firstClear: true,
      }),
    )
    // 2回目と、クリア済みのエリア（v2 から移したプレイヤーはステージの記録がない）では初めてではない
    const again = toStageClear(start(act(cleared, { type: 'exit' }, ctx)), ctx)
    expect(again.events).toContainEqual(
      expect.objectContaining({ type: 'stageCleared', firstClear: false }),
    )
    const migrated: Save = {
      ...veteran(),
      progress: { ...veteran().progress, clearedAreaIds: ['forest'] },
    }
    expect(toStageClear(start(migrated), ctx).events).toContainEqual(
      expect.objectContaining({ type: 'stageCleared', firstClear: false }),
    )
    // ステージクリアの場面では next・advance は無効。nextStage か exit だけ
    expect(tryAct(cleared, { type: 'next' }, ctx)).toBe(cleared)
    expect(tryAct(cleared, { type: 'advance' }, ctx)).toBe(cleared)
    expect(canExit(cleared)).toBe(true)
  })

  it('ミッション（M13 の 7.2）：答えた問題を記録し、クリアで王冠を取る。一度 取った王冠は消えない', () => {
    // いつも正解：fixtures のステージ1の2つめは「間違えずに クリア」
    const perfect = toStageClear(start(veteran()), ctx)
    const run = runOf(perfect)
    expect(run.stageAnswers).toHaveLength(run.questionsAnswered)
    expect(run.stageAnswers.every((a) => a.correct)).toBe(true)
    const missions = ctx.index.areaById.get('forest')?.stages[0]?.missions ?? []
    const { maxHp } = playerLevel(perfect.progress.exp, ctx.balance)
    const crowns = missions.map((m) => missionDone(m, run, maxHp))
    expect(missions[1]).toEqual({ kind: 'noMiss' })
    expect(crowns[1]).toBe(true)
    expect(perfect.records.forest?.stages['0']?.missions).toEqual(crowns)
    expect(perfect.events).toContainEqual(
      expect.objectContaining({
        type: 'stageCleared',
        newMissions: crowns.flatMap((done, i) => (done ? [i] : [])),
      }),
    )
    // 1問まちがえてからクリア：その王冠は取れないが、前に取った王冠は残る（新しい王冠の知らせもない）
    const again = start(act(perfect, { type: 'exit' }, ctx))
    const missed = act(answerWrong(choose(again, ctx), ctx), { type: 'next' }, ctx)
    expect(runOf(missed).stageAnswers.at(-1)?.correct).toBe(false)
    const cleared = toStageClear(missed, ctx)
    expect(cleared.records.forest?.stages['0']?.missions[1]).toBe(true)
    const event = cleared.events.find((e) => e.type === 'stageCleared')
    expect(event?.type === 'stageCleared' ? event.newMissions : []).not.toContain(1)
    // ステージの頭（つぎの ステージ・やり直し）で、答えた問題の記録は空に戻る
    expect(runOf(act(cleared, { type: 'nextStage' }, ctx)).stageAnswers).toEqual([])
  })

  it('［次の ステージへ］：次のステージの頭（全快・ゲージとコンボ 0・記録用の数 0）。直近の問題は引き継ぐ', () => {
    const cleared = toStageClear(start(veteran()), ctx)
    const hurt: Save = { ...cleared, run: { ...runOf(cleared), hp: 3, mp: 1, gauge: 2, combo: 4 } }
    const next = act(hurt, { type: 'nextStage' }, ctx)
    const run = runOf(next)
    const { maxHp, maxMp } = playerLevel(next.progress.exp, BALANCE)
    expect(run).toMatchObject({
      stageIndex: 1,
      defeatedCount: 0,
      hp: maxHp,
      mp: maxMp,
      gauge: 0,
      combo: 0,
      questionsAnswered: 0,
      damageTaken: 0,
      bestComboInRun: 0,
      battle: null,
    })
    expect(run.zakoIds).toHaveLength(1)
    expect(run.recentQuestionIds).toEqual(runOf(cleared).recentQuestionIds)
    // 覚えた呪文はステージクリアの画面で知らせたので、フィールドでは止めない
    expect(next.events).toEqual([{ type: 'fieldEntered', reasons: [], learned: [] }])
  })

  it('ステージクリアの後に出ても、たどり着いたステージは残り、そこから入れる（その先は入れない）', () => {
    const exited = act(toStageClear(start(fresh()), ctx), { type: 'exit' }, ctx)
    expect(exited.run).toBeNull()
    expect(exited.progress.reachedStage).toEqual({ forest: 1 })
    const second = act(
      exited,
      { type: 'startStage', areaId: 'forest', stageIndex: 1, seed: 3 },
      ctx,
    )
    expect(runOf(second).stageIndex).toBe(1)
    expect(
      tryAct(exited, { type: 'startStage', areaId: 'forest', stageIndex: 2, seed: 3 }, ctx),
    ).toBe(exited)
  })

  it('ザコに負けたら、そのステージの頭（全快）から。連続敗北数はエリアの単位で数える', () => {
    const second = act(
      act(toStageClear(start(veteran()), ctx), { type: 'nextStage' }, ctx),
      { type: 'advance' },
      ctx,
    )
    const lost = fightUntilEnd(second, ctx, false)
    expect(battleOf(lost).phase).toBe('lost')
    expect(lost.progress.lossStreaks.forest).toEqual({ area: 1, boss: 0 })
    const again = act(lost, { type: 'restartStage' }, ctx)
    const { maxHp } = playerLevel(again.progress.exp, BALANCE)
    expect(runOf(again)).toMatchObject({ stageIndex: 1, defeatedCount: 0, hp: maxHp })
    expect(again.progress.lossStreaks.forest).toEqual({ area: 1, boss: 0 })
  })

  it('ボスに負けたら「さいごの ステージの はじめから」で、最後のステージの頭へ', () => {
    const lost = fightUntilEnd(
      act(toBossGate(veteran(), ctx), { type: 'advance' }, ctx),
      ctx,
      false,
    )
    const again = act(lost, { type: 'restartStage' }, ctx)
    const run = runOf(again)
    expect(run.stageIndex).toBe(2)
    expect(run.defeatedCount).toBe(0)
    expect(run.battle).toBeNull()
  })

  it('クリア済みのエリアは、たどり着いた記録がなくても全ステージに入れる（移行した保存データ。D2）', () => {
    const base = veteran()
    const cleared: Save = { ...base, progress: { ...base.progress, clearedAreaIds: ['forest'] } }
    const last = act(cleared, { type: 'startStage', areaId: 'forest', stageIndex: 2, seed: 1 }, ctx)
    expect(runOf(last).stageIndex).toBe(2)
  })
})

describe('撤退と、難易度の変更（4.14・4.2）', () => {
  it('戦闘の間で撤退すると run が消え、経験値は残る。入り直すと全快でコンボ0', () => {
    const won = fightUntilEnd(start(fresh()), ctx, true)
    const exited = act(act(won, { type: 'next' }, ctx), { type: 'exit' }, ctx)
    expect(exited.run).toBeNull()
    expect(exited.progress.exp).toBe(5)
    const again = start(exited, 2)
    expect(runOf(again)).toMatchObject({
      hp: BALANCE.player.baseHp,
      mp: 5,
      combo: 0,
      defeatedCount: 0,
    })
  })

  it('戦闘中も撤退できる（ジャンル選択・出題・決着していない結果表示。M3 の D32）', () => {
    const save = start(veteran(20))
    const asked = choose(save, ctx)
    const answered = answerWrong(asked, ctx)
    expect(battleOf(answered).phase).toBe('result')
    for (const s of [save, asked, answered]) {
      expect(canExit(s)).toBe(true)
      const exited = act(s, { type: 'exit' }, ctx)
      expect(exited.run).toBeNull()
      expect(exited.eventSeq).toBe(s.eventSeq + 1)
      expect(exited.events).toEqual([])
      // 経験値・記録・図鑑・連続敗北数・クリア済みは変わらない
      expect(exited.progress).toEqual(s.progress)
      expect(exited.records).toEqual(s.records)
      expect(exited.bestiary).toEqual(s.bestiary)
    }
  })

  it('決着がついた結果表示（敵か主人公の HP が0）では撤退できない', () => {
    const save = start(fresh())
    let won = save
    for (let i = 0; i < 100 && battleOf(won).enemyHp > 0; i++) {
      won = answerRight(choose(won, ctx), ctx)
      if (battleOf(won).enemyHp > 0) won = act(won, { type: 'next' }, ctx)
    }
    expect(battleOf(won)).toMatchObject({ phase: 'result', enemyHp: 0 })
    expect(canExit(won)).toBe(false)
    expect(step(won, { type: 'exit', seq: won.eventSeq }, ctx)).toBe(won)
    const dying: Save = { ...save, run: { ...runOf(save), hp: 1 } }
    let lost = dying
    for (let i = 0; i < 100 && runOf(lost).hp > 0; i++) {
      lost = answerWrong(choose(lost, ctx), ctx)
      if (runOf(lost).hp > 0) lost = act(lost, { type: 'next' }, ctx)
    }
    expect(battleOf(lost)).toMatchObject({ phase: 'result' })
    expect(canExit(lost)).toBe(false)
    expect(step(lost, { type: 'exit', seq: lost.eventSeq }, ctx)).toBe(lost)
    // 「次へ」で勝敗を反映した後は出られる
    expect(canExit(act(lost, { type: 'next' }, ctx))).toBe(true)
  })

  it('参照切れの run（エリアがない）からも撤退できる', () => {
    const save = start(fresh())
    const broken: Save = { ...save, run: { ...runOf(save), areaId: 'nowhere' } }
    expect(act(broken, { type: 'exit' }, ctx).run).toBeNull()
  })

  it('難易度を戦闘中に変えても、次の戦闘から反映される', () => {
    const save = start(fresh())
    const changed = setDifficulty(save, 'challenge')
    expect(battleOf(changed).difficulty).toBe('relaxed')
    const won = fightUntilEnd(changed, ctx, true)
    const next = act(act(won, { type: 'next' }, ctx), { type: 'advance' }, ctx)
    expect(battleOf(next).difficulty).toBe('challenge')
  })
})

describe('★の先出し（starPreview。C7）', () => {
  it('選んだ候補の★で出題する', () => {
    const preview = fixtureContext('full', { ...BALANCE, starPreview: true })
    let save = start(veteran(), 4, preview)
    for (let i = 0; i < 5 && battleOf(save).phase === 'selectGenre'; i++) {
      const option = battleOf(save).genreOptions[0]
      if (option === undefined) throw new Error('候補がありません')
      expect(option.stars).toBeDefined()
      const asked = act(save, { type: 'chooseGenre', genre: option.genre }, preview)
      const current = battleOf(asked).current
      expect(current?.drawnStars).toBe(option.stars)
      const hit = answerRight(asked, preview)
      const attack = hit.events.find((e) => e.type === 'playerAttack')
      // ダメージは、実際に出た問題の★ × 弱点倍率（ため はしていない）
      const multiplier =
        attack?.type === 'playerAttack' && attack.weakness ? BALANCE.weaknessMultiplier : 1
      expect(attack).toMatchObject({ damage: (current?.question.stars ?? 0) * multiplier })
      save = act(hit, { type: 'next' }, preview)
    }
  })
})

describe('問題が0件になったジャンル（コンテンツの更新後の再開。D16）', () => {
  it('選ぶと、候補を作り直す', () => {
    const save = start(veteran(), 1)
    const genre = battleOf(save).genreOptions.find((o) => o.genre !== 'sansu')?.genre
    if (genre === undefined) throw new Error('候補がありません')
    const content = fixtureContent('full')
    const without = createGameContext(
      { ...content, questions: content.questions.filter((q) => q.genre !== genre) },
      BALANCE,
    )
    const refreshed = act(save, { type: 'chooseGenre', genre }, without)
    expect(refreshed.events).toEqual([{ type: 'genreOptionsRefreshed' }])
    expect(battleOf(refreshed).genreOptions.map((o) => o.genre)).not.toContain(genre)
  })
})

describe('入力を書き換えない（C4）', () => {
  it('凍結した save とコンテンツで、すべての行動が通る', () => {
    const frozen = createGameContext(deepFreeze(fixtureContent('full')), BALANCE)
    const f = (save: Save, action: Act) => act(deepFreeze(save), action, frozen)
    let save = f(veteran(45), { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 5 })
    // フィールドで いやし
    save = f({ ...save, run: { ...runOf(save), hp: 3 } }, { type: 'castSpell', spell: 'iyashi' })
    save = f(save, { type: 'advance' })
    save = f(save, { type: 'castSpell', spell: 'miyaburu' })
    save = f(save, { type: 'castSpell', spell: 'hinotama' })
    save = f(save, { type: 'chooseGenre', genre: battleOf(save).genreOptions[0]?.genre ?? 'sansu' })
    save = f(save, { type: 'answer', choice: battleOf(save).current?.question.correct ?? '' })
    save = f(save, { type: 'next' })
    save = f({ ...save, run: { ...runOf(save), gauge: 3 } }, { type: 'prepareSpecial' })
    save = f(save, { type: 'chooseGenre', genre: battleOf(save).genreOptions[0]?.genre ?? 'sansu' })
    save = f(save, { type: 'castSpell', spell: 'futatsukeshi' })
    save = f(save, { type: 'answer', choice: battleOf(save).current?.question.correct ?? '' })
    save = f(save, { type: 'next' })
    save = fightUntilEnd(deepFreeze(save), frozen, true)
    save = f(save, { type: 'next' })
    save = f(save, { type: 'advance' })
    save = fightUntilEnd(deepFreeze(save), frozen, false)
    save = f(save, { type: 'restartStage' })
    save = f(save, { type: 'advance' })
    save = fightUntilEnd(deepFreeze(save), frozen, false)
    save = f(save, { type: 'exit' })
    save = toBossGate(deepFreeze(save), frozen)
    save = f(save, { type: 'advance' })
    save = fightUntilEnd(deepFreeze(save), frozen, false)
    save = f(save, { type: 'retryBoss' })
    save = f(save, { type: 'advance' })
    save = fightUntilEnd(deepFreeze(save), frozen, true)
    save = f(save, { type: 'next' })
    expect(save.run).toBeNull()
  })
})

describe('ひっさつ（ゲージと ため。R1〜R3、M7 の D1〜D4）', () => {
  const full = (save: Save): Save => ({ ...save, run: { ...runOf(save), gauge: 3 } })

  it('正解でゲージ +1（上限3）。不正解では減らない', () => {
    let save = start(veteran(), 2)
    save = answerRight(choose(save, ctx), ctx)
    expect(runOf(save).gauge).toBe(1)
    expect(save.events).toContainEqual({ type: 'gaugeChanged', from: 0, to: 1 })
    save = act(save, { type: 'next' }, ctx)
    const missed = answerWrong(choose(save, ctx), ctx)
    expect(runOf(missed).gauge).toBe(1)
    expect(missed.events.some((e) => e.type === 'gaugeChanged')).toBe(false)
    const capped = answerRight(choose(full(save), ctx), ctx)
    expect(runOf(capped).gauge).toBe(3)
    expect(capped.events.some((e) => e.type === 'gaugeChanged')).toBe(false)
  })

  it('ためられるのは、ジャンル選択でゲージが満タンのときだけ。枠は1つ', () => {
    const save = start(veteran())
    expect(tryAct(save, { type: 'prepareSpecial' }, ctx)).toBe(save)
    const ready = full(save)
    const prepared = act(ready, { type: 'prepareSpecial' }, ctx)
    expect(battleOf(prepared).prepared).toBe('special')
    expect(runOf(prepared).gauge).toBe(3)
    expect(prepared.events).toEqual([{ type: 'specialPrepared' }])
    expect(tryAct(prepared, { type: 'prepareSpecial' }, ctx)).toBe(prepared)
    // 出題中は ためられない（R1）
    const asked = choose(ready, ctx)
    expect(tryAct(asked, { type: 'prepareSpecial' }, ctx)).toBe(asked)
  })

  it('ためて正解：★ × 弱点倍率 × 2、ゲージは 0', () => {
    const prepared = act(full(start(veteran(), 3)), { type: 'prepareSpecial' }, ctx)
    const asked = choose(prepared, ctx, nonWeaknessOption(prepared))
    const stars = battleOf(asked).current?.question.stars ?? 0
    const hit = answerRight(asked, ctx)
    expect(hit.events).toContainEqual(
      expect.objectContaining({ type: 'playerAttack', kind: 'special', damage: stars * 2 }),
    )
    expect(hit.events).toContainEqual({ type: 'gaugeChanged', from: 3, to: 0 })
    expect(runOf(hit).gauge).toBe(0)
    expect(battleOf(hit).prepared).toBeNull()
  })

  it('ためて外すと、ため は消え、ゲージは 0', () => {
    const prepared = act(full(start(veteran(), 3)), { type: 'prepareSpecial' }, ctx)
    const missed = answerWrong(choose(prepared, ctx), ctx)
    expect(missed.events).toContainEqual({ type: 'preparedLost', prepared: 'special' })
    expect(missed.events).toContainEqual({ type: 'gaugeChanged', from: 3, to: 0 })
    expect(runOf(missed).gauge).toBe(0)
    expect(battleOf(missed).prepared).toBeNull()
  })

  it('ゲージは戦闘をまたいで持ち越し、エリアを出ると消える', () => {
    const save = full(start(veteran()))
    const won = fightUntilEnd(save, ctx, true)
    const next = act(act(won, { type: 'next' }, ctx), { type: 'advance' }, ctx)
    expect(runOf(next).gauge).toBe(3)
    const again = start(act(next, { type: 'exit' }, ctx), 2)
    expect(runOf(again).gauge).toBe(0)
  })
})

describe('ひのたま（攻撃の呪文。R1・R2、M7 の D3・D4）', () => {
  // Lv4（経験値45）で覚える
  const learned = () => start(veteran(45), 3)

  it('ジャンル選択でだけ唱えられ、MP を払って ため の枠を使う', () => {
    const save = learned()
    const cast = act(save, { type: 'castSpell', spell: 'hinotama' }, ctx)
    expect(battleOf(cast).prepared).toBe('hinotama')
    expect(runOf(cast).mp).toBe(runOf(save).mp - BALANCE.spells.hinotama.mpCost)
    expect(cast.events).toEqual([{ type: 'spellCast', spell: 'hinotama' }])
    // 枠は1つ：もう一度も、ひっさつ も だめ
    expect(tryAct(cast, { type: 'castSpell', spell: 'hinotama' }, ctx)).toBe(cast)
    const fullCast: Save = { ...cast, run: { ...runOf(cast), gauge: 3 } }
    expect(tryAct(fullCast, { type: 'prepareSpecial' }, ctx)).toBe(fullCast)
    // 出題中は唱えられない
    const asked = choose(save, ctx)
    expect(tryAct(asked, { type: 'castSpell', spell: 'hinotama' }, ctx)).toBe(asked)
    // 覚えていなければ唱えられない（Lv3）
    const young = start(veteran(22), 3)
    expect(tryAct(young, { type: 'castSpell', spell: 'hinotama' }, ctx)).toBe(young)
  })

  it('正解なら ★ × 弱点倍率 ＋ 2（＋2 の案）。ゲージは +1', () => {
    const cast = act(learned(), { type: 'castSpell', spell: 'hinotama' }, ctx)
    const asked = choose(cast, ctx, nonWeaknessOption(cast))
    const stars = battleOf(asked).current?.question.stars ?? 0
    const hit = answerRight(asked, ctx)
    expect(hit.events).toContainEqual(
      expect.objectContaining({ type: 'playerAttack', kind: 'hinotama', damage: stars + 2 }),
    )
    expect(runOf(hit).gauge).toBe(1)
    expect(battleOf(hit).prepared).toBeNull()
  })

  it('2ばい の案では、弱点でも ★ × 2（重ならない）。弱点の判明は本当の弱点のときだけ', () => {
    const double = fixtureContext('full', {
      ...BALANCE,
      spells: { ...BALANCE.spells, hinotama: { ...BALANCE.spells.hinotama, effect: 'double' } },
    })
    const save = start(veteran(45), 3, double)
    const cast = act(save, { type: 'castSpell', spell: 'hinotama' }, double)
    const asked = choose(cast, double, nonWeaknessOption(cast))
    const stars = battleOf(asked).current?.question.stars ?? 0
    const hit = answerRight(asked, double)
    expect(hit.events).toContainEqual(
      expect.objectContaining({ type: 'playerAttack', damage: stars * 2, weakness: false }),
    )
    expect(hit.events.some((e) => e.type === 'weaknessRevealed')).toBe(false)
  })

  it('外すと消え、MP は戻らない。ゲージは減らない', () => {
    const cast = act(learned(), { type: 'castSpell', spell: 'hinotama' }, ctx)
    const withGauge: Save = { ...cast, run: { ...runOf(cast), gauge: 2 } }
    const missed = answerWrong(choose(withGauge, ctx), ctx)
    expect(missed.events).toContainEqual({ type: 'preparedLost', prepared: 'hinotama' })
    expect(runOf(missed).mp).toBe(runOf(cast).mp)
    expect(runOf(missed).gauge).toBe(2)
    expect(battleOf(missed).prepared).toBeNull()
  })
})

describe('フィールド（V6、M7 の D5）', () => {
  const field = (save: Save) => act(save, { type: 'next' }, ctx)

  it('HP が減っていて いやし を唱えられれば止まる（hurt）。MP がなければ止まらない', () => {
    // Lv1 の最大HP 24、いやしは12回復。HP 12 以下で止まる
    const won = fightUntilEnd(start(veteran()), ctx, true)
    const hurt = field({ ...won, run: { ...runOf(won), hp: 12 } })
    expect(hurt.events).toEqual([{ type: 'fieldEntered', reasons: ['hurt'], learned: [] }])
    const scratched = field({ ...won, run: { ...runOf(won), hp: 13 } })
    expect(scratched.events).toEqual([{ type: 'fieldEntered', reasons: [], learned: [] }])
    const noMp = field({ ...won, run: { ...runOf(won), hp: 12, mp: 2 } })
    expect(noMp.events).toEqual([{ type: 'fieldEntered', reasons: [], learned: [] }])
  })

  it('呪文を覚えた勝利の後は止まる（learned）', () => {
    const base = fresh()
    const won = fightUntilEnd(start({ ...base, progress: { ...base.progress, exp: 8 } }), ctx, true)
    expect(won.events).toContainEqual({ type: 'spellLearned', spell: 'miyaburu' })
    expect(field(won).events).toEqual([
      { type: 'fieldEntered', reasons: ['learned'], learned: ['miyaburu'] },
    ])
  })

  it('次がボスなら止まる（boss）', () => {
    const gate = toBossGate(veteran(), ctx)
    expect(gate.events).toContainEqual(
      expect.objectContaining({ type: 'fieldEntered', reasons: expect.arrayContaining(['boss']) }),
    )
  })

  it('ボスに負けて覚えた呪文は、もういちど の後のフィールドで learned になる', () => {
    const boss = act(toBossGate(veteran(), ctx), { type: 'advance' }, ctx)
    const hit = turn(boss, ctx, true, nonWeaknessOption(boss))
    // Lv2 の手前（経験値9）にして負ける：みやぶる を覚える
    const almost = { ...hit, progress: { ...hit.progress, exp: 9 } }
    const lost = fightUntilEnd(almost, ctx, false)
    expect(lost.events).toContainEqual({ type: 'spellLearned', spell: 'miyaburu' })
    const retry = act(lost, { type: 'retryBoss' }, ctx)
    expect(retry.events).toEqual([
      { type: 'fieldEntered', reasons: ['learned', 'boss'], learned: ['miyaburu'] },
    ])
  })

  it('フィールドでは いやし だけを唱えられる（HP が減っているとき）', () => {
    const won = fightUntilEnd(start(veteran(22)), ctx, true)
    const at = field({ ...won, run: { ...runOf(won), hp: 3 } })
    const healed = act(at, { type: 'castSpell', spell: 'iyashi' }, ctx)
    expect(runOf(healed).hp).toBeGreaterThan(3)
    expect(runOf(healed).battle).toBeNull()
    expect(healed.events).toEqual([expect.objectContaining({ type: 'spellCast', spell: 'iyashi' })])
    expect(tryAct(at, { type: 'castSpell', spell: 'miyaburu' }, ctx)).toBe(at)
    expect(tryAct(at, { type: 'castSpell', spell: 'futatsukeshi' }, ctx)).toBe(at)
    expect(tryAct(at, { type: 'prepareSpecial' }, ctx)).toBe(at)
    const { maxHp } = playerLevel(won.progress.exp, BALANCE)
    const fullHp = field({ ...won, run: { ...runOf(won), hp: maxHp } })
    expect(tryAct(fullHp, { type: 'castSpell', spell: 'iyashi' }, ctx)).toBe(fullHp)
  })
})
