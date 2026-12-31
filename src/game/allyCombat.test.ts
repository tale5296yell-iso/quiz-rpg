// 個別の技を選んでから解答・敵の反撃まで step で確認。仲間は本番のデータ、敵の攻撃のゆれだけを固定。
import { describe, expect, it } from 'vitest'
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
import { loadContent } from '../data/load.ts'
import type { BattleState, Save } from '../data/saveSchema.ts'
import { decodeSave } from '../db/decode.ts'
import { at } from './array.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import { attackPercent } from './damage.ts'
import { nextFloat } from './random.ts'
import type { GenreId, Stars } from './types.ts'

const content = await loadContent()
const foe = {
  ...at(content.monsters, 0),
  id: 'test-foe',
  attack: 7,
  hp: 1000,
  weakness: 'chiri',
  favorite: 'sports',
  sweep: true,
  charge: undefined,
} as const
const ctx = createGameContext(
  { ...content, monsters: [...content.monsters, foe] },
  // テスト用の敵だけ、残り500が半分になるよう最大HPを固定する。
  {
    ...BALANCE,
    enemyDamageSpread: 0,
    enemyScale: { ...BALANCE.enemyScale, relaxed: { hp: 1, attack: 1 } },
  },
)
const evolved = at(BALANCE.expTable, 24)
const parry = 'mokomoko-forest'
const star = 'hamugia-factory'
const fort = 'sorikuzuri-snow'
const cover = 'hasamin-cave'
const twice = 'houkin-library'
const shield = { type: 'castSpell', spell: 'mamorinotate' } as const

function setup(ids: string[], exp = 0, turns = 0): Save {
  const base = veteran(exp, ids)
  const save = enter({ ...base, progress: { ...base.progress, clearedAreaIds: ['forest'] } }, ctx)
  const battle = { ...battleOf(save), monsterId: foe.id, enemyHp: foe.hp, enemyTurns: turns }
  return {
    ...save,
    run: {
      ...runOf(save),
      battle,
      members: runOf(save).members.map((m) => ({ ...m, cooldown: 0 })),
    },
  }
}

function question(
  save: Save,
  stars: Stars = 1,
  genre: GenreId = 'sansu',
  patch: Partial<BattleState> = {},
): Save {
  return {
    ...save,
    run: {
      ...runOf(save),
      battle: {
        ...battleOf(save),
        shuffleIndex: undefined,
        genreOptions: [{ genre, stars }],
        ...patch,
      },
    },
  }
}
function use(save: Save, companionId: string) {
  return act(save, { type: 'useSkill', companionId }, ctx)
}
function miss(save: Save) {
  return answerWrong(choose(save, ctx), ctx)
}
function next(save: Save) {
  return act(save, { type: 'next' }, ctx)
}
function reload(save: Save) {
  const restored = decodeSave(JSON.parse(JSON.stringify(save)), ctx)
  if (!restored.ok) throw new Error(restored.reason)
  expect(restored.repairs).toEqual([])
  return restored.save
}
function hits(save: Save) {
  const result = answerRight(choose(save, ctx), ctx)
  const event = result.events.find((e) => e.type === 'playerAttack')
  if (!event) throw new Error('攻撃がない')
  return event.hits.map((h) => h.damage)
}

