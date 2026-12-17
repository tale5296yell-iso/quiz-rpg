// M26 の技とスキル：タクミンの なおしや（D2）と、いその こうたい（D3 の案 A・計画レビュー E1・E2・G1・G2）。
// 共有の fixtures は変えず、テストの中でモンスターの技を差し替えた ctx を作る。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  battleOf,
  choose,
  enter,
  runOf,
  toBossGate,
  tryAct,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { type Balance, BALANCE as REAL_BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { companionInfo } from './party.ts'
import { repairSave } from './repair.ts'
import { resetTargets, skillStatus } from './skills.ts'
import { canCast, canSwapMember, koutaiCandidates } from './spells.ts'

// 敵の攻撃の ゆれは 0
const BALANCE: Balance = { ...REAL_BALANCE, enemyDamageSpread: 0 }

const KINOKON = 'kinokon-forest'
const MOKOMOKO = 'mokomoko-forest'
const DONGURI = 'donguri-forest'
const HANAPYON = 'hanapyon-forest'
const KUMAGON = 'kumagon-forest'
const PARTY = [KINOKON, MOKOMOKO, DONGURI]

function ctxWith(patches: Readonly<Record<string, Partial<Monster>>> = {}): GameContext {
  const content = fixtureContent('full')
  return createGameContext(
    { ...content, monsters: content.monsters.map((m) => ({ ...m, ...patches[m.id] })) },
    BALANCE,
  )
}

/** ぬしを clears 体 倒したプレイヤー。owned は仲間（並びは仲間になった順）、party は いつもの顔ぶれ */
function player(clears: number, owned: readonly string[], party: readonly string[], exp = 0): Save {
  const v = veteran(exp, party)
  return {
    ...v,
    progress: {
      ...v.progress,
      companions: owned.map((id) => ({ id, exp, visits: 1 })),
      clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g'].slice(0, clears),
    },
  }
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

describe('なおしや（resetSpells。M26 の D2）', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'resetSpells' } })
  const ready = (cooldowns: Partial<Record<'iyashi' | 'miyaburu', number>>) => {
    const save = battleWith(player(1, PARTY, PARTY), c)
    return { ...save, run: { ...runOf(save), spellCooldowns: cooldowns } }
  }

  it('いそ の スキルの残りを全部 0 にする。ため の枠を使わない。タクミンの クールタイムが始まる', () => {
    const save = ready({ iyashi: 5, miyaburu: 2 })
    expect(skillStatus(save, KINOKON, c)).toEqual({ usable: true })
    const used = act(save, { type: 'useSkill', companionId: KINOKON }, c)
    expect(used.events).toEqual([
      { type: 'companionSkill', companionId: KINOKON, skill: 'resetSpells' },
    ])
    expect(runOf(used).spellCooldowns).toEqual({})
    expect(battleOf(used).prepared).toBeNull()
    expect(runOf(used).members.find((m) => m.id === KINOKON)?.cooldown).toBe(
      BALANCE.party.skills.resetSpells.cooldown,
    )
    expect(canCast(used, 'iyashi', c) || canCast(used, 'miyaburu', c)).toBe(true)
  })

  it('出題中も押せる（はやよみ と同じ場面）', () => {
    const asked = choose(ready({ iyashi: 5 }), c)
    expect(battleOf(asked).phase).toBe('question')
    expect(skillStatus(asked, KINOKON, c)).toEqual({ usable: true })
  })

  it('いその残りが全部 0 なら押せない（空振りさせない）', () => {
    const save = ready({})
    expect(skillStatus(save, KINOKON, c)).toEqual({ usable: false, reason: 'noEffect' })
    expect(tryAct(save, { type: 'useSkill', companionId: KINOKON }, c)).toBe(save)
  })

  it('進化（Lv25）で クールタイムが evolvedCooldown になる', () => {
    const exp = BALANCE.expTable[BALANCE.party.evolveLevel - 1] ?? 0
    const info = companionInfo(player(1, PARTY, PARTY, exp), KINOKON, c)
    expect(info?.evolved).toBe(true)
    expect(info?.cooldown).toBe(BALANCE.party.skills.resetSpells.evolvedCooldown)
  })

  it('タクミン（なおしや の子）は ちえのおしえ・おうえん の対象にならない（戻す技どうし。計画レビュー G1）', () => {
    for (const skill of ['resetAllies', 'cheer'] as const) {
      const two = ctxWith({ [KINOKON]: { skill: 'resetSpells' }, [MOKOMOKO]: { skill } })
      const save = battleWith(player(1, PARTY, PARTY), two)
      const run = runOf(save)
      const waiting = {
        ...save,
        run: { ...run, members: run.members.map((m) => ({ ...m, cooldown: 3 })) },
      }
      expect(resetTargets(runOf(waiting), MOKOMOKO, two)).toEqual([DONGURI])
    }
  })
})

