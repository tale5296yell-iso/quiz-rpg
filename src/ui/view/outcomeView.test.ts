// 勝利・敗北の画面の見え方（M3 の 2.4・C11、M19 の D12）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  battleOf,
  enter,
  FIRST_COMPANION,
  fightUntilEnd,
  fresh,
  runOf,
  toBossGate,
  toStageClear,
  turn,
  veteran,
} from '../../../tests/fixtures/play.ts'
import { toPlainText } from '../../data/furigana.ts'
import { loadContent } from '../../data/load.ts'
import type { Save } from '../../data/saveSchema.ts'
import { decodeSave } from '../../db/decode.ts'
import { at } from '../../game/array.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { levelProgress } from '../../game/progression.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'
import { battleView } from './battleView.ts'
import { clearPages, clearSpellCards, progressBefore } from './bossClearView.ts'
import {
  celebrationParty,
  nextPrompt,
  outcomeView,
  partyColumns,
  stageLevelUps,
} from './outcomeView.ts'
import { statusView } from './statusView.ts'
import { whistleResultView } from './whistleView.ts'

const ctx = fixtureContext('full')

/** Lv2 の直前の経験値 */
const justBeforeLv2 = (ctx.balance.expTable[1] ?? 0) - 1

function bossBattle(exp: number): Save {
  const vet = veteran(exp)
  const base: Save = { ...vet, progress: { ...vet.progress, reachedStage: { forest: 2 } } }
  // 最後のステージの、ザコを倒しきった後（M13。ボスは最後のステージの奥）
  const area = ctx.index.areaById.get('forest')
  const last = area?.stages.at(-1)
  if (area === undefined || last === undefined) throw new Error('森がありません')
  const entered = enter(base, ctx, 5, 'forest', area.stages.length - 1)
  const run = runOf(entered)
  const atBoss: Save = { ...entered, run: { ...run, defeatedCount: last.zakoCount, battle: null } }
  return act(atBoss, { type: 'advance' }, ctx)
}

describe('クリア画面の仲間の大きさ', () => {
  async function party(...images: string[]) {
    const content = await loadContent()
    const members = images.map((image) => {
      const monster = content.monsters.find((m) => m.art.image === image)
      if (!monster) throw new Error(image)
      return { id: monster.id, monster }
    })
    return celebrationParty(members, content)
  }

  it('空の神殿の3匹は並び順を保ち、戦闘用の倍率と絵の縦横比を使う', async () => {
    const members = await party('kinokon', 'mokomoko', 'guriffu')
    expect(members.map((m) => m.scale)).toEqual([0.87, 0.92, 1.42])
    expect(members.map((m) => m.aspect)).toEqual([0.825, 0.9014, 1])
  })

  it('別のエリアのぬしも大きくし、戦闘専用の倍率がない仲間は既定の倍率を使う', async () => {
    const members = await party('kumagon', 'kurekirin', 'amatsubasa')
    expect(members.map((m) => m.scale)).toEqual([1.75, 1.6, 1.75])
  })
})

