// M15 の D2：ボスの ためる攻撃・まもりのたて の、案内（battleView）と演出の列（timeline）
// M19：いそ の スキルは ぬしを倒した数で覚え（たては1つ目のぬしの後）、MP ではなく待ち（答えた回数）で使う

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerWrong,
  battleOf,
  choose,
  runOf,
  toBossGate,
  veteran,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { buildTimeline } from '../effects/timeline.ts'
import { battleView, UI_TIP } from './battleView.ts'

/** 森のボス（のんびりの反撃 5）に ためる攻撃を付けたコンテンツ */
const ctx = (() => {
  const content = fixtureContent('full')
  return createGameContext(
    {
      ...content,
      monsters: content.monsters.map((m) =>
        m.id === 'kumagon-forest' ? { ...m, charge: true as const } : m,
      ),
    },
    // 敵の攻撃の ゆれは 0（量を決まった値で確かめる）
    { ...BALANCE, enemyDamageSpread: 0 },
  )
})()
const { every } = BALANCE.bossCharge

/** ぬしを倒した数（いその スキルを覚える数）。たては 1、よびなおしは 3 */
const CLEARED = ['forest', 'cave', 'ruins']

/** 仲間（キノコン、経験値 300 で Lv10）。ぬしを clears 回 倒した */
function player(clears: number): Save {
  const save = veteran(300)
  return { ...save, progress: { ...save.progress, clearedAreaIds: CLEARED.slice(0, clears) } }
}

/** ボス戦で、まちがえて敵の番を n 回すすめた後のジャンル選択 */
function afterTurns(clears: number, n: number): Save {
  let save = act(toBossGate(player(clears), ctx), { type: 'advance' }, ctx)
  for (let i = 0; i < n; i++) save = act(answerWrong(choose(save, ctx), ctx), { type: 'next' }, ctx)
  return save
}
const seeAll = (save: Save, ids: string[]): Save => ({
  ...save,
  tutorial: { ...save.tutorial, seenTips: [...save.tutorial.seenTips, ...ids] },
})
/** 仲間の HP を hp にする */
const withHp = (save: Save, hp: number): Save => ({
  ...save,
  run: { ...runOf(save), members: runOf(save).members.map((m) => ({ ...m, hp })) },
})
const hpOf = (save: Save): number => runOf(save).members[0]?.hp ?? 0