describe('こうたい（koutai。M26 の D3 の案 A）', () => {
  const c = ctxWith()
  const OWNED = [...PARTY, HANAPYON, KUMAGON]
  const ready = (clears = 7, owned: readonly string[] = OWNED) =>
    battleWith(player(clears, owned, PARTY), c)

  it('ぬしを7体 倒すと覚える。ジャンル選択のときだけ。来られる子がいなければ押せない', () => {
    expect(canCast(ready(), 'koutai', c)).toBe(true)
    expect(canCast(ready(6), 'koutai', c)).toBe(false)
    expect(canCast(choose(ready(), c), 'koutai', c)).toBe(false)
    expect(canCast(ready(7, PARTY), 'koutai', c)).toBe(false)
  })

  it('知恵比べ・修行では使えない', () => {
    expect(canCast(withBattle(ready(), { isTutorial: true }), 'koutai', c)).toBe(false)
    const save = ready()
    const training: Save = { ...save, run: { ...runOf(save), mode: 'training' } }
    expect(koutaiCandidates(training, c)).toEqual([])
    expect(canCast(training, 'koutai', c)).toBe(false)
  })

  it('出す子の場所に、来た子が満タン・ステージの頭の クールタイムで入る。progress.party は変わらない', () => {
    const save = ready()
    const used = act(save, { type: 'castSpell', spell: 'koutai', out: MOKOMOKO, in: HANAPYON }, c)
    const info = companionInfo(used, HANAPYON, c)
    expect(runOf(used).members.map((m) => m.id)).toEqual([KINOKON, HANAPYON, DONGURI])
    expect(runOf(used).members[1]).toEqual({
      id: HANAPYON,
      hp: info?.maxHp,
      cooldown: info?.cooldown,
    })
    expect(used.events).toEqual([
      { type: 'spellCast', spell: 'koutai', out: MOKOMOKO, in: HANAPYON },
    ])
    expect(runOf(used).spellCooldowns.koutai).toBe(BALANCE.spells.koutai.cooldown)
    expect(used.progress.party).toEqual(PARTY)
  })

  it('気絶した子も出せる', () => {
    const save = ready()
    const run = runOf(save)
    const fainted: Save = {
      ...save,
      run: { ...run, members: run.members.map((m) => (m.id === DONGURI ? { ...m, hp: 0 } : m)) },
    }
    const used = act(fainted, { type: 'castSpell', spell: 'koutai', out: DONGURI, in: KUMAGON }, c)
    expect(runOf(used).members.map((m) => m.id)).toEqual([KINOKON, MOKOMOKO, KUMAGON])
    expect(runOf(used).members[2]?.hp).toBeGreaterThan(0)
  })

  it('入力が合わなければ無効（計画レビュー E2：顔ぶれが重なる・いない子・見ている ぬし）', () => {
    const save = ready()
    const bad = [
      {},
      { out: MOKOMOKO },
      { in: HANAPYON },
      // 出す子が顔ぶれにいない
      { out: HANAPYON, in: KUMAGON },
      // 来る子が もう顔ぶれにいる
      { out: MOKOMOKO, in: DONGURI },
      // 来る子が仲間にいない
      { out: MOKOMOKO, in: 'piyokoro-forest' },
      { out: MOKOMOKO, in: 'no-such-monster' },
    ]
    for (const swap of bad) {
      expect(tryAct(save, { type: 'castSpell', spell: 'koutai', ...swap }, c)).toBe(save)
    }
    expect(canSwapMember(save, MOKOMOKO, DONGURI, c)).toBe(false)
  })

  it('ぬしのステージでは、その ぬしは来られない（watchingId）。来られる子がいなければ押せない', () => {
    const gate = toBossGate(player(7, OWNED, PARTY), c)
    const boss = act(gate, { type: 'advance' }, c)
    expect(battleOf(boss).isBoss).toBe(true)
    expect(koutaiCandidates(boss, c)).toEqual([HANAPYON])
    expect(
      tryAct(boss, { type: 'castSpell', spell: 'koutai', out: MOKOMOKO, in: KUMAGON }, c),
    ).toBe(boss)
    const onlyBoss = toBossGate(player(7, [...PARTY, KUMAGON], PARTY), c)
    expect(canCast(act(onlyBoss, { type: 'advance' }, c), 'koutai', c)).toBe(false)
  })

  it('出ていった子の ため・かばう は消える（ほかの子の物は残る）。保存を読み直しても同じ状態（計画レビュー E1）', () => {
    // 保存の修復（HP・敵の HP の上限）に掛からない、ふつうの値の戦闘から
    const plain = () => enter(player(7, OWNED, PARTY), c, 4)
    const save = withBattle(plain(), {
      prepared: { kind: 'double', by: MOKOMOKO, power: 2, left: 1, keepOnMiss: false },
      cover: { by: MOKOMOKO, left: 1 },
    })
    const used = act(save, { type: 'castSpell', spell: 'koutai', out: MOKOMOKO, in: HANAPYON }, c)
    expect(battleOf(used).prepared).toBeNull()
    expect(battleOf(used).cover).toBeNull()
    expect(used.events).toEqual([
      { type: 'spellCast', spell: 'koutai', out: MOKOMOKO, in: HANAPYON },
      { type: 'preparedLost', prepared: 'double' },
    ])
    const repaired = repairSave(used, c)
    expect(repaired.repairs).toEqual([])
    expect(repaired.save).toEqual(used)

    const other = withBattle(plain(), {
      prepared: { kind: 'double', by: KINOKON, power: 2, left: 1, keepOnMiss: false },
      cover: { by: DONGURI, left: 1 },
    })
    const kept = act(other, { type: 'castSpell', spell: 'koutai', out: MOKOMOKO, in: HANAPYON }, c)
    expect(battleOf(kept).prepared?.by).toBe(KINOKON)
    expect(battleOf(kept).cover?.by).toBe(DONGURI)
    expect(repairSave(kept, c).repairs).toEqual([])
  })

  it('ボスに負けた後の［もう一度 ボスへ］は、progress.party の顔ぶれに戻す（残った子の貯まりは残す。計画レビュー G2）', () => {
    const gate = toBossGate(player(7, OWNED, PARTY), c)
    const boss = act(gate, { type: 'advance' }, c)
    const run = runOf(boss)
    const waiting: Save = {
      ...boss,
      run: {
        ...run,
        members: run.members.map((m) => (m.id === KINOKON ? { ...m, cooldown: 2 } : m)),
      },
    }
    const swapped = act(
      waiting,
      { type: 'castSpell', spell: 'koutai', out: MOKOMOKO, in: HANAPYON },
      c,
    )
    const lost = withBattle(swapped, { phase: 'lost' })
    const retried = act(lost, { type: 'retryBoss' }, c)
    const members = runOf(retried).members
    expect(members.map((m) => m.id)).toEqual(PARTY)
    expect(members.find((m) => m.id === KINOKON)?.cooldown).toBe(2)
    expect(members.find((m) => m.id === MOKOMOKO)).toEqual({
      id: MOKOMOKO,
      hp: companionInfo(retried, MOKOMOKO, c)?.maxHp,
      cooldown: companionInfo(retried, MOKOMOKO, c)?.cooldown,
    })
  })

  it('負けた後の［ステージの 初めから］も、progress.party の顔ぶれに戻す', () => {
    const save = ready()
    const swapped = act(
      save,
      { type: 'castSpell', spell: 'koutai', out: MOKOMOKO, in: HANAPYON },
      c,
    )
    const lost = withBattle(swapped, { phase: 'lost' })
    const restarted = act(lost, { type: 'restartStage' }, c)
    expect(runOf(restarted).members.map((m) => m.id)).toEqual(PARTY)
  })
})