describe('びっくり箱', () => {
  const box = 'nikoperi-toyland'
  const read = 'ahiruppu-toyland'
  const open = { type: 'useSkill', companionId: box } as const

  function ready(exp: number, rngState: number): Save {
    const save = setup([box, read, twice], exp)
    return {
      ...save,
      progress: { ...save.progress, clearedAreaIds: content.areas.slice(0, 12).map((a) => a.id) },
      run: {
        ...runOf(save),
        rngState,
        spellCooldowns: {
          mamorinotate: 3,
          iyashi: 6,
          miyaburu: 1,
          koutai: 1,
          wakeai: 1,
          shionoaizu: 1,
        },
        spellCuts: { mamorinotate: 3 },
      },
    }
  }

  it.each([
    [0, 0, 'double', 2, 1],
    [0, 1, 'starUp', 1, 1],
    [evolved, 0, 'double', 2, 2],
    [evolved, 1, 'starUp', 1, 2],
  ] as const)(
    '経験値%s・乱数%sで%s。再開しても抽選と早読みは発動時の1回だけ',
    (exp, seed, kind, power, left) => {
      const before = ready(exp, seed)
      const after = reload(act(before, open, ctx))
      const effect = { kind, power, by: box, left, keepOnMiss: false }
      expect(battleOf(after).prepared).toEqual(effect)
      expect(runOf(after).rngState).toBe(nextFloat(seed)[1])
      expect(runOf(after).spellCooldowns).toEqual({
        mamorinotate: 2,
        iyashi: 4,
        koutai: 1,
        wakeai: 1,
        shionoaizu: 1,
      })
      expect(runOf(after).spellCuts).toEqual({ mamorinotate: 4, iyashi: 2 })
      expect(tryAct(after, { type: 'useSkill', companionId: read }, ctx)).toBe(after)
      expect(tryAct(after, { type: 'useSkill', companionId: twice }, ctx)).toBe(after)
      const first = reload(answerRight(choose(question(after, 2), ctx), ctx))
      expect(first.events.find((e) => e.type === 'playerAttack')).toMatchObject({ kind, by: box })
      expect(runOf(first).spellCooldowns.iyashi).toBe(3)
      expect(runOf(first).members[0]?.cooldown).toBe(kind === 'double' ? 6 : 5)
      if (left === 2) {
        const second = next(first)
        expect(battleOf(second).prepared).toEqual({ ...effect, left: 1 })
        expect(hits(question(second, 2))).toEqual(
          first.events.find((e) => e.type === 'playerAttack')?.hits.map((h) => h.damage),
        )
        expect(battleOf(answerRight(choose(second, ctx), ctx)).prepared).toBeNull()
      } else expect(battleOf(first).prepared).toBeNull()
      expect(battleOf(miss(after)).prepared).toBeNull()
    },
  )

  it('先にためたとき・短縮済み・出題中は消費しない。待ちがなくても箱を開けられる', () => {
    const before = ready(evolved, 1)
    for (const invalid of [use(before, twice), use(before, read), choose(before, ctx)])
      expect(tryAct(invalid, open, ctx)).toBe(invalid)
    const free = use(setup([box, 'kishabu-toyland']), box)
    expect(battleOf(free).prepared?.by).toBe(box)
    expect(tryAct(free, { type: 'useSkill', companionId: 'kishabu-toyland' }, ctx)).toBe(free)
  })
})