describe('outcomeView', () => {
  it('呼び直しはニコペリに初めて勝つと進化。再戦後も表示と実際の待ちは2問', async () => {
    const game = createGameContext(await loadContent(), BALANCE)
    const area = game.index.areaById.get('toyland')
    const last = area?.stages.at(-1)
    if (!area || !last) throw new Error('おもちゃの国がありません')
    const veteranSave = veteran(5000)
    let save: Save = {
      ...veteranSave,
      progress: {
        ...veteranSave.progress,
        clearedAreaIds: game.content.areas.slice(0, 11).map((a) => a.id),
        reachedStage: { toyland: area.stages.length - 1 },
      },
    }
    for (const first of [true, false]) {
      const waiting = first ? 3 : 2
      const stage = enter(save, game, 1, area.id, area.stages.length - 1)
      const boss = act(
        { ...stage, run: { ...runOf(stage), defeatedCount: last.zakoCount, battle: null } },
        { type: 'advance' },
        game,
      )
      const reroll = { type: 'castSpell', spell: 'yobinaoshi' } as const
      const used = act(boss, reroll, game)
      expect(runOf(used).spellCooldowns.yobinaoshi).toBe(waiting)
      expect(battleView(used, game)?.spells.find((s) => s.spell === reroll.spell)?.waitMax).toBe(
        waiting,
      )
      const won = fightUntilEnd(
        {
          ...used,
          run: { ...runOf(used), battle: { ...battleOf(used), enemyHp: 1 } },
        },
        game,
        true,
      )
      const view = outcomeView(won, game)
      if (!view) throw new Error('クリア画面がありません')
      expect(view.spellsLearned).toEqual([])
      expect(clearPages(view)).toEqual(first ? ['gains', 'spell'] : ['again'])
      if (first) {
        expect(clearSpellCards(view)).toEqual({
          title: say(OUTCOME.spellEvolved),
          cards: [view.spellUpgrade],
        })
        expect(view.spellUpgrade?.spell).toBe(reroll.spell)
        expect(toPlainText(view.spellUpgrade?.note ?? '')).toContain('3問から 2問')
      } else expect(view.spellUpgrade).toBeUndefined()
      save = act(won, { type: 'next' }, game)
      expect(statusView(save, game).spells.find((s) => s.id === reroll.spell)?.cooldown).toBe(2)
    }
  })
  it('巣立ちでぬしに負けても、単独・複数の表示は進化前の倍率で実際に配った値と一致する', async () => {
    const game = createGameContext(await loadContent(), BALANCE)
    const area = game.index.areaById.get('forest')
    const last = area?.stages.at(-1)
    if (!area || !last) throw new Error('森がありません')
    const bird = 'hanadori-fruit'
    for (const [difficulty, ids, expected] of [
      ['relaxed', [bird], [22]],
      ['relaxed', [bird, 'kinokon-forest'], [22, 15]],
      ['normal', [bird, 'kinokon-forest'], [9, 6]],
    ] as const) {
      const start = (BALANCE.expTable[24] ?? 0) - 1
      const vet = veteran(start, ids)
      const entered = enter(
        {
          ...vet,
          profile: { ...vet.profile, difficulty },
          progress: { ...vet.progress, reachedStage: { forest: area.stages.length } },
        },
        game,
        5,
        'forest',
        area.stages.length - 1,
      )
      const boss = act(
        { ...entered, run: { ...runOf(entered), defeatedCount: last.zakoCount, battle: null } },
        { type: 'advance' },
        game,
      )
      const run = runOf(boss)
      const battle = run.battle
      if (!battle) throw new Error('戦闘中ではありません')
      // のんびりでは、最大HPの半分を削って負ける条件を固定する。
      const damage = difficulty === 'relaxed' ? 11 : 20
      const lost = fightUntilEnd(
        {
          ...boss,
          run: {
            ...run,
            members: run.members.map((m) => ({ ...m, hp: 1 })),
            battle: { ...battle, enemyHp: battle.enemyHp - damage, damageDealt: damage },
          },
        },
        game,
        false,
      )
      const v = outcomeView(lost, game)
      expect(v?.result).toBe('lost')
      const gains = lost.progress.companions.map((c) => c.exp - start)
      expect(gains).toEqual(expected)
      expect(v?.expText).toBe(say(OUTCOME.exp, { exp: gains.join(' / +') }))
      if (ids.length === 1) expect(v?.exp).toBe(22)
    }
  })

  it('ボスに負けても仲間に経験値が付き、仲間ごとのレベルアップが出る（負けても育った）', () => {
    let save = bossBattle(justBeforeLv2)
    const run = runOf(save)
    const battle = run.battle
    if (battle === null) throw new Error('戦闘中ではありません')
    save = {
      ...save,
      run: { ...run, battle: { ...battle, enemyHp: battle.enemyHp - 8, damageDealt: 8 } },
    }
    const lost = fightUntilEnd(save, ctx, false)
    const v = outcomeView(lost, ctx)
    expect(v?.result).toBe('lost')
    expect(v?.exp).toBeGreaterThan(0)
    expect(v?.levelUps.map((l) => [l.id, l.monster?.id, l.to])).toEqual([
      [FIRST_COMPANION, FIRST_COMPANION, 2],
    ])
    expect(v?.levelUps[0]?.attack).toEqual({ was: '1.00', rate: '1.08' })
    expect(v?.levelUps[0]?.maxHpGain).toBeGreaterThanOrEqual(0)
    // いその スキルは ぬしに勝ったときだけ覚える（N7）
    expect(v?.spellsLearned).toEqual([])
    expect(v?.enemyHpLeft).toBeGreaterThan(0)
    // 仲間はみな気絶している（全滅で負け）
    expect(v?.members.map((m) => m.hp)).toEqual([0])
    // 敗北の画面の主役「ここまで 削った」（M15 の D8）
    expect(v?.dealtRatio).toBeCloseTo(8 / battle.enemyHp)
    // 次のレベルまでのバー（今のレベルの中の進み。0〜1）
    const progress = v?.members[0]?.progress ?? -1
    expect(progress).toBeGreaterThanOrEqual(0)
    expect(progress).toBeLessThan(1)
  })

  it('ザコに勝つと経験値と進み具合が出る。弱点は判明していなければ null', () => {
    const won = fightUntilEnd(enter(veteran(), ctx, 5), ctx, true)
    const v = outcomeView(won, ctx)
    expect(v?.result).toBe('won')
    expect(v?.progress).toEqual({ defeated: 1, stages: 2 })
    expect(v?.joined).toBeNull()
    // 勝ったときは削った割合を出さない
    expect(v?.dealtRatio).toBeNull()
    const monster = v?.monster
    const known = monster !== undefined && won.bestiary[monster.id]?.status === 'weaknessKnown'
    expect(v?.weakness).toBe(known ? monster?.weakness : null)
  })

  it('知恵比べに勝つと、仲間に なった子が出る（M19 の D9）', () => {
    const before = fightUntilEnd(enter(fresh(), ctx, 5), ctx, true)
    expect(outcomeView(before, ctx)?.joined?.id).toBe(FIRST_COMPANION)
  })

  it('のんびりのぬしに連敗したら、控えと笛の状況に合わせて次の手を伝える', () => {
    const once = fightUntilEnd(bossBattle(0), ctx, false)
    expect(outcomeView(once, ctx)?.partyHint).toBeNull()
    const twice = fightUntilEnd(
      act(act(once, { type: 'retryBoss' }, ctx), { type: 'advance' }, ctx),
      ctx,
      false,
    )
    expect(outcomeView(twice, ctx)?.partyHint).toBe('levelHint')
    const ready: Save = {
      ...twice,
      bestiary: { [FIRST_COMPANION]: { status: 'met', defeated: 1, favoriteKnown: false } },
      progress: {
        ...twice.progress,
        whistle: { given: true, pity: {} },
        shards: ctx.balance.whistle.cost,
      },
    }
    expect(outcomeView(ready, ctx)?.partyHint).toBe('whistleHint')
    const extra: Save = {
      ...ready,
      progress: {
        ...ready.progress,
        companions: [...ready.progress.companions, { id: 'mokomoko-forest', exp: 0, visits: 1 }],
      },
    }
    expect(outcomeView(extra, ctx)?.partyHint).toBe('partyHint')
    expect(
      outcomeView({ ...extra, profile: { ...extra.profile, difficulty: 'normal' } }, ctx)
        ?.partyHint,
    ).toBeNull()
  })

  it('2敗した後だけ次のボス戦の補正を案内し、のんびりに切り替えると消える', () => {
    const lost = fightUntilEnd(bossBattle(0), ctx, false)
    const first: Save = { ...lost, profile: { ...lost.profile, difficulty: 'normal' } }
    expect(outcomeView(first, ctx)?.retryRate).toBeNull()
    const second = fightUntilEnd(
      act(act(first, { type: 'retryBoss' }, ctx), { type: 'advance' }, ctx),
      ctx,
      false,
    )
    expect(outcomeView(second, ctx)?.retryRate).toBe('1.35')
    expect(
      outcomeView({ ...second, profile: { ...second.profile, difficulty: 'relaxed' } }, ctx)
        ?.retryRate,
    ).toBeNull()
    const boosted = act(act(second, { type: 'retryBoss' }, ctx), { type: 'advance' }, ctx)
    expect(battleView(boosted, ctx)?.retryRate).toBe('1.35')
    expect(
      battleView({ ...boosted, profile: { ...boosted.profile, difficulty: 'relaxed' } }, ctx)
        ?.retryRate,
    ).toBe('1.35')
  })

  it('戦闘中は null', () => {
    expect(outcomeView(bossBattle(0), ctx)).toBeNull()
  })
})

