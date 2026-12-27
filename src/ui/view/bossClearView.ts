// ぬしのクリアの画面の流れ（M20。docs/plans/M20-boss-clear-redesign.md。いその決定 2026-12-12）。純粋関数。
// はじめてのクリア：「〇〇 クリア！」と もらった もの →（覚えたときだけ）新しい スキル。2回目からは、小さくまとめた1枚だけ。
// ぬしの姿と「勝った！」は、この前の、勝った瞬間の画面（BossWin.tsx）で出す（M22。いその決定 2026-12-14）。

import type { RecordField, Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import { companionExp } from '../../game/party.ts'
import { levelProgress } from '../../game/progression.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { OUTCOME } from '../../text/screens.ts'
import { battleResultSave, type OutcomeView } from './outcomeView.ts'

export type ClearPage = 'gains' | 'spell' | 'again'

/** 出す枚と順。物語の版では、ぬしの「まいった！」の会話はこの前に、ぬしの部屋で出す（storyView.ts の won） */
export function clearPages(
  view: Pick<OutcomeView, 'cleared' | 'spellsLearned' | 'spellUpgrade'>,
): readonly ClearPage[] {
  const spell: readonly ClearPage[] =
    view.spellsLearned.length > 0 || view.spellUpgrade ? ['spell'] : []
  return view.cleared?.firstClear === true ? ['gains', ...spell] : ['again', ...spell]
}

export function clearSpellCards(view: Pick<OutcomeView, 'spellsLearned' | 'spellUpgrade'>) {
  const cards = view.spellsLearned.map((spell) => ({ spell, note: say(SPELL_TEXT[spell].learned) }))
  if (view.spellUpgrade) cards.push(view.spellUpgrade)
  return { title: say(view.spellUpgrade ? OUTCOME.spellEvolved : OUTCOME.newSpell), cards }
}

/** 新記録の行に出す記録（ノーダメージは印の札で出すので入れない）。はじめてのクリアでは、前の記録がなくてほぼ必ず付くので出さない */
export function clearRecords(view: Pick<OutcomeView, 'cleared'>): readonly RecordField[] {
  const cleared = view.cleared
  return cleared === null || cleared.firstClear
    ? []
    : cleared.newRecords.filter((field) => field !== 'noDamageClear')
}

/** 押せるようになるまでの時間（ミリ秒。枚ごと） */
const GUARD_MS: Readonly<Record<ClearPage, number>> = {
  gains: 900,
  spell: 1200,
  again: 400,
}
/** もらった物が全部出そろうまでの時間（ミリ秒）。途中で押すと、進まずに全部出す */
const REVEAL_MS = 1500

/** 枚の時間。extras は、ふだんない行（レベルアップ・新記録・王冠）があるか */
export function clearTiming(
  page: ClearPage,
  extras: boolean,
  reduced: boolean,
): { readonly guardMs: number; readonly revealMs: number } {
  const stepped = page === 'gains' || (page === 'again' && extras)
  return { guardMs: GUARD_MS[page], revealMs: stepped && !reduced ? REVEAL_MS : 0 }
}

/** 次のレベルまでのバーが伸び始める所（もらう前の進み。レベルが上がった子は 0 から） */
export function progressBefore(
  current: Save,
  id: string,
  view: Pick<OutcomeView, 'exp' | 'levelUps'>,
  ctx: GameContext,
): number {
  if (view.levelUps.some((u) => u.id === id)) return 0
  const save = battleResultSave(current)
  // 笛だけで昇級したときも、前のレベルの進みと比べるとバーが逆に縮む。
  if (
    save.events.some(
      (e) => e.type === 'whistleBlown' && e.companionId === id && e.levelTo > e.levelFrom,
    )
  )
    return 0
  const start = save.run?.startExp.find((c) => c.id === id)
  return levelProgress(start?.exp ?? Math.max(0, companionExp(save, id) - view.exp), ctx.balance)
}
