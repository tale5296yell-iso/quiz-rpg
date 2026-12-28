import type { CompanionCard, CompanionsView } from './companionsView.ts'

type Group = { label: string; cards: CompanionCard[] }
export type RosterPage = {
  readonly label: string
  readonly start: number
  readonly count: number
  readonly cards: readonly CompanionCard[]
}

/** 画面に収まる行数で区切る。控えのカードは最低でも56pxを確保する。 */
export function rosterRows(height: number, skills: boolean, legacy = false) {
  if (!skills) return height < 236 ? 2 : 3
  return Math.max(2, Math.min(5, Math.floor((height + 6) / (legacy ? 86 : 63))))
}

/** 編成は検索・並べ替えの外に固定。控えはエリアとレベル帯の境目で改ページする。 */
export function companionRoster(
  view: CompanionsView,
  party: readonly string[],
  ids: ReadonlySet<string> | null,
  level: boolean,
  skills: boolean,
  rows = skills ? 5 : 3,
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
  const pages: RosterPage[] = []
  const jumps: { label: string; page: number }[] = []
  const size = (skills ? 2 : 3) * Math.max(1, rows)
  for (const { label, cards } of sorted) {
    jumps.push({ label, page: pages.length })
    for (let start = 0; start < cards.length; start += size) {
      pages.push({ label, start, count: cards.length, cards: cards.slice(start, start + size) })
    }
  }
  return { team, pages, jumps }
}

/** 各順序で最後に開いた仲間を目印にすると、表示密度が変わっても見失わない。 */
export function rosterPosition(pages: readonly RosterPage[], id: string | undefined) {
  return id
    ? Math.max(
        0,
        pages.findIndex((p) => p.cards.some((c) => c.id === id)),
      )
    : 0
}

export function swipePage(dx: number, dy: number) {
  if (Math.abs(dx) < 48 || Math.abs(dx) < 1.5 * Math.abs(dy)) return 0
  return dx < 0 ? 1 : -1
}
