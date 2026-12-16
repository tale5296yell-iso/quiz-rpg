// いそ の スキル（v0.3 までの呪文）を使えるか、効き目の量（design.md 4.8、M19 の D6）。
// MP はなく、使うと クールタイム（答えた回数）を待つ。覚えているかは、倒した ぬし の数から決める（N7）。
// 使っても ターンは消費しない（敵は攻撃しない）。効き目がない場面では使えない。
// 状態の書き換え（クールタイム、図鑑に記録するなど）は run.ts の step が行う。

import type { Save } from '../data/saveSchema.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { enemyStats } from './enemy.ts'
import { activeMembers, companionInfo } from './party.ts'
import { learnedSpells } from './progression.ts'
import { canSwapQuestion } from './questionPicker.ts'
import { type RngResult, type RngState, sample } from './random.ts'
import { ceilByRate } from './rate.ts'
import { isFavoriteKnown, isWeaknessKnown } from './save.ts'
import type { SpellId } from './types.ts'

export type SpellStatus = {
  /** 覚えている */
  readonly learned: boolean
  /** 今この場面で使える */
  readonly castable: boolean
  /** 使えるまでの残り（答えた回数。0 は待たない） */
  readonly cooldown: number
}

/** いやしの回復量（最大HPの healRate、切り上げ。最大HPで止めるのは呼ぶ側） */
export function healAmount(maxHp: number, balance: Balance): number {
  return ceilByRate(maxHp, balance.spells.iyashi.healRate)
}

/** 覚えている いそ の スキル */
export function learnedSpellsOf(save: Save, balance: Balance): SpellId[] {
  return learnedSpells(save.progress.clearedAreaIds.length, balance)
}

/** その スキルの残り（答えた回数） */
export function spellCooldownOf(save: Save, spell: SpellId): number {
  return save.run?.spellCooldowns[spell] ?? 0
}

/** まだ消していない、まちがいの選択肢 */
export function remainingWrongChoices(save: Save): string[] {
  const current = save.run?.battle?.current
  if (current === null || current === undefined) return []
  return current.choiceOrder.filter(
    (c) => c !== current.question.correct && !current.removed.includes(c),
  )
}

/** 気絶していない子のうち、HP が減っている子がいる（いやし が効く） */
export function anyoneHurt(save: Save, ctx: GameContext): boolean {
  const run = save.run
  if (run === null) return false
  return activeMembers(run.members).some((m) => {
    const info = companionInfo(save, m.id, ctx)
    return info !== null && m.hp < info.maxHp
  })
}

/**
 * まもりのたて を勧めてよいか（画面の案内と sim のボットで同じ判断にする。M15 の実装レビューの必須）。
 * 使えて、いやし も すぐ使えるとき（いやし が待ちなら、HP の低いときは いやし を待つより たてを先に、とは言わない）
 */
export function shieldAdvised(save: Save, ctx: GameContext): boolean {
  return canCast(save, 'mamorinotate', ctx) && spellCooldownOf(save, 'iyashi') === 0
}

/**
 * その スキルを、今この場面で使えるか。
 * フィールド（run.battle が null）では いやし だけ。知恵比べ（チュートリアル戦）では使えない。
 * よびなおし・まもりのたて は ジャンル選択のときだけ、ふたつけし・べつのみち は出題中だけ（M15 の D1・D2、M23）
 */
export function canCast(save: Save, spell: SpellId, ctx: GameContext): boolean {
  const run = save.run
  if (run === null) return false
  if (!learnedSpellsOf(save, ctx.balance).includes(spell)) return false
  if (spellCooldownOf(save, spell) > 0) return false
  const battle = run.battle
  if (battle === null) return spell === 'iyashi' && anyoneHurt(save, ctx)
  if (battle.isTutorial) return false
  const inSelect = battle.phase === 'selectGenre'
  const inQuestion = battle.phase === 'question'
  switch (spell) {
    case 'iyashi':
      return (inSelect || inQuestion) && anyoneHurt(save, ctx)
    case 'miyaburu':
      return (
        (inSelect || inQuestion) &&
        (!isWeaknessKnown(save, battle.monsterId) || !isFavoriteKnown(save, battle.monsterId))
      )
    case 'futatsukeshi':
      return (
        inQuestion &&
        battle.current !== null &&
        battle.current.answered === null &&
        battle.current.removed.length === 0 &&
        remainingWrongChoices(save).length >= ctx.balance.spells.futatsukeshi.removeCount
      )
    case 'yobinaoshi':
      // ジャンル選択のとき、1ターンに1回。引き直しても同じ4つにしかならないとき（出せるジャンルが候補の数以下）は使わない
      return (
        inSelect &&
        !battle.rerolled &&
        ctx.index.availableGenres.length > ctx.balance.genreChoicesPerTurn
      )
    case 'mamorinotate':
      // ジャンル選択のとき、たてが立っていないとき（M15 の D2）
      return inSelect && !battle.shield
    case 'betsunomichi':
      // 出題中、答える前。同じジャンル・同じ★に ほかの問題があるとき（M23 の D7）
      return (
        inQuestion &&
        battle.current !== null &&
        battle.current.answered === null &&
        canSwapQuestion(battle.current.question, ctx)
      )
  }
}

/** スキルごとの「覚えているか・使えるか・残り」（画面のボタンに使う） */
export function spellAvailability(save: Save, ctx: GameContext): Record<SpellId, SpellStatus> {
  const learned = learnedSpellsOf(save, ctx.balance)
  const entry = (spell: SpellId): SpellStatus => ({
    learned: learned.includes(spell),
    castable: canCast(save, spell, ctx),
    cooldown: spellCooldownOf(save, spell),
  })
  return {
    iyashi: entry('iyashi'),
    miyaburu: entry('miyaburu'),
    futatsukeshi: entry('futatsukeshi'),
    yobinaoshi: entry('yobinaoshi'),
    mamorinotate: entry('mamorinotate'),
    betsunomichi: entry('betsunomichi'),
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

/** 今の敵の攻撃力（難易度の倍率を掛けた後。戦闘中でなければ null） */
export function currentEnemyAttack(save: Save, ctx: GameContext): number | null {
  const battle = save.run?.battle
  if (battle === null || battle === undefined || battle.isTutorial) return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return null
  return enemyStats(monster, battle.difficulty, ctx.balance).attack
}