describe('stageLevelUps（ステージで上がったレベル。いその指摘）', () => {
  it('初回の森で途中加入したキノコンの成長を面のまとめに残す', async () => {
    const game = createGameContext(await loadContent(), BALANCE)
    const clear = toStageClear(enter(fresh(), game), game)
    expect(runOf(clear).startExp).toEqual([{ id: FIRST_COMPANION, exp: 0 }])
    expect(clear.events.some((e) => e.type === 'levelUp')).toBe(false)
    expect(outcomeView(clear, game)?.levelUps).toMatchObject([{ id: FIRST_COMPANION, to: 2 }])
  })

  it('ぬしの面も道中の成長を含め、上がらなかった子のバーは出発時から伸ばす', async () => {
    const game = createGameContext(await loadContent(), BALANCE)
    const area = game.index.areaById.get('forest')
    if (!area) throw new Error('森がありません')
    const last = area.stages.length - 1
    const second = 'mokomoko-forest'
    const evolve = BALANCE.party.evolveLevel
    const before = at(BALANCE.expTable, evolve - 1) - 1
    const base = veteran(3000, [FIRST_COMPANION, second])
    const save: Save = {
      ...base,
      progress: {
        ...base.progress,
        reachedStage: { forest: last },
        companions: base.progress.companions.map((m) =>
          m.id === FIRST_COMPANION ? { ...m, exp: before } : m,
        ),
      },
    }
    let current = enter(save, game, 1, 'forest', last)
    while (!battleOf(current).isBoss) {
      const won = fightUntilEnd(current, game, true)
      current = act(act(won, { type: 'next' }, game), { type: 'advance' }, game)
    }
    const clear = fightUntilEnd(current, game, true)
    const view = outcomeView(clear, game)
    if (!view?.cleared) throw new Error('ぬしに勝てません')
    expect(clear.events.some((e) => e.type === 'levelUp')).toBe(false)
    expect(view.levelUps).toMatchObject([
      { id: FIRST_COMPANION, to: evolve, evolved: true, growthNote: expect.stringContaining('→') },
    ])
    expect(progressBefore(clear, FIRST_COMPANION, view, game)).toBe(0)
    expect(progressBefore(clear, second, view, game)).toBe(levelProgress(3000, BALANCE))
  })

  it('ステージの頭の経験値と比べて、上がった仲間を出す', () => {
    const entered = enter(veteran(justBeforeLv2), ctx, 5)
    expect(runOf(entered).startExp).toEqual([{ id: FIRST_COMPANION, exp: justBeforeLv2 }])
    // 戦う前は、上がった子はいない
    expect(stageLevelUps(entered, ctx)).toEqual([])
    const won = fightUntilEnd(entered, ctx, true)
    const ups = stageLevelUps(won, ctx)
    expect(ups?.[0]?.attack).toEqual({ was: '1.00', rate: '1.08' })
    expect(ups?.map((u) => [u.id, u.monster?.id, u.to])).toEqual([
      [FIRST_COMPANION, FIRST_COMPANION, 2],
    ])
  })

  it('控えの子（連れていない子）は、上がっても出さない（いその指摘 2026-12-12）', () => {
    const won = fightUntilEnd(enter(veteran(justBeforeLv2), ctx, 5), ctx, true)
    const other = ctx.content.monsters.find((m) => m.id !== FIRST_COMPANION)?.id ?? ''
    const run = runOf(won)
    const benched: Save = {
      ...won,
      progress: {
        ...won.progress,
        companions: [...won.progress.companions, { id: other, exp: 9999, visits: 1 }],
      },
      run: { ...run, startExp: [...run.startExp, { id: other, exp: 0 }] },
    }
    expect(stageLevelUps(benched, ctx)?.map((u) => u.id)).toEqual([FIRST_COMPANION])
  })

  it('ステージの頭の記録が無ければ null', () => {
    const entered = enter(veteran(), ctx, 5)
    const noStart: Save = { ...entered, run: { ...runOf(entered), startExp: [] } }
    expect(stageLevelUps(noStart, ctx)).toBeNull()
    expect(stageLevelUps(fresh(), ctx)).toBeNull()
  })
})