describe('こうたい は1ステージに1回だけ（いその決定 2026-12-17）', () => {
  const OWNED = [...PARTY, HANAPYON, KUMAGON]
  const swap = { type: 'castSpell', spell: 'koutai', out: MOKOMOKO, in: HANAPYON } as const
  const again = { type: 'castSpell', spell: 'koutai', out: KINOKON, in: KUMAGON } as const
  const used = (c: GameContext) => act(battleWith(player(7, OWNED, PARTY), c), swap, c)

  it('使うと同じステージでは押せない（step も2回目を断る）。印は balance の cooldown（1）', () => {
    const c = ctxWith()
    const once = used(c)
    expect(BALANCE.spells.koutai.perStage).toBe(true)
    expect(runOf(once).spellCooldowns.koutai).toBe(BALANCE.spells.koutai.cooldown)
    expect(canCast(once, 'koutai', c)).toBe(false)
    expect(tryAct(once, again, c)).toBe(once)
  })

  it('答えても減らない（何問 答えても戻らない）', () => {
    const c = ctxWith()
    let save = used(c)
    for (let i = 0; i < 3; i++) {
      save = act(answerRight(choose(save, c), c), { type: 'next' }, c)
      save = withBattle(save, { enemyHp: 999 })
    }
    expect(runOf(save).spellCooldowns.koutai).toBe(1)
    expect(canCast(save, 'koutai', c)).toBe(false)
  })

  it('はやよみ・なおしや でも戻らない。こうたい の印しか無ければ、はやよみ・なおしや は押せない', () => {
    for (const skill of ['quickRead', 'resetSpells'] as const) {
      const c = ctxWith({ [KINOKON]: { skill } })
      const once = used(c)
      expect(skillStatus(once, KINOKON, c)).toEqual({ usable: false, reason: 'noEffect' })
      const waiting: Save = {
        ...once,
        run: { ...runOf(once), spellCooldowns: { ...runOf(once).spellCooldowns, miyaburu: 3 } },
      }
      const after = act(waiting, { type: 'useSkill', companionId: KINOKON }, c)
      expect(runOf(after).spellCooldowns.koutai).toBe(1)
      expect(canCast(after, 'koutai', c)).toBe(false)
    }
  })

  it('ステージの頭（ステージの 初めから）と［もう一度 ボスへ］で、また使える', () => {
    const c = ctxWith()
    const restarted = act(withBattle(used(c), { phase: 'lost' }), { type: 'restartStage' }, c)
    expect(runOf(restarted).spellCooldowns).toEqual({})
    const gate = toBossGate(player(7, OWNED, PARTY), c)
    const boss = act(act(gate, { type: 'advance' }, c), swap, c)
    expect(canCast(boss, 'koutai', c)).toBe(false)
    const retried = act(withBattle(boss, { phase: 'lost' }), { type: 'retryBoss' }, c)
    expect(runOf(retried).spellCooldowns.koutai).toBeUndefined()
    const back = act(retried, { type: 'advance' }, c)
    expect(canCast(back, 'koutai', c)).toBe(true)
  })

  it('保存を読み直しても「使った」のまま（repairSave の上限の直しと食い違わない）', () => {
    const c = ctxWith()
    const once = act(enter(player(7, OWNED, PARTY), c, 4), swap, c)
    const repaired = repairSave(once, c)
    expect(repaired.repairs).toEqual([])
    expect(runOf(repaired.save).spellCooldowns.koutai).toBe(1)
    expect(canCast(repaired.save, 'koutai', c)).toBe(false)
  })
})
