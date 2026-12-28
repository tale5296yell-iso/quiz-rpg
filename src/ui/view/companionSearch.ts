// 仲間一覧と編成で共通の検索。各画面が並べた、仲間になった子だけを対象にする。
import { parseFurigana } from '../../data/furigana.ts'
import type { Area } from '../../data/schema.ts'
import type { AllyArt } from '../../game/balance.ts'
import type { GameContext } from '../../game/context.ts'
import { allyArt } from '../../game/party.ts'
import { areaMonsterIds, areaRareIds, isRareMonster } from '../../game/stages.ts'
import type { CompanionSkillId, GenreId } from '../../game/types.ts'

export type SearchItem = {
  readonly id: string
  readonly legacySkill?: boolean
  readonly skillName: string
  readonly evolved: boolean
}

export type SearchEntry = {
  readonly id: string
  readonly skill: string
  readonly area: string
  readonly genre: GenreId
  readonly kind: 'normal' | 'rare' | 'boss'
  readonly evolved: boolean
  readonly roles: readonly number[]
  readonly recovery: 'heal' | 'revive' | null
  readonly keys: readonly string[]
}

export type SearchFilter = {
  q: string
  roles: number[]
  skill: string
  genre: string
  area: string
  kind: string
  evo: string
}

export function emptyFilter(): SearchFilter {
  return { q: '', roles: [], skill: '', genre: '', area: '', kind: '', evo: '' }
}

type ArtName = AllyArt['n']
const LEGACY: Record<CompanionSkillId, ArtName> = {
  double: '2倍',
  starUp: '星上げ',
  favoriteCall: '得意呼び',
  quickRead: '早読み',
  cover: 'かばう',
  persistDouble: '何度でも',
  honki: '本気',
  waveWall: '波の壁',
  surpriseBox: 'びっくり箱',
  tailwind: '追い風',
  iceHeart: '氷の心',
  shadowHide: '闇隠れ',
  guardCircle: '守りの輪',
  favoriteStar: '満ち潮',
  resetAllies: '知恵の教え',
  harvest: '実りの歌',
  chain: '連携',
  cheer: '応援',
  endure: '踏ん張り',
  hearth: '囲炉裏端',
  oonigiwai: '大にぎわい',
  resetSpells: '直し屋',
  starRead: '星読み',
  steadyDouble: '負けない2倍',
  revive: '起こす',
  openBook: '開く本',
  shards: 'かけら集め',
  expUp: '経験アップ',
}
const HEAL: readonly ArtName[] = ['湯けむり', '傘のしずく']
const REVIVE: readonly ArtName[] = ['起こす', '囲炉裏端']

// 画面の順に攻撃、守り、回復・復活、スキル短縮、出題変更、経験値・かけら。
// 同じ型でも技ごとに効果が違う。複数の効果を持つ技はそれぞれから探せる。
const ROLES: readonly (readonly ArtName[])[] = [
  [
    '2倍',
    '何度でも',
    '負けない2倍',
    '本気',
    '先駆け',
    '追い打ち',
    '実りの歌',
    '大にぎわい',
    '遠吠え',
    '連携',
    '引き比べ',
    '星上げ',
    '星読み',
    '星火',
    '星拾い',
    '星の守り',
    'びっくり箱',
  ],
  [
    '星の守り',
    'かばう',
    '受け流し',
    '波の壁',
    '守りの輪',
    '大きな傘',
    '踏ん張り',
    '雪の砦',
    '氷の心',
    '闇隠れ',
  ],
  [...HEAL, ...REVIVE],
  [
    '早読み',
    '直し屋',
    '傘のしずく',
    '聞き耳',
    '応援',
    'もう一押し',
    '知恵の教え',
    '追い風',
    '湯けむり',
    'びっくり箱',
  ],
  ['得意呼び', '満ち潮', '道しるべ', '小さな扉', '開く本'],
  ['かけら集め', '経験アップ', '巣立ち', '流れ星'],
]

function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[・\s]/g, '')
}

function searchKeys(text: string): string[] {
  const parsed = parseFurigana(text)
  if (!parsed.ok) return [normalize(text)]
  const name = parsed.segs.map((s) => ('base' in s ? s.base : s.t)).join('')
  const reading = normalize(parsed.segs.map((s) => ('ruby' in s ? s.ruby : s.t)).join(''))
  // 「2倍」は数字のままでも、「にば」までの入力でも見つかるようにする。
  const keys = [normalize(name), reading]
  if (reading.includes('2ばい')) keys.push(reading.replace('2ばい', 'にばい'))
  return keys
}

export function searchEntries(items: readonly SearchItem[], ctx: GameContext): SearchEntry[] {
  // 仲間一覧と同じく、複数のエリアにいる子は最初のエリアに置く。
  const home = new Map<string, Area>()
  for (const area of ctx.content.areas) {
    for (const id of [...areaMonsterIds(area), ...areaRareIds(area)]) {
      if (!home.has(id)) home.set(id, area)
    }
  }
  const entries: SearchEntry[] = []
  for (const { id, skillName, evolved, legacySkill } of items) {
    const monster = ctx.index.monsterById.get(id)
    const area = home.get(id)
    if (!monster || !area) continue
    const art = allyArt(id, evolved, ctx.balance, monster.skill)
    // 移行前のステージを中断中なら、カードと同じ旧スキルで分類する。
    const name = legacySkill ? LEGACY[monster.skill] : art?.n
    const roles = name ? ROLES.flatMap((names, i) => (names.includes(name) ? [i] : [])) : []
    entries.push({
      id,
      skill: skillName,
      area: area.name,
      genre: monster.favorite,
      kind: area.bossId === id ? 'boss' : isRareMonster(area, id) ? 'rare' : 'normal',
      evolved,
      roles,
      recovery:
        name && HEAL.includes(name) ? 'heal' : name && REVIVE.includes(name) ? 'revive' : null,
      keys: [...searchKeys(monster.name), ...searchKeys(skillName)],
    })
  }
  return entries
}

/** 役割同士はどれか一つ、それ以外の条件はすべてを満たす。 */
export function matches(entry: SearchEntry, filter: SearchFilter): boolean {
  const { q, roles, skill, genre, area, kind, evo } = filter
  if (roles.length && !roles.some((role) => entry.roles.includes(role))) return false
  if (skill && skill !== entry.skill && skill !== entry.recovery) return false
  if (genre && genre !== entry.genre) return false
  if (area && area !== entry.area) return false
  if (kind && kind !== entry.kind) return false
  if (evo && evo !== (entry.evolved ? 'after' : 'before')) return false
  if (!q) return true
  const query = normalize(q)
  return entry.keys.some((key) => key.includes(query))
}
