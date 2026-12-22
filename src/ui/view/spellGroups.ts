// 主人公の技は、使用可否が変わっても同じ場所で探せるように並べる。
import type { SpellId } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import type { SpellButton } from './battleView.ts'

export const SPELL_GROUPS = {
  heal: ['iyashi', 'attakasupu', 'wakeai'],
  guard: ['mamorinotate', 'mitooshi', 'koutai', 'shionoaizu'],
  genre: ['miyaburu', 'yobinaoshi', 'erabiboshi'],
  quiz: ['futatsukeshi', 'betsunomichi', 'saabisu'],
} as const satisfies Record<string, readonly SpellId[]>
type Group = keyof typeof SPELL_GROUPS

const labels = {
  heal: BATTLE.skillHeal,
  guard: BATTLE.skillGuard,
  genre: BATTLE.skillGenre,
  quiz: BATTLE.skillQuiz,
}

export function spellGroups(spells: readonly SpellButton[]) {
  return (Object.keys(SPELL_GROUPS) as Group[]).flatMap((id) => {
    const skills = SPELL_GROUPS[id].flatMap((key) => spells.filter((s) => s.spell === key))
    const label =
      id === 'guard' && skills.some((s) => s.spell === 'shionoaizu')
        ? BATTLE.skillSupport
        : labels[id]
    return skills.length
      ? [{ id, label, skills, ready: skills.filter((s) => s.castable).length }]
      : []
  })
}