describe('海の底の神殿の技', () => {
  const wall = 'tamategame-seatemple'
  const tide = { type: 'castSpell', spell: 'shionoaizu' } as const
  const cheer = 'runkusu-library'
  const read = 'otoshigon-seatemple'
  function cleared(save: Save, count = 11): Save {
    return {
      ...save,
      progress: {
        ...save.progress,
        clearedAreaIds: content.areas.slice(0, count).map((a) => a.id),
      },
    }
  }
  function wait(save: Save, ...cooldowns: number[]): Save {
    const run = runOf(save)
    return {
      ...save,
      run: { ...run, members: run.members.map((m, i) => ({ ...m, cooldown: cooldowns[i] ?? 0 })) },
    }
  }

  it.each([
    [0, 2],
    [evolved, 3],
  ])('波の壁は全体攻撃で全員に1ずつ、残りは1回だけ減る（経験値%s）', (exp, times) => {
    const save = use(cleared(setup([wall, cover, star], exp, 2)), wall)
    expect(battleOf(save).cover).toEqual({ by: wall, left: times })
    expect(tryAct(save, { type: 'useSkill', companionId: cover }, ctx)).toBe(save)
    const preview = act(reload(save), { type: 'castSpell', spell: 'mitooshi' }, ctx)
    expect(preview.events[0]).toMatchObject({ sweep: true, covered: false, low: 1, high: 1 })
    const sweep = miss(preview)
    expect(sweep.events.find((e) => e.type === 'enemyAttack')).toMatchObject({
      covered: false,
      sweep: true,
      hits: [wall, cover, star].map((targetId) => ({ targetId, damage: 1 })),
    })
    expect(battleOf(sweep).cover?.left).toBe(times - 1)
    let current = sweep
    for (let i = 1; i < times; i++) {
      current = miss(next(reload(current)))
      expect(current.events.find((e) => e.type === 'enemyAttack')).toMatchObject({
        covered: false,
        damage: 1,
      })
    }
    expect(battleOf(current).cover).toBeNull()
    const over = miss(next(current))
    expect(over.events.find((e) => e.type === 'enemyAttack')?.damage).toBeGreaterThan(1)
  })

  it('波の壁は盾と力をためる番で減らず、ためた攻撃も1に抑える', () => {
    const base = setup([wall, cover], evolved)
    const blocked = miss(act(use(base, wall), shield, ctx))
    expect(battleOf(blocked).cover?.left).toBe(3)
    const before = question(next(blocked), 1, 'sansu', {
      monsterId: 'tamategame-seatemple',
      enemyTurns: BALANCE.bossCharge.every - 2,
    })
    const charging = miss(before)
    expect(battleOf(charging)).toMatchObject({ charging: true, cover: { by: wall, left: 3 } })
    const hit = miss(next(charging))
    expect(hit.events.find((e) => e.type === 'enemyAttack')).toMatchObject({
      charged: true,
      damage: 1,
    })
    expect(battleOf(hit).cover?.left).toBe(2)
  })

  it('潮の合図は神殿クリア後、ジャンル選択中に一度だけ。短縮技と気絶した子を除く', () => {
    const base = wait(setup([wall, twice, read], evolved), 2, 1, 2)
    const before = cleared(base)
    for (const invalid of [
      cleared(base, 10),
      choose(before, ctx),
      wait(before, 0, 0, 2),
      { ...before, run: { ...runOf(before), mode: 'training' as const } },
    ]) {
      expect(tryAct(invalid, tide, ctx)).toBe(invalid)
    }
    const used = reload(act(before, tide, ctx))
    expect(used.events).toEqual([{ type: 'spellCast', spell: 'shionoaizu' }])
    expect(runOf(used).members.map((m) => m.cooldown)).toEqual([1, 0, 2])
    const later = next(miss(used))
    expect(tryAct(later, tide, ctx)).toBe(later)
    const run = runOf(before)
    const weak = {
      ...before,
      run: { ...run, members: run.members.map((m) => (m.id === wall ? { ...m, hp: 0 } : m)) },
    }
    expect(runOf(act(weak, tide, ctx)).members.map((m) => m.cooldown)).toEqual([2, 0, 2])
  })

  it('潮の合図と応援は1問にどちらか1回。再読込後も守り、次の問題で解除する', () => {
    const before = cleared(wait(setup([wall, cheer], evolved), 6))
    const first = reload(act(before, tide, ctx))
    const aid = { type: 'useSkill', companionId: cheer } as const
    expect(tryAct(first, aid, ctx)).toBe(first)
    const second = reload(act(before, aid, ctx))
    expect(tryAct(second, tide, ctx)).toBe(second)
    const later = next(miss(first))
    expect(tryAct(later, aid, ctx)).not.toBe(later)
    expect(tryAct(later, tide, ctx)).toBe(later)
  })
})

