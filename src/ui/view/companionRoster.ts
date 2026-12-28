import type { CompanionCard, CompanionsView } from './companionsView.ts'

type Group = { label: string; cards: CompanionCard[] }

/** 編成は固定。控えはエリアまたはレベル帯ごとに一つの一覧にする。 */
export function companionRoster(
  view: CompanionsView,
  party: readonly string[],
  ids: ReadonlySet<string> | null,
  level: boolean,
) {
  const team: CompanionCard[] = []
  const groups = new Map<string, Group>()
  for (const { area, cards } of view.groups) {
    for (const card of cards) {
      if (card.inParty) {
        team.push(card)
        continue
      }
      if (ids && !ids.has(card.id)) continue
      const band = Math.floor((card.level - 1) / 5) * 5 + 1
      const key = ids ? 'results' : level ? String(band) : area.id
      const label = level ? `Lv${band}〜${band + 4}` : area.name
      const group = groups.get(key) ?? { label, cards: [] }
      group.cards.push(card)
      groups.set(key, group)
    }
  }
  team.sort((a, b) => party.indexOf(a.id) - party.indexOf(b.id))
  const sorted = [...groups.values()]
  if (level) {
    for (const g of sorted) g.cards.sort((a, b) => b.level - a.level)
    sorted.sort((a, b) => (b.cards[0]?.level ?? 0) - (a.cards[0]?.level ?? 0))
  }
  return { team, groups: sorted }
}
