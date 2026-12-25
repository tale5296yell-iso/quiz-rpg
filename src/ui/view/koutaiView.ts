// こうたい（いそ の スキル。M26 の D3）の選ぶ窓：2段で選ぶ。
// 1段目「だれと かわる？」は顔ぶれ（気絶した子も選べる）、2段目「だれが 来る？」は連れていない仲間（来られる子だけ）。
// 札の形と並べ方は、ステージの札の顔ぶれを選ぶ窓（PartyPicker）と同じ（PartyPick・sortPicks）。
// 選べる子の決まりは、ゲームのロジック（spells.ts の koutaiCandidates・canSwapMember）と同じ関数で決める。

import type { Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import { companionInfo } from '../../game/party.ts'
import { canCast, koutaiCandidates } from '../../game/spells.ts'
import { skillNameOf } from '../../text/allyArts.ts'
import { type PartyPick, recommendedGenres } from './stageView.ts'

/** こうたい の札の1匹（気絶しているかを添える。色だけで示さず、札に「気絶」の印を出す） */
export type KoutaiPick = PartyPick & {
  readonly fainted: boolean
  /** 今の HP と最大HP（顔ぶれの子は run の HP、連れていない子は満タン。1段目の札に出す） */
  readonly hp: number
  readonly maxHp: number
}

export type KoutaiPickerView =
  /** 1段目：顔ぶれから、出す子を選ぶ */
  | { readonly stage: 'out'; readonly list: readonly KoutaiPick[] }
  /** 2段目：連れていない仲間から、来る子を選ぶ（out は1段目で選んだ子） */
  | { readonly stage: 'in'; readonly out: KoutaiPick; readonly list: readonly KoutaiPick[] }

function pickOf(save: Save, id: string, ctx: GameContext): KoutaiPick | null {
  const info = companionInfo(save, id, ctx)
  const area = save.run === null ? undefined : ctx.index.areaById.get(save.run.areaId)
  if (info === null) return null
  const hp = save.run?.members.find((m) => m.id === id)?.hp ?? info.maxHp
  return {
    id,
    name: info.monster.name,
    art: info.monster.art,
    level: info.level,
    favorite: info.monster.favorite,
    skill: info.monster.skill,
    evolved: info.evolved,
    tier: info.tier,
    skillName: skillNameOf(info),
    picked: false,
    bond: info.bond,
    recommended: area !== undefined && recommendedGenres(area, ctx).includes(info.monster.favorite),
    weak: false,
    watching: false,
    fainted: hp === 0,
    hp,
    maxHp: info.maxHp,
  }
}

/**
 * こうたい の選ぶ窓の中身。out が null（または顔ぶれにいない子）なら1段目、顔ぶれの子なら2段目。
 * いま こうたい を使えない（場面・クールタイム・来られる子がいない）なら null（窓を閉じる）
 */
export function koutaiPickerView(
  save: Save,
  out: string | null,
  ctx: GameContext,
): KoutaiPickerView | null {
  const run = save.run
  if (run === null || !canCast(save, 'koutai', ctx)) return null
  const members = run.members.flatMap((m) => {
    const pick = pickOf(save, m.id, ctx)
    return pick === null ? [] : [pick]
  })
  const chosen = out === null ? undefined : members.find((m) => m.id === out)
  if (chosen === undefined) return { stage: 'out', list: members }
  const list = koutaiCandidates(save, ctx).flatMap((id) => {
    const pick = pickOf(save, id, ctx)
    return pick === null ? [] : [pick]
  })
  return { stage: 'in', out: chosen, list }
}