describe('防御を発動して受ける攻撃', () => {
  it('かばうの途中で気絶したら、再開後も次の仲間が防御できる', () => {
    const save = setup([cover, parry], evolved)
    const run = runOf(save)
    const weak = {
      ...save,
      run: { ...run, members: run.members.map((m) => (m.id === cover ? { ...m, hp: 1 } : m)) },
    }
    const guarding = use(weak, cover)
    expect(battleOf(guarding).cover?.left).toBe(2)
    const down = miss(guarding)
    expect(at(runOf(down).members, 0).hp).toBe(0)
    expect(battleOf(down).cover).toBeNull()
    const nextGuard = use(next(reload(down)), parry)
    expect(battleOf(nextGuard).cover?.by).toBe(parry)
  })
  it('気絶した子のかばうが残った保存を読み直す。旧仕様の挑戦は変えない', () => {
    const save = setup([cover, parry], evolved)
    const run = runOf(save)
    const stale = {
      ...run,
      members: run.members.map((m) => (m.id === cover ? { ...m, hp: 0 } : m)),
      battle: { ...battleOf(save), cover: { by: cover, left: 1 } },
    }
    const restored = decodeSave({ ...save, run: stale }, ctx)
    if (!restored.ok) throw new Error(restored.reason)
    expect(restored.repairs).toEqual(['coverDropped'])
    expect(battleOf(use(restored.save, parry)).cover?.by).toBe(parry)
    const old = reload({ ...save, run: { ...stale, legacySkills: true } })
    expect(battleOf(old).cover).toEqual(stale.battle.cover)
  })
  it('盾が先に効く。再開と全体攻撃を挟んでも受け流しは次の単体まで残る', () => {
    const save = setup([parry, star], 0, 1)
    const blocked = act(use(save, parry), shield, ctx)
    const otherOrder = act(save, shield, ctx)
    expect(tryAct(otherOrder, { type: 'useSkill', companionId: parry }, ctx)).toBe(otherOrder)
    const hp = (s: Save) => runOf(s).members.map((m) => m.hp)
    const initial = hp(save)
    const protectedTurn = miss(reload(blocked))
    expect(hp(protectedTurn)).toEqual(initial)
    expect(battleOf(protectedTurn)).toMatchObject({ shield: false, cover: { by: parry, left: 1 } })
    const sweep = miss(next(reload(protectedTurn)))
    expect(hp(sweep)).toEqual(initial.map((h) => h - 11))
    expect(battleOf(sweep).cover).toEqual({ by: parry, left: 1 })
    const single = miss(next(reload(sweep)))
    expect(hp(single)).toEqual([at(initial, 0) - 11 - 5, at(initial, 1) - 11])
    expect(battleOf(single).cover).toBeNull()
  })
  it('受け流しが盾で残っても、全体攻撃で倒れる仲間のために踏ん張れる', () => {
    const endure = 'fuezuru-festival'
    const base = setup([parry, endure], evolved, 1)
    const turn = next(reload(miss(act(use(base, parry), shield, ctx))))
    const run = runOf(turn)
    const weak = {
      ...turn,
      run: { ...run, members: run.members.map((m) => (m.id === endure ? { ...m, hp: 1 } : m)) },
    }
    const protectedTurn = miss(use(weak, endure))
    expect(at(runOf(protectedTurn).members, 1).hp).toBe(1)
    expect(battleOf(protectedTurn).cover?.by).toBe(parry)
  })
  it('大きな傘の軽減後も致死量なら順序にかかわらず踏ん張れる', () => {
    const umbrella = 'zousho-library',
      endure = 'fuezuru-festival'
    const turn = setup([umbrella, endure], evolved, 2)
    const run = runOf(turn)
    const weak = { ...turn, run: { ...run, members: run.members.map((m) => ({ ...m, hp: 5 })) } }
    for (const [first, second] of [
      [umbrella, endure],
      [endure, umbrella],
    ] as const) {
      const protectedTurn = miss(use(use(weak, first), second))
      expect(runOf(protectedTurn).members.map((m) => m.hp)).toEqual([1, 1])
    }
    const safe = use(
      { ...turn, run: { ...run, members: run.members.map((m) => ({ ...m, hp: 7 })) } },
      umbrella,
    )
    expect(tryAct(safe, { type: 'useSkill', companionId: endure }, ctx)).toBe(safe)
  })
  it('雪の砦は単体の致死攻撃だけを防ぎ、最大HPの25％で残る', () => {
    const save = setup([fort])
    const run = runOf(save)
    const max = at(run.members, 0).hp
    const low = { ...save, run: { ...run, members: [{ ...at(run.members, 0), hp: 1 }] } }
    const sweep = question(low, 1, 'sansu', { enemyTurns: 2 })
    expect(tryAct(sweep, { type: 'useSkill', companionId: fort }, ctx)).toBe(sweep)
    const protectedTurn = miss(reload(use(low, fort)))
    expect(at(runOf(protectedTurn).members, 0).hp).toBe(Math.ceil(max / 4))
    expect(at(runOf(miss(next(protectedTurn))).members, 0).hp).toBe(
      Math.max(0, Math.ceil(max / 4) - 7),
    )
  })
  it('全体攻撃でかばうと星の守りが重なると、強い方の軽減を1発ずつ切り上げる', () => {
    const save = setup([cover, star], evolved, 2)
    const result = miss(reload(use(use(save, cover), star)))
    expect(result.events.find((e) => e.type === 'enemyAttack')).toMatchObject({
      covered: true,
      sweep: true,
      hits: [{ targetId: cover, damage: 12 }],
    })
    expect(battleOf(result)).toMatchObject({ prepared: null, cover: { by: cover, left: 1 } })
  })
})

