// 呪文を唱えられるかどうか、ひっさつ を ためられるかどうか、効果の量（design.md 4.5・4.8、M2 の 2.7、M7 の D4）。
// 呪文を唱えてもターンは消費しない（敵は攻撃しない）。効果がない場面では唱えられない。
// 状態の書き換え（MP を減らす、図鑑に記録するなど）は run.ts の step が行う。

import type { Save } from '../data/saveSchema.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { learnedSpells, playerLevel } from './progression.ts'
import { type RngResult, type RngState, sample } from './random.ts'
import { ceilByRate } from './rate.ts'
import { isWeaknessKnown } from './save.ts'
import type { SpellId } from './types.ts'

export type SpellStatus = {
  /** 習得している */
  readonly learned: boolean
  /** 今この場面で唱えられる */
  readonly castable: boolean
}

/** いやしの回復量（最大HPの healRate、切り上げ。最大HPで止めるのは呼ぶ側） */
export function healAmount(maxHp: number, balance: Balance): number {
  return ceilByRate(maxHp, balance.spells.iyashi.healRate)
}

/** まだ消していない、まちがいの選択肢 */
export function remainingWrongChoices(save: Save): string[] {
  const current = save.run?.battle?.current
  if (current === null || current === undefined) return []
  return current.choiceOrder.filter(
    (c) => c !== current.question.correct && !current.removed.includes(c),
  )
}

/**
 * まもりのたて を勧めてよいか（画面の案内と sim のボットで同じ判断にする。M15 の実装レビューの必須）。
 * 唱えられて、唱えた後も いやし 1回分の MP が残るとき。残らなければ、HP の低いときは いやし の方が良い手
 * （たてで1回防いでも、その後の攻撃を いやし なしで受け続けることになる）
 */
export function shieldAdvised(save: Save, ctx: GameContext): boolean {
  const run = save.run
  if (run === null || !canCast(save, 'mamorinotate', ctx)) return false
  const { spells } = ctx.balance
  return run.mp - spells.mamorinotate.mpCost >= spells.iyashi.mpCost
}

/**
 * その呪文を、今この場面で唱えられるか。
 * フィールド（run.battle が null）では いやし だけ。ひのたま は ジャンル選択のときだけで、ため の枠が空いているとき（R1・R2）。
 * よびなおし・まもりのたて は ジャンル選択のときだけ（M15 の D1・D2）
 */
export function canCast(save: Save, spell: SpellId, ctx: GameContext): boolean {
  const run = save.run
  if (run === null) return false
  const { level, maxHp } = playerLevel(save.progress.exp, ctx.balance)
  if (!learnedSpells(level, ctx.balance).includes(spell)) return false
  if (run.mp < ctx.balance.spells[spell].mpCost) return false
  const battle = run.battle
  if (battle === null) return spell === 'iyashi' && run.hp < maxHp
  const inSelect = battle.phase === 'selectGenre'
  const inQuestion = battle.phase === 'question'
  switch (spell) {
    case 'iyashi':
      return (inSelect || inQuestion) && run.hp < maxHp
    case 'hinotama':
      return inSelect && battle.prepared === null
    case 'miyaburu':
      return (inSelect || inQuestion) && !isWeaknessKnown(save, battle.monsterId)
    case 'futatsukeshi':
      return (
        inQuestion &&
        battle.current !== null &&
        battle.current.answered === null &&
        battle.current.removed.length === 0 &&
        remainingWrongChoices(save).length >= ctx.balance.spells.futatsukeshi.removeCount
      )
    case 'yobinaoshi':
      // ジャンル選択のとき、1ターンに1回。チュートリアル戦では弱点の候補が消えるので唱えない。
      // 引き直しても同じ4つにしかならないとき（出せるジャンルが候補の数以下）も唱えない（M15 の D1）
      return (
        inSelect &&
        !battle.isTutorial &&
        !battle.rerolled &&
        ctx.index.availableGenres.length > ctx.balance.genreChoicesPerTurn
      )
    case 'mamorinotate':
      // ジャンル選択のとき、たてが立っていないとき（M15 の D2）
      return inSelect && !battle.isTutorial && !battle.shield
  }
}

/**
 * ひっさつ を ためられるか（ジャンル選択のときだけ、ゲージが満タンで、ため の枠が空いているとき。R1〜R3）
 */
export function canPrepareSpecial(save: Save, ctx: GameContext): boolean {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return false
  return (
    battle.phase === 'selectGenre' &&
    battle.prepared === null &&
    run.gauge >= ctx.balance.special.gaugeMax
  )
}

/** 呪文ごとの「習得しているか・唱えられるか」（画面のボタンに使う） */
export function spellAvailability(save: Save, ctx: GameContext): Record<SpellId, SpellStatus> {
  const { level } = playerLevel(save.progress.exp, ctx.balance)
  const learned = learnedSpells(level, ctx.balance)
  const entry = (spell: SpellId): SpellStatus => ({
    learned: learned.includes(spell),
    castable: canCast(save, spell, ctx),
  })
  return {
    iyashi: entry('iyashi'),
    miyaburu: entry('miyaburu'),
    futatsukeshi: entry('futatsukeshi'),
    hinotama: entry('hinotama'),
    yobinaoshi: entry('yobinaoshi'),
    mamorinotate: entry('mamorinotate'),
  }
}

/** ふたつけしで消す選択肢を選ぶ */
export function pickRemovedChoices(
  rng: RngState,
  save: Save,
  balance: Balance,
): RngResult<string[]> {
  return sample(rng, remainingWrongChoices(save), balance.spells.futatsukeshi.removeCount)
}