describe('nextPrompt（窓をタップして次へ）', () => {
  it('ザコの勝利でないときは「次へ」だけ', () => {
    expect(nextPrompt(null)).toEqual({ label: say(BATTLE.next), info: null })
  })
  it('ザコに勝って まだ残りがあれば「次へ 進む」と残りの数', () => {
    expect(nextPrompt({ bossNext: false, left: 2 })).toEqual({
      label: say(OUTCOME.advance),
      info: say(BATTLE.bossAhead, { n: 2 }),
    })
  })
  it('次がボスなら「ボスに 挑む」と「いよいよ ボスだ！」', () => {
    expect(nextPrompt({ bossNext: true, left: 0 })).toEqual({
      label: say(OUTCOME.advanceBoss),
      info: say(BATTLE.bossNext),
    })
  })
})

describe('partyColumns（ステージクリアの仲間の列。1画面に収める）', () => {
  const mon = ctx.content.monsters[0]
  if (mon === undefined) throw new Error('モンスターがない')
  const member = (id: string) => ({
    id,
    monster: mon,
    level: 2,
    hp: 10,
    maxHp: 10,
    toNext: 5,
    progress: 0.5,
  })
  const up = (id: string) => ({
    id,
    name: mon.name,
    monster: mon,
    to: 2,
    attack: { was: '1.00', rate: '1.08' },
    maxHpGain: 3,
    evolved: false,
    tier: 1,
    artName: null,
  })
  it('2匹以上つれていて、だれかが上がったら、全員を並べ、上がった子に up を付ける', () => {
    const cols = partyColumns({ members: [member('a'), member('b')], levelUps: [up('b')] })
    expect(cols?.map((c) => [c.member.id, c.up !== null])).toEqual([
      ['a', false],
      ['b', true],
    ])
  })
  it('1匹だけ・だれも上がらない・つれていない子が上がった、なら null', () => {
    expect(partyColumns({ members: [member('a')], levelUps: [up('a')] })).toBeNull()
    expect(partyColumns({ members: [member('a'), member('b')], levelUps: [] })).toBeNull()
    expect(partyColumns({ members: [member('a'), member('b')], levelUps: [up('c')] })).toBeNull()
  })
})