describe('攻撃強化を発動して正解する', () => {
  it('2倍中は倍率と仲間短縮の準備を休止し、早読みだけは得意で2進む。終了した次の問題から全員進む', () => {
    const save = setup([twice, 'runkusu-library', 'paihari-fruit'], evolved)
    const run = runOf(save)
    const waiting = {
      ...save,
      run: {
        ...run,
        members: run.members.map((m) => ({ ...m, cooldown: m.id === twice ? 0 : 3 })),
      },
    }
    const right = (s: Save) => answerRight(choose(question(s), ctx), ctx)
    const left = (s: Save) => runOf(s).members.map((m) => m.cooldown)
    const first = right(use(waiting, twice))
    expect(left(first)).toEqual([2, 3, 1])
    const second = right(next(first))
    expect(left(second)).toEqual([2, 3, 0])
    expect(battleOf(second).prepared).toBeNull()
    expect(left(right(next(second)))).toEqual([0, 2, 0])
  })
  it('連携は得意3匹と進化で全員＋4、引き比べは3種類でも進化前＋2・進化後＋3', () => {
    const power = (n: number) => Math.round((n * attackPercent(25, BALANCE)) / 100)
    const chain = 'magutora-volcano'
    const same = question(
      setup([chain, 'tsunoshika-snow', 'hoshikujaku-observatory'], evolved),
      1,
      'geijutsu',
    )
    expect(hits(use(same, chain))).toEqual([power(6), power(6), power(6)])
    const wide = 'jishoreon-library'
    const mixed = [wide, parry, cover]
    expect(hits(use(question(setup(mixed)), wide))).toEqual([3, 4, 3])
    expect(hits(use(question(setup(mixed, evolved)), wide))).toEqual([power(4), power(5), power(4)])
  })
  it.each([
    ['fugutto-cave', 5, 3],
    ['goringo-fruit', 3, 5],
  ] as const)('%s は敵の残りHP半分を境に上乗せが変わる', (id, above, half) => {
    // 保存された累積ダメージと残HPから、調整前・後のどちらの戦闘かを区別する。
    const hit = (maxHp: number, enemyHp: number) =>
      hits(use(question(setup([id]), 1, 'sansu', { enemyHp, damageDealt: maxHp - enemyHp }), id))
    expect(hit(1000, 501)).toEqual([above])
    expect(hit(1000, 500)).toEqual([half])
    expect(hit(780, 391)).toEqual([above])
    expect(hit(780, 390)).toEqual([half])
  })
  it('遠吠えは誤答で消えず、気絶した仲間がいれば力＋6', () => {
    const id = 'hinokiba-volcano'
    const save = setup([id, parry])
    const run = runOf(save)
    const down = {
      ...save,
      run: { ...run, members: run.members.map((m) => (m.id === parry ? { ...m, hp: 0 } : m)) },
    }
    const again = next(miss(use(down, id)))
    expect(hits(question(again))).toEqual([7])
  })
  it('星拾いと星火は実際に選んだ★で判定。★先出しなしならどちらも全員の力＋2', () => {
    const pick = 'korogashi-ruins'
    const fire = 'yoyon-festival'
    expect(hits(use(question(setup([pick]), 2), pick))).toEqual([3])
    expect(hits(use(question(setup([fire]), 4), fire))).toEqual([8])
    const hidden = { ...ctx, balance: { ...ctx.balance, starPreview: false } }
    for (const id of [pick, fire]) {
      const save = question(setup([id]), 1, 'sansu', { genreOptions: [{ genre: 'sansu' }] })
      const charged = act(save, { type: 'useSkill', companionId: id }, hidden)
      expect(battleOf(charged).prepared).toMatchObject({ kind: 'plus', power: 2 })
      const asked = choose(charged, hidden)
      const stars = battleOf(asked).current?.question.stars
      if (!stars) throw new Error('問題がない')
      expect(answerRight(asked, hidden).events.find((e) => e.type === 'playerAttack')?.damage).toBe(
        stars + 2 + (id === fire ? 1 : 0),
      )
    }
  })
})
