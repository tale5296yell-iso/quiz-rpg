// 呪文を唱えられるかどうかと、効果の量（design.md 4.8、M2 の 2.7）。
// 呪文を唱えてもターンは消費しない（敵は攻撃しない）。効果がない場面では唱えられない。
// 状態の書き換え（MP を減らす、図鑑に記録するなど）は run.ts の step が行う。

import type { SaveV1 } from '../data/saveSchema.ts'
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
export function remainingWrongChoices(save: SaveV1): string[] {
  const current = save.run?.battle?.current
  if (current === null || current === undefined) return []
  return current.choiceOrder.filter(
    (c) => c !== current.question.correct && !current.removed.includes(c),
  )
}

/** その呪文を、今この場面で唱えられるか */
export function canCast(save: SaveV1, spell: SpellId, ctx: GameContext): boolean {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return false
  const { level, maxHp } = playerLevel(save.progress.exp, ctx.balance)
  if (!learnedSpells(level, ctx.balance).includes(spell)) return false
  if (run.mp < ctx.balance.spells[spell].mpCost) return false
  const inSelect = battle.phase === 'selectGenre'
  const inQuestion = battle.phase === 'question'
  switch (spell) {
    case 'iyashi':
      return (inSelect || inQuestion) && run.hp < maxHp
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
    default:
      // よびなおし・まもりのたては v0.3 で実装する（習得もしない。D12）
      return false
  }
}

/** 呪文ごとの「習得しているか・唱えられるか」（画面のボタンと、いやしのショートカットに使う） */
export function spellAvailability(save: SaveV1, ctx: GameContext): Record<SpellId, SpellStatus> {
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
    yobinaoshi: entry('yobinaoshi'),
    mamorinotate: entry('mamorinotate'),
  }
}

/** ふたつけしで消す選択肢を選ぶ */
export function pickRemovedChoices(
  rng: RngState,
  save: SaveV1,
  balance: Balance,
): RngResult<string[]> {
  return sample(rng, remainingWrongChoices(save), balance.spells.futatsukeshi.removeCount)
}