describe('決着後の笛で育っても戦闘時の結果を保つ', () => {
  const blow = (s: Save, game: typeof ctx, seed: number) => {
    const next = act(s, { type: 'blowWhistle', areaId: 'forest', seed }, game)
    expect(next.events.at(-1)).toMatchObject({
      type: 'whistleBlown',
      companionId: FIRST_COMPANION,
      isNew: false,
    })
    const decoded = decodeSave(JSON.parse(JSON.stringify(next)), game)
    if (!decoded.ok) throw Error('保存を読み直せない')
    return decoded.save
  }
  const setup = (s: Save): Save => ({
    ...s,
    progress: { ...s.progress, shards: 400, whistle: { given: true, pity: {} } },
  })
  it.each([
    [32, []],
    [40, [4]],
    [2, [4]],
    [93, [7]],
    [3, [4]],
  ] as const)(
    '道中で笛を吹いて再開した面（開始経験値 %i）では戦闘の昇級だけを出す',
    async (exp, levels) => {
      const game = createGameContext(await loadContent(), BALANCE)
      const won = fightUntilEnd(
        enter(
          setup({
            ...veteran(exp),
            bestiary: { [FIRST_COMPANION]: { status: 'met', defeated: 1, favoriteKnown: false } },
          }),
          game,
          2,
        ),
        game,
        true,
      )
      const field = act(won, { type: 'next' }, game)
      const paused = blow(field, game, 7)
      const clear = toStageClear(act(paused, { type: 'advance' }, game), game)
      const ups = outcomeView(clear, game)?.levelUps
      expect(ups?.map((u) => u.to)).toEqual(levels)
      if (exp === 93) expect(ups?.[0]?.attack).toEqual({ was: '1.36', rate: '1.59' })
      if (exp === 3)
        expect(ups?.[0]?.attack).toEqual({
          previous: [{ was: '1.00', rate: '1.08' }],
          was: '1.17',
          rate: '1.26',
        })
      if (exp === 40) expect(ups).toEqual(outcomeView(won, game)?.levelUps)
      expect(whistleResultView(clear, null, game)).toBeNull()
      expect(outcomeView(blow(clear, game, 7), game)?.levelUps).toEqual(ups)
      expect(
        act(clear, { type: 'nextStage' }, game).events.some((e) => e.type === 'whistleBlown'),
      ).toBe(false)
    },
  )
  it('ぬしの面で笛だけで昇級したとき、前のレベルの経験値バーを引き継がない', async () => {
    const game = createGameContext(await loadContent(), BALANCE)
    const base = setup(veteran(260))
    const save: Save = {
      ...base,
      bestiary: { [FIRST_COMPANION]: { status: 'met', defeated: 1, favoriteKnown: false } },
      progress: { ...base.progress, reachedStage: { forest: 5 } },
    }
    const won = fightUntilEnd(enter(save, game, 2, 'forest', 5), game, true)
    const paused = blow(act(won, { type: 'next' }, game), game, 7)
    let current = act(paused, { type: 'advance' }, game)
    while (!battleOf(current).isBoss)
      current = act(
        act(fightUntilEnd(current, game, true), { type: 'next' }, game),
        { type: 'advance' },
        game,
      )
    const clear = fightUntilEnd(current, game, true)
    const view = outcomeView(clear, game)
    if (!view?.cleared) throw new Error('ぬしに勝てません')
    expect(view.levelUps).toEqual([])
    expect(view.members[0]?.level).toBe(10)
    expect(progressBefore(clear, FIRST_COMPANION, view, game)).toBe(0)
  })
  it.each([25, 40])('開始時の経験値 %i：昇級の有無と最大HP増加を変えない', async (exp) => {
    const game = createGameContext(await loadContent(), BALANCE)
    const clear = toStageClear(enter(setup(veteran(exp)), game, 2), game)
    const before = outcomeView(clear, game)
    expect(before?.levelUps.length).toBe(exp === 25 ? 0 : 1)
    let after = clear
    for (let i = 0; i < 3; i++) {
      after = blow(after, game, 7)
      expect(outcomeView(after, game)?.levelUps).toEqual(before?.levelUps)
      expect(outcomeView(after, game)?.members).toEqual(before?.members)
      expect(stageLevelUps(after, game)).toEqual(before?.levelUps)
    }
    expect(after.progress.companions[0]?.exp).toBeGreaterThan(
      clear.progress.companions[0]?.exp ?? 0,
    )
  })
  it('ぬし敗北後、巣立ちの加算先と気絶を保つ', async () => {
    const game = createGameContext(await loadContent(), BALANCE)
    const base = setup(veteran(70, [FIRST_COMPANION, 'hanadori-fruit']))
    const v = {
      ...base,
      progress: { ...base.progress, clearedAreaIds: game.content.areas.map((a) => a.id) },
    }
    const boss = act(toBossGate(v, game, 2), { type: 'advance' }, game)
    const lost = fightUntilEnd(turn(boss, game, true), game, false)
    const original = outcomeView(lost, game)
    expect(original?.result).toBe('lost')
    // 表示の内訳は戦闘で実際に受け取った経験値と照合する。
    const gains = runOf(boss).members.map(({ id }) => {
      const exp = (s: Save) => s.progress.companions.find((c) => c.id === id)?.exp ?? 0
      return exp(lost) - exp(boss)
    })
    expect(gains).toEqual([9, 13])
    expect(original?.expText).toContain(gains.map((gain) => `+${gain}`).join(' / '))
    const after = blow(blow(lost, game, 1), game, 1)
    expect(outcomeView(after, game)?.expText).toEqual(original?.expText)
    expect(runOf(after).members.map((m) => m.hp)).toEqual([0, 0])
  })
})
