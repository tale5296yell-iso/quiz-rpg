// えらびぼし（いそ の スキル。M27 の D3 の案 D）の選ぶ窓：2段で選ぶ。
// 1段目「どの ジャンルを 替える？」は今の候補の4つ、2段目「どの ジャンルに する？」は今の候補に無いジャンル（問題のあるもの）。
// 札の形は、ジャンルを選ぶ段の札（CommandGrid）と同じ（アイコン・名前・弱点・得意・★）。窓の作りは こうたい の窓と同じ。
// 選べる物の決まりは、ゲームのロジック（spells.ts の erabiboshiGenres・erabiboshiOptions）と同じ関数で決める。

import type { Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import { activeFavorites } from '../../game/party.ts'
import { isFavoriteKnown, isWeaknessKnown } from '../../game/save.ts'
import { changedPanels, visiblePanels } from '../../game/shufflePanel.ts'
import { canCast, erabiboshiGenres, erabiboshiOptions } from '../../game/spells.ts'
import type { GenreId, Stars } from '../../game/types.ts'

/** 選ぶ窓の札の1つ（ジャンルを選ぶ段の札と同じ印。色だけで示さず、字を添える） */
export type ErabiboshiChoice<G extends GenreId | null = GenreId> = {
  readonly shuffleRate: number
  readonly genre: G
  readonly losesShuffle?: boolean
  /** ★（★の先出しが無ければ null）。2段目は、替えたら付く★（1段目の枠の★。問題が無ければ近い★） */
  readonly stars: Stars | null
  /** 分かっている敵の弱点 */
  readonly isWeakness: boolean
  /** 気絶していない 連れている子の得意（＋1） */
  readonly isFavorite: boolean
  /** 分かっている敵の得意（−1） */
  readonly isResisted: boolean
}

export type ErabiboshiPickerView =
  /** 1段目：今の候補から、替える枠を選ぶ（index は候補の番号） */
  | {
      readonly stage: 'from'
      readonly slots: readonly (ErabiboshiChoice<GenreId | null> & { readonly index: number })[]
    }
  /** 2段目：今の候補に無いジャンルから、替えた後のジャンルを選ぶ（from は1段目で選んだ枠） */
  | {
      readonly stage: 'to'
      readonly from: ErabiboshiChoice<GenreId | null> & { readonly index: number }
      readonly genres: readonly ErabiboshiChoice[]
    }

/**
 * えらびぼし の選ぶ窓の中身。index が null（または候補の範囲の外）なら1段目、候補の番号なら2段目。
 * いま えらびぼし を使えない（場面・クールタイム・呼べるジャンルが無い）なら null（窓を閉じる）
 */
export function erabiboshiPickerView(
  save: Save,
  index: number | null,
  ctx: GameContext,
): ErabiboshiPickerView | null {
  const run = save.run
  const battle = run?.battle
  if (run === null || run === undefined || battle === null || battle === undefined) return null
  if (!canCast(save, 'erabiboshi', ctx)) return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  const weakness =
    monster !== undefined && isWeaknessKnown(save, monster.id) ? monster.weakness : null
  const resisted =
    monster !== undefined && isFavoriteKnown(save, monster.id) ? monster.favorite : null
  const favorites = activeFavorites(run.members, ctx)
  const choice = <G extends GenreId | null>(
    genre: G,
    stars: Stars | undefined,
  ): ErabiboshiChoice<G> => ({
    genre,
    shuffleRate: ctx.balance.shuffleMultiplier,
    stars: stars ?? null,
    isWeakness: genre !== null && genre === weakness,
    isFavorite: genre !== null && favorites.includes(genre),
    isResisted: genre !== null && genre === resisted,
  })
  const slots = visiblePanels(battle).map((o, i) => ({ ...choice(o.genre, o.stars), index: i }))
  const from = index === null ? undefined : slots[index]
  if (from === undefined) return { stage: 'from', slots }
  const genres = erabiboshiGenres(save, ctx).flatMap((genre) => {
    const options = erabiboshiOptions(save, from.index, genre, ctx)
    if (!options) return []
    const after = changedPanels(save, run, battle, options, ctx, from.index)
    const next = after.genreOptions[from.index]
    if (!next) return []
    const losesShuffle = battle.shuffleIndex !== undefined && after.shuffleIndex === undefined
    return [{ ...choice(genre, next.stars), losesShuffle }]
  })
  return { stage: 'to', from, genres }
}
