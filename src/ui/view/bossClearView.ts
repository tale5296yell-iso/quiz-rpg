// ぬしのクリアの画面の流れ（M20。docs/plans/M20-boss-clear-redesign.md。いその決定 2026-12-12）。純粋関数。
// はじめてのクリア：勝った → もらった もの →（覚えたときだけ）新しい スキル。2回目からは、小さくまとめた1枚だけ。

import type { RecordField, Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import { companionExp } from '../../game/party.ts'
import { levelProgress } from '../../game/progression.ts'
import type { OutcomeView } from './outcomeView.ts'

export type ClearPage = 'win' | 'gains' | 'story' | 'spell' | 'again'

/** 出す枚と順。story は物語の窓の数（ぬしの「まいった！」から。はじめてのクリアだけ。M22 の D3 の E） */
export function clearPages(
  view: Pick<OutcomeView, 'cleared' | 'spellsLearned'>,
  story = 0,
): readonly ClearPage[] {
  const spell: readonly ClearPage[] = view.spellsLearned.length > 0 ? ['spell'] : []
  return view.cleared?.firstClear === true
    ? ['win', 'gains', ...Array.from({ length: story }, () => 'story' as const), ...spell]
    : ['again', ...spell]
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
  win: 900,
  gains: 400,
  story: 600,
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
  save: Save,
  id: string,
  view: Pick<OutcomeView, 'exp' | 'levelUps'>,
  ctx: GameContext,
): number {
  if (view.levelUps.some((u) => u.id === id)) return 0
  return levelProgress(Math.max(0, companionExp(save, id) - view.exp), ctx.balance)
}
