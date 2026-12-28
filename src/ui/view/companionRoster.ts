import { say } from '../../text/entry.ts'
import { COMPANIONS } from '../../text/screens.ts'
import type { CompanionCard, CompanionsView } from './companionsView.ts'

type Group = { label: string; cards: CompanionCard[] }

/** 編成を固定し、控えを並べてから指定範囲と検索条件の両方で絞る。 */
export function companionRoster(
  view: CompanionsView,
  party: readonly string[],
  ids: ReadonlySet<string> | null,
  level: boolean,
  selected?: string,
) {
  const team: CompanionCard[] = []
  const groups = new Map<string, Group>()
  for (const { area, cards } of view.groups) {
    for (const card of cards) {
      if (card.inParty) {
        team.push(card)
        continue
      }
      const band = Math.floor((card.level - 1) / 5) * 5 + 1
      const key = level ? String(band) : area.id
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
  const all = {
    label: say(level ? COMPANIONS.allLevels : COMPANIONS.allAreas),
    cards: sorted.flatMap((g) => g.cards),
  }
  const range = sorted.find((g) => g.label === selected) ?? all
  const cards = ids ? range.cards.filter((card) => ids.has(card.id)) : range.cards
  // 編成中の子はどの範囲でも上部に残し、検索件数でも同じ扱いにする。
  const scope = range === all ? undefined : new Set([...team, ...range.cards].map((c) => c.id))
  const count = cards.length + team.filter((c) => !ids || ids.has(c.id)).length
  return { team, groups: [all, ...sorted], range, cards, scope, count }
}
