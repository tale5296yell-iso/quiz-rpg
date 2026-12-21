// M29。森の仲間に技を持たせて、火山のデータや実際の加入時のレベルとは独立に確かめる。
import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  fightUntilEnd,
  runOf,
  toBossGate,
  tryAct,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import { partyAttack } from './damage.ts'
import { companionInfo } from './party.ts'
import { skillStatus } from './skills.ts'
import { canCast, wakeaiTransfer } from './spells.ts'
import type { CompanionSkillId, GenreId } from './types.ts'

const a = 'kinokon-forest'
const b = 'mokomoko-forest'
const c = 'donguri-forest'
const reserve = 'hanapyon-forest'
const share = { type: 'castSpell', spell: 'wakeai' } as const
const swap = { type: 'castSpell', spell: 'koutai', out: c, in: reserve } as const
const charge = { type: 'useSkill', companionId: a } as const
const content = fixtureContent('full')
function context(skill: CompanionSkillId) {
  return createGameContext(
    {
      ...content,
      monsters: content.monsters.map((m) => (m.id === a ? { ...m, skill, favorite: 'sports' } : m)),
    },
    BALANCE,
  )
}
const ctx = context('honki')

function player(clears = 10, exp = 0, visits = 1): Save {
  const save = veteran(exp, [a, b, c])
  return {
    ...save,
    progress: {
      ...save.progress,
      companions: [a, b, c, reserve].map((id) => ({ id, exp, visits })),
      clearedAreaIds: Array.from({ length: clears }, (_, i) => `area${i}`),
    },
  }
}

function withHp(save: Save, ...hp: number[]): Save {
  const run = runOf(save)
  return {
    ...save,
    run: { ...run, members: run.members.map((m, i) => ({ ...m, hp: hp[i] ?? m.hp, cooldown: 0 })) },
  }
}

const ready = enter(player(), ctx)
const hpOf = (save: Save) => runOf(save).members.map((m) => m.hp)

describe('わけあい', () => {
  it('10エリア後のジャンル選択でのみ使える。修行・知恵比べ・出題中は不可', () => {
    const save = withHp(ready, 16, 1, 0)
    expect(canCast(save, 'wakeai', ctx)).toBe(true)
    expect(canCast(withHp(enter(player(9), ctx), 16, 1, 0), 'wakeai', ctx)).toBe(false)
    expect(tryAct(save, share, ctx)).not.toBe(save)
    for (const invalid of [
      choose(save, ctx),
      { ...save, run: { ...runOf(save), mode: 'training' as const } },
      { ...save, run: { ...runOf(save), battle: { ...battleOf(save), isTutorial: true } } },
    ])
      expect(tryAct(invalid, share, ctx)).toBe(invalid)
  })

  it('現在HPの差の半分を切り捨て、同点は顔ぶれ順。乱数・敵・王冠の回数・元の保存を変えない', () => {
    const before = withHp(enter(player(10, 5000), ctx), 60, 30, 15)
    const after = act(before, share, ctx)
    expect(hpOf(after)).toEqual([38, 30, 37])
    expect(hpOf(before)).toEqual([60, 30, 15])
    expect(runOf(after)).toEqual({
      ...runOf(before),
      members: runOf(after).members,
      spellCooldowns: { wakeai: 1 },
    })
    expect(after.events).toEqual([{ type: 'spellCast', spell: 'wakeai' }])
    expect(tryAct(after, share, ctx)).toBe(after)
    expect(hpOf(act(withHp(ready, 12, 12, 2), share, ctx))).toEqual([7, 12, 7])
    expect(hpOf(act(withHp(ready, 2, 2, 12), share, ctx))).toEqual([7, 2, 7])
  })

  it('満タンを飛ばし、受け取れる空きで止める。渡せる組がなければ印も付けない', () => {
    const save = enter(player(10, 5000), ctx)
    const low = {
      ...save,
      progress: {
        ...save.progress,
        companions: save.progress.companions.map((m) => (m.id === c ? { ...m, exp: 0 } : m)),
      },
    }
    const max = companionInfo(low, c, ctx)?.maxHp ?? 0
    expect(hpOf(act(withHp(low, 60, 0, max - 5), share, ctx))).toEqual([55, 0, max])
    expect(hpOf(act(withHp(low, 60, 40, max), share, ctx))).toEqual([50, 50, max])
    for (const invalid of [
      ready,
      withHp(low, 60, 0, max),
      withHp(ready, 6, 6, 6),
      withHp(ready, 5, 6, 0),
      withHp(ready, 9, 0, 0),
    ]) {
      expect(wakeaiTransfer(invalid, ctx)).toBeNull()
      expect(tryAct(invalid, share, ctx)).toBe(invalid)
    }
  })

  it('こうたいとはどちらが先でも1回ずつ。同ステージの次の敵にも印を持ち越す', () => {
    const before = withHp(enter(player(10, 5000), ctx), 60, 15, 0)
    for (const save of [
      act(act(before, share, ctx), swap, ctx),
      act(act(before, swap, ctx), share, ctx),
    ]) {
      const won = fightUntilEnd(save, ctx, true)
      const next = act(act(won, { type: 'next' }, ctx), { type: 'advance' }, ctx)
      expect(runOf(next).spellCooldowns).toEqual({ koutai: 1, wakeai: 1 })
    }
  })

  it('はやよみ・なおしやで印は消えず、ボス再挑戦で両方消える', () => {
    for (const skill of ['quickRead', 'resetSpells'] as const) {
      const game = context(skill)
      const before = withHp(ready, 16, 2, 0)
      const used = act(act(before, share, game), swap, game)
      expect(skillStatus(used, a, game)).toEqual({ usable: false, reason: 'noEffect' })
      const waiting = act(used, { type: 'castSpell', spell: 'mitooshi' }, game)
      expect(runOf(act(waiting, charge, game)).spellCooldowns).toMatchObject({
        koutai: 1,
        wakeai: 1,
      })
    }
    const boss = act(toBossGate(player(10, 5000), ctx), { type: 'advance' }, ctx)
    const used = act(act(withHp(boss, 16, 2, 0), share, ctx), swap, ctx)
    const lost: Save = {
      ...used,
      run: { ...runOf(used), battle: { ...battleOf(used), phase: 'lost' } },
    }
    expect(runOf(act(lost, { type: 'retryBoss' }, ctx)).spellCooldowns).toEqual({})
  })
})