describe('ためている間の案内（battleView）', () => {
  it('たてを覚えていれば、はじめて1回 たて の案内（シートの たてを光らせる）。2回目からは札だけ', () => {
    const save = afterTurns(1, every - 1)
    const view = battleView(save, ctx)
    expect(view?.charging).toBe(true)
    expect(view?.bubble?.id).toBe('chargeShield')
    expect(view?.glowSpell).toBe('mamorinotate')
    const seen = battleView(seeAll(save, [UI_TIP.chargeShield]), ctx)
    expect(seen?.bubble?.id).not.toBe('chargeShield')
    expect(seen?.charging).toBe(true)
  })

  it('前のボス（洞窟）で たて なしの案内（chargeIntro）だけを見た人も、たてを覚えた後のボス（遺跡）で たて の案内を1回見る（M17 の D2）', () => {
    // 案内の判断はエリアによらない（ボスの charge と、覚えた スキルと、seenTips だけを見る）。森のボスを遺跡のボスの代わりに使う
    const save = seeAll(afterTurns(1, every - 1), [UI_TIP.chargeIntro])
    expect(battleView(save, ctx)?.bubble?.id).toBe('chargeShield')
  })

  it('たてを覚えていなければ、いやし が むだなく効く HP なら いやし で そなえる案内', () => {
    // 最大HP の半分まで減らす（いやしの回復量より多く減っている）。つよい こうげき（15）では倒れない
    const save = afterTurns(0, every - 1)
    const hurt = withHp(save, Math.floor(hpOf(save) / 2))
    const view = battleView(hurt, ctx)
    expect(view?.danger).toBe(false)
    expect(view?.bubble?.id).toBe('chargeIntro')
    expect(view?.bubble?.text).toContain('{備|そな}えよう')
    expect(view?.glowSpell).toBe('iyashi')
  })

  it('HP が多い（いやしが むだになる）ときは、身構えさせる文だけで、どの スキルも光らせない（M16 の計画レビューの必須）', () => {
    const save = afterTurns(0, every - 1)
    const view = battleView(withHp(save, hpOf(save) - 1), ctx)
    expect(view?.bubble?.id).toBe('chargeIntro')
    expect(view?.bubble?.text).toContain('{減|へ}ったら')
    expect(view?.glowSpell).toBeNull()
    expect(view?.highlight).toBeNull()
  })

  it('危険で、たてを使えるときは、危険時の案内を たて にする。たてを張ったら危なくない', () => {
    const low = withHp(afterTurns(1, every - 1), 4)
    const view = battleView(low, ctx)
    expect(view?.danger).toBe(true)
    expect(view?.members[0]?.danger).toBe(true)
    expect(view?.bubble?.id).toBe('dangerCharge')
    expect(view?.glowSpell).toBe('mamorinotate')
    const shielded = act(low, { type: 'castSpell', spell: 'mamorinotate' }, ctx)
    const after = battleView(shielded, ctx)
    expect(after?.danger).toBe(false)
    expect(after?.shield).toBe(true)
    expect(after?.bubble?.id).not.toBe('chargeShield')
  })

  it('いやし が待ちのときは、たてを勧めない（危険時は「まって」の案内。M15 の実装レビュー → M19 の D6）', () => {
    const save = afterTurns(1, every - 1)
    const waiting: Save = { ...save, run: { ...runOf(save), spellCooldowns: { iyashi: 2 } } }
    const view = battleView(withHp(waiting, 4), ctx)
    expect(view?.danger).toBe(true)
    expect(view?.bubble).toBeNull()
    expect(view?.glowSpell).toBeNull()
    // 危なくないときも、はじめての たて の案内は出さない（いやし が使えるまで待つ）
    expect(battleView(waiting, ctx)?.bubble?.id).not.toBe('chargeShield')
  })
})

describe('演出の列（timeline）', () => {
  it('ためる番 → つよい こうげき。たてで防げば「ふせいだ」で HP は減らない', () => {
    const before = afterTurns(1, every - 2)
    const charged = answerWrong(choose(before, ctx), ctx)
    const chargeCues = buildTimeline(choose(before, ctx), charged, ctx)
    const chargeCue = chargeCues.find((c) => c.kind === 'enemyCharge')
    expect(chargeCue?.charging).toBe(true)
    expect(chargeCues.some((c) => c.kind === 'enemyAttack')).toBe(false)

    const next = act(charged, { type: 'next' }, ctx)
    // たてなし：つよい こうげき
    const hit = answerWrong(choose(next, ctx), ctx)
    const strong = buildTimeline(choose(next, ctx), hit, ctx).find((c) => c.kind === 'enemyStrong')
    expect(strong?.amount).toBe(
      BALANCE.bossStats['kumagon-forest'].attack.relaxed * BALANCE.bossCharge.multiplier,
    )
    expect(strong?.charging).toBe(false)

    // たてあり：張る cue → 防ぐ cue
    const shielded = act(next, { type: 'castSpell', spell: 'mamorinotate' }, ctx)
    expect(buildTimeline(next, shielded, ctx).map((c) => [c.kind, c.shield])).toEqual([
      ['shieldCast', true],
    ])
    const chosen = choose(shielded, ctx)
    const blocked = answerWrong(chosen, ctx)
    const cues = buildTimeline(chosen, blocked, ctx)
    const block = cues.find((c) => c.kind === 'shieldBlock')
    expect(block?.shield).toBe(false)
    expect(block?.members).toEqual(runOf(chosen).members)
    expect(cues.some((c) => c.kind === 'enemyStrong' || c.kind === 'enemyAttack')).toBe(false)
  })

  it('よびなおし の cue', () => {
    const save = afterTurns(3, 0)
    const rerolled = act(save, { type: 'castSpell', spell: 'yobinaoshi' }, ctx)
    expect(buildTimeline(save, rerolled, ctx).map((c) => c.kind)).toEqual(['yobinaoshi'])
    expect(battleOf(rerolled).rerolled).toBe(true)
  })
})
