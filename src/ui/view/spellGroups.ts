// 主人公の技は、使用可否が変わっても同じ場所で探せるように並べる。
import type { SpellId } from '../../game/types.ts'
import type { SpellButton } from './battleView.ts'

export const SPELL_GROUPS = {
  heal: ['iyashi', 'attakasupu', 'wakeai'],
  guard: ['mamorinotate', 'mitooshi', 'koutai'],
  genre: ['miyaburu', 'yobinaoshi', 'erabiboshi'],
  quiz: ['futatsukeshi', 'betsunomichi', 'saabisu'],
} as const satisfies Record<string, readonly SpellId[]>
type Group = keyof typeof SPELL_GROUPS

export function spellGroups(spells: readonly SpellButton[]) {
  return (Object.keys(SPELL_GROUPS) as Group[]).flatMap((id) => {
    const skills = SPELL_GROUPS[id].flatMap((key) => spells.filter((s) => s.spell === key))
    return skills.length ? [{ id, skills, ready: skills.filter((s) => s.castable).length }] : []
  })
}