describe('ほんき', () => {
  const before = withHp(ready)
  const used = act(before, charge, ctx)
  const wait = (s: Save) => runOf(s).members.find((m) => m.id === a)?.cooldown
  function asked(genre: GenreId, save = used) {
    const battle = { ...battleOf(save), enemyHp: 999, genreOptions: [{ genre }] }
    return choose({ ...save, run: { ...runOf(save), battle } }, ctx, genre)
  }

  it('ためは1問だけ。重ね掛け不可。誤答・交代で消える', () => {
    expect(battleOf(used).prepared).toEqual({
      kind: 'double',
      by: a,
      power: 3,
      left: 1,
      keepOnMiss: false,
    })
    const question = choose(before, ctx)
    expect(tryAct(question, charge, ctx)).toBe(question)
    expect(skillStatus(used, c, ctx)).toEqual({ usable: false, reason: 'slot' })
    const starred = act(before, { type: 'useSkill', companionId: c }, ctx)
    expect(tryAct(starred, charge, ctx)).toBe(starred)
    const wrong = answerWrong(asked('sports'), ctx)
    expect(battleOf(wrong).prepared).toBeNull()
    expect(wait(wrong)).toBe(6)
    expect(battleOf(act(used, { ...swap, out: a }, ctx)).prepared).toBeNull()
  })

  it('得意は2、他の正解は1、気絶中は0進む。進化後と仲よし★2も倍率は同じ', () => {
    expect(wait(used)).toBe(6)
    const right = answerRight(asked('sports'), ctx)
    expect(wait(right)).toBe(4)
    expect(battleOf(right).prepared).toBeNull()
    expect(wait(answerRight(asked('rika'), ctx))).toBe(5)
    const fainted = {
      ...used,
      run: {
        ...runOf(used),
        members: runOf(used).members.map((m) => (m.id === a ? { ...m, hp: 0 } : m)),
      },
    }
    expect(wait(answerRight(asked('sports', fainted), ctx))).toBe(6)
    for (const visits of [1, 2]) {
      const evolved = act(
        withHp(enter(player(10, BALANCE.expTable[BALANCE.party.evolveLevel - 1], visits), ctx)),
        charge,
        ctx,
      )
      expect(wait(evolved)).toBe(visits === 1 ? 5 : 4)
      expect(battleOf(evolved).prepared?.power).toBe(3)
    }
  })

  it('ほんきの後にえらびぼしで★5の弱点を呼んでも、回答までためが残り、各自3倍で消費する', () => {
    // 森のモコモコの弱点は いきもの。敵を倒したために消えたのではないことも確認する。
    const start: Save = {
      ...before,
      run: {
        ...runOf(before),
        battle: {
          ...battleOf(before),
          monsterId: b,
          enemyHp: 999,
          genreOptions: [
            { genre: 'sports', stars: 5 },
            { genre: 'rika', stars: 3 },
          ],
        },
      },
    }
    const charged = act(start, charge, ctx)
    const called = act(
      charged,
      { type: 'castSpell', spell: 'erabiboshi', index: 0, genre: 'ikimono' },
      ctx,
    )
    expect(battleOf(called).genreOptions[0]).toEqual({ genre: 'ikimono', stars: 5 })
    expect(battleOf(called).prepared).toMatchObject({ by: a, power: 3, left: 1 })
    const question = choose(called, ctx, 'ikimono')
    expect(battleOf(question).current?.question).toMatchObject({ genre: 'ikimono', stars: 5 })
    expect(battleOf(question).prepared).toEqual(battleOf(charged).prepared)
    const answered = answerRight(question, ctx)
    expect(answered.events.find((e) => e.type === 'playerAttack')).toMatchObject({
      by: a,
      weakness: true,
      finishing: false,
      damage: 90,
      hits: [a, b, c].map((by) => ({ by, damage: 30 })),
    })
    expect(battleOf(answered).prepared).toBeNull()
  })

  it('★5の弱点・得意・耐性の計算後、各自の攻撃が3倍', () => {
    const attackers = [
      { id: a, level: 1, favorite: true },
      { id: b, level: 1, favorite: false },
    ]
    const hit = partyAttack(
      { stars: 5, weakness: true, resisted: true, prepared: battleOf(used).prepared, attackers },
      BALANCE,
    )
    expect(hit.hits.map((h) => h.damage)).toEqual([30, 27])
  })
})
