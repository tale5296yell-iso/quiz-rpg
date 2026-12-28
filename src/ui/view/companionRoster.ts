import type { Area } from '../../data/schema.ts'
import type { CompanionCard, CompanionsView } from './companionsView.ts'

type Section = {
  readonly key: string
  readonly area: Area | null
  readonly cards: readonly CompanionCard[]
}

/** エリア順では連れている子だけを編成の順に先頭へ移す。レベル順は全員を通して比較する。 */
export function companionRoster(
  view: CompanionsView,
  party: readonly string[],
  ids: ReadonlySet<string> | null,
  level: boolean,
): Section[] {
  const groups = view.groups.map(({ area, cards }) => ({
    area,
    cards: ids === null ? cards : cards.filter((card) => ids.has(card.id)),
  }))
  const all = groups.flatMap((g) => g.cards)
  if (all.length === 0) return []
  if (level) return [{ key: 'level', area: null, cards: all.sort((a, b) => b.level - a.level) }]
  const team = all
    .filter((card) => card.inParty)
    .sort((a, b) => party.indexOf(a.id) - party.indexOf(b.id))
  const sections: Section[] = []
  if (team.length > 0) sections.push({ key: 'team', area: null, cards: team })
  for (const group of groups) {
    const cards = group.cards.filter((card) => !card.inParty)
    if (cards.length) sections.push({ key: group.area.id, area: group.area, cards })
  }
  return sections
}
