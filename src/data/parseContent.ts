// コンテンツの生の値を検証し、型の付いた Content を作る純粋関数（design.md 9.2）。
// Vite にも fs にも依存しない。読み込み口は src/data/load.ts（画面）と scripts/validate-content.ts（検証）。

import type { Balance } from '../game/balance.ts'
import { defeatExp } from '../game/growth.ts'
import { areaRareIds, areaTrainingIds, areaZakoIds } from '../game/stages.ts'
import {
  DIFFICULTIES,
  type Difficulty,
  GENERATED_GENRE_IDS,
  GENRE_IDS,
  type GenreId,
  HANDMADE_GENRE_IDS,
  type HandmadeGenreId,
  PARTY_SIZE_MAX,
  PLAYABLE_GENRE_IDS,
  type StarCounts,
  type Stars,
} from '../game/types.ts'
import { checkQuestion, normalizeForCompare, plainLength } from './checkQuestion.ts'
import { findBareKanji, parseFurigana } from './furigana.ts'
import {
  type Area,
  AreasFileSchema,
  type ArtCatalog,
  ArtCatalogSchema,
  type Content,
  EMPTY_ART_CATALOG,
  type Monster,
  MonstersFileSchema,
  type Question,
  QuestionFileSchema,
  RetiredIdsSchema,
} from './schema.ts'

export type Issue = {
  readonly level: 'error' | 'warning'
  /** どこの問題か（ファイル名と ID など） */
  readonly where: string
  readonly message: string
}

export type RawContent = {
  /** キーはジャンル（genreFromFileName でファイル名から作る）、値は JSON の中身 */
  readonly questionFiles: Readonly<Record<string, unknown>>
  readonly monsters: unknown
  readonly areas: unknown
  readonly retiredIds: unknown
  /** 絵の表示のデータ（art.json）。なければ空（絵文字だけで遊ぶ） */
  readonly art?: unknown
}

export type GenreCoverage = { readonly genre: HandmadeGenreId; readonly counts: StarCounts }

export type ParseContentResult = {
  /** エラーが1件でもあれば null */
  readonly content: Content | null
  readonly issues: readonly Issue[]
  /** 手作業のジャンルごとの、★ごとの問題数（HANDMADE_GENRE_IDS の順） */
  readonly coverage: readonly GenreCoverage[]
  /** 遊べる状態かどうかの案内（エラーにも警告にもしない） */
  readonly readiness: readonly string[]
}

/** './questions/ikimono.json' → 'ikimono'（パスの区切りは / と \ のどちらでもよい） */
export function genreFromFileName(path: string): string {
  const name = path.split(/[/\\]/).at(-1) ?? path
  return name.replace(/\.json$/u, '')
}

/** 本番の問題の ID の形（例: ikimono-0001） */
export function questionIdPattern(genre: string): RegExp {
  return new RegExp(`^${genre}-(\\d{4,})$`, 'u')
}

const ALL_GENRES: readonly string[] = GENRE_IDS
const GENERATED: readonly string[] = GENERATED_GENRE_IDS
const HANDMADE: readonly string[] = HANDMADE_GENRE_IDS

function isHandmadeGenre(value: string): value is HandmadeGenreId {
  return HANDMADE.includes(value)
}

function genreOrder(key: string): number {
  const index = ALL_GENRES.indexOf(key)
  return index >= 0 ? index : ALL_GENRES.length
}

/** 手作業のジャンルごとに、★ごとの問題数を数える */
export function countCoverage(questions: readonly Question[]): GenreCoverage[] {
  return HANDMADE_GENRE_IDS.map((genre) => {
    const n = (stars: Stars) =>
      questions.filter((q) => q.genre === genre && q.stars === stars).length
    return { genre, counts: [n(1), n(2), n(3), n(4), n(5)] }
  })
}

type ZodLikeError = {
  readonly issues: readonly { readonly path: readonly PropertyKey[]; readonly message: string }[]
}

function formatPath(path: readonly PropertyKey[]): string {
  return path.map((key) => (typeof key === 'number' ? `[${key}]` : `.${String(key)}`)).join('')
}

export function parseContent(
  raw: RawContent,
  options: { readonly balance: Balance },
): ParseContentResult {
  const { balance } = options
  const issues: Issue[] = []
  const error = (where: string, message: string) => issues.push({ level: 'error', where, message })
  const warning = (where: string, message: string) =>
    issues.push({ level: 'warning', where, message })
  const schemaErrors = (file: string, zodError: ZodLikeError) => {
    for (const issue of zodError.issues) {
      error(`${file}${formatPath(issue.path)}`, issue.message)
    }
  }

  /** ふりがな記法のある文字列（モンスター名など）の検査 */
  const checkNotation = (where: string, value: string) => {
    const parsed = parseFurigana(value)
    if (!parsed.ok) {
      error(where, `ふりがな記法の誤り（${parsed.error.index}文字目）: ${parsed.error.message}`)
      return
    }
    const bare = findBareKanji(parsed.segs)
    if (bare.length > 0) {
      warning(where, `ふりがなのない漢字があります: ${[...new Set(bare)].join('')}`)
    }
  }

  // ── 削除した問題の ID ──
  const retiredParsed = RetiredIdsSchema.safeParse(raw.retiredIds)
  const retiredIds = retiredParsed.success ? retiredParsed.data : []
  if (!retiredParsed.success) schemaErrors('retired-ids.json', retiredParsed.error)
  const retired = new Set(retiredIds)

  // ── 問題（GENRE_IDS の順に並べる。読み込みの順によらず同じ結果にするため） ──
  const questions: Question[] = []
  const seenIds = new Map<string, string>()
  const fileKeys = Object.keys(raw.questionFiles).sort(
    (a, b) => genreOrder(a) - genreOrder(b) || (a < b ? -1 : a > b ? 1 : 0),
  )
  for (const key of fileKeys) {
    const file = `questions/${key}.json`
    if (GENERATED.includes(key)) {
      error(file, `${key} は自動生成のジャンルです。問題のファイルは置きません`)
      continue
    }
    if (!isHandmadeGenre(key)) {
      error(file, `ファイル名がジャンルの ID ではありません（${HANDMADE.join(', ')}）`)
      continue
    }
    const parsed = QuestionFileSchema.safeParse(raw.questionFiles[key])
    if (!parsed.success) {
      schemaErrors(file, parsed.error)
      continue
    }
    const idPattern = questionIdPattern(key)
    const seenTexts = new Map<string, string>()
    for (const q of parsed.data) {
      const where = `${file} ${q.id}`
      if (q.genre !== key) {
        error(where, `genre が ${q.genre} です。ファイルのジャンル（${key}）と一致しません`)
      }
      if (!idPattern.test(q.id)) {
        error(where, `ID は「${key}-0001」の形にします`)
      }
      const earlier = seenIds.get(q.id)
      if (earlier !== undefined) {
        error(where, `ID が重複しています（${earlier} と同じ）`)
      } else {
        seenIds.set(q.id, file)
      }
      if (retired.has(q.id)) {
        error(where, '削除した問題の ID（retired-ids.json）を再利用しています')
      }
      for (const issue of checkQuestion(q, balance)) {
        const at = issue.field === '-' ? where : `${where} ${issue.field}`
        issues.push({ level: issue.level, where: at, message: issue.message })
      }
      const normalized = normalizeForCompare(q.text)
      if (normalized !== null) {
        const same = seenTexts.get(normalized)
        if (same !== undefined) {
          warning(where, `問題文が ${same} と同じです`)
        } else {
          seenTexts.set(normalized, q.id)
        }
      }
      questions.push(q)
    }
  }

  // ── モンスター ──
  const monstersParsed = MonstersFileSchema.safeParse(raw.monsters)
  const monsters: Monster[] = monstersParsed.success ? monstersParsed.data : []
  if (!monstersParsed.success) schemaErrors('monsters.json', monstersParsed.error)
  const monsterById = new Map<string, Monster>()
  for (const m of monsters) {
    const where = `monsters.json ${m.id}`
    if (monsterById.has(m.id)) {
      error(where, 'モンスターの ID が重複しています')
    } else {
      monsterById.set(m.id, m)
    }
    // 得意は弱点と別のジャンル（敵のときと仲間のときで話が合わなくなる。M19 の D3）
    if (m.favorite === m.weakness) {
      error(where, `得意（${m.favorite}）が弱点と同じです`)
    }
    checkNotation(`${where} name`, m.name)
    checkNotation(`${where} description`, m.description)
    const descriptionLength = plainLength(m.description)
    if (
      descriptionLength !== null &&
      descriptionLength > balance.contentLimits.monsterDescription
    ) {
      warning(
        `${where} description`,
        `説明文が長すぎます（${descriptionLength}文字。目安は${balance.contentLimits.monsterDescription}文字まで）`,
      )
    }
  }

  // ── エリア ──
  const areasParsed = AreasFileSchema.safeParse(raw.areas)
  const areas: Area[] = areasParsed.success ? areasParsed.data : []
  if (!areasParsed.success) schemaErrors('areas.json', areasParsed.error)
  const areaIds = new Set<string>()
  const orders = new Set<number>()
  for (const area of areas) {
    const where = `areas.json ${area.id}`
    if (areaIds.has(area.id)) error(where, 'エリアの ID が重複しています')
    areaIds.add(area.id)
    if (orders.has(area.order)) error(where, `order ${area.order} が重複しています`)
    orders.add(area.order)
    checkNotation(`${where} name`, area.name)
  }

  if (monstersParsed.success && areasParsed.success) {
    checkAreas(areas, monsterById, balance, { error, warning })
  }

  // ── 絵の表示のデータ（art.json。M8 の D3） ──
  const artParsed =
    raw.art === undefined
      ? { success: true as const, data: EMPTY_ART_CATALOG }
      : ArtCatalogSchema.safeParse(raw.art)
  const art = artParsed.success ? artParsed.data : EMPTY_ART_CATALOG
  if (!artParsed.success) schemaErrors('art.json', artParsed.error)
  checkArt(monsters, areas, art, { error, warning })

  // ── 準備状況 ──
  const readiness = computeReadiness(areas, monsterById, questions, balance)

  const hasError = issues.some((issue) => issue.level === 'error')
  const content: Content | null = hasError ? null : { questions, monsters, areas, retiredIds, art }
  return { content, issues, coverage: countCoverage(questions), readiness }
}

type Report = {
  readonly error: (where: string, message: string) => void
  readonly warning: (where: string, message: string) => void
}

/** モンスター・エリアから art.json への参照（M8 の D3） */
function checkArt(
  monsters: readonly Monster[],
  areas: readonly Area[],
  art: ArtCatalog,
  { error, warning }: Report,
): void {
  const usedSets = new Set<string>()
  for (const m of monsters) {
    const image = m.art.image
    if (image === undefined) continue
    usedSets.add(image)
    if (art.monsters[image] === undefined) {
      error(`monsters.json ${m.id} art.image`, `絵の組 ${image} が art.json にありません`)
    }
  }
  const usedBackdrops = new Set<string>()
  for (const area of areas) {
    const where = `areas.json ${area.id} art`
    const refs: [string, 'battle' | 'field' | 'sheet'][] = [
      ...(area.art?.battle !== undefined
        ? [[area.art.battle, 'battle'] as [string, 'battle']]
        : []),
      ...(area.art?.boss !== undefined ? [[area.art.boss, 'battle'] as [string, 'battle']] : []),
      ...area.stages.flatMap((stage): [string, 'field'][] =>
        (stage.fields ?? []).map((name): [string, 'field'] => [name, 'field']),
      ),
      ...(area.art?.sheet !== undefined ? [[area.art.sheet, 'sheet'] as [string, 'sheet']] : []),
    ]
    for (const [name, kind] of refs) {
      usedBackdrops.add(name)
      const backdrop = art.backdrops[name]
      if (backdrop === undefined) {
        error(where, `背景 ${name} が art.json にありません`)
      } else if (backdrop.kind !== kind) {
        error(
          where,
          `背景 ${name} は ${backdrop.kind} の背景です（ここには ${kind} の背景を書きます）`,
        )
      }
    }
  }
  for (const name of Object.keys(art.monsters)) {
    if (!usedSets.has(name))
      warning(`art.json monsters.${name}`, 'どのモンスターも使っていない絵の組です')
  }
  // タイトルの絵（M10 の D7）：エリアからは使わない
  const titles = Object.entries(art.backdrops).filter(([, b]) => b.kind === 'title')
  if (titles.length > 1) error('art.json backdrops', 'タイトルの絵は1つだけ置きます')
  for (const [name] of titles) usedBackdrops.add(name)
  const logos = Object.entries(art.backdrops).filter(([, b]) => b.kind === 'logo')
  if (logos.length > 1) error('art.json backdrops', 'ロゴは1つだけ置きます')
  for (const [name] of logos) usedBackdrops.add(name)
  // 呼び笛の絵（M20 の K7）：名前は whistle に決めてある（画面が名前で引く）
  for (const [name, b] of Object.entries(art.backdrops)) {
    if (b.kind !== 'whistle') continue
    if (name !== 'whistle')
      error(`art.json backdrops.${name}`, '呼び笛の絵の名前は whistle にします')
    usedBackdrops.add(name)
  }
  // 地図（M10 の D1）：多くても1つ。実在のエリアはすべて入り口があり、order の順に並ぶ。なし（fixtures）は許す
  const maps = Object.entries(art.backdrops).filter(([, b]) => b.kind === 'map')
  if (maps.length > 1)
    error('art.json backdrops', `地図は1つだけ置きます（${maps.map(([n]) => n).join('・')}）`)
  for (const [name, backdrop] of maps) {
    usedBackdrops.add(name)
    if (backdrop.kind !== 'map') continue
    const where = `art.json backdrops.${name}.spots`
    const index = new Map(backdrop.spots.map((spot, i) => [spot.area, i]))
    const sorted = [...areas].sort((a, b) => a.order - b.order)
    let last = -1
    for (const area of sorted) {
      const i = index.get(area.id)
      if (i === undefined) {
        error(where, `エリア ${area.id} の入り口がありません`)
        continue
      }
      if (i < last) error(where, `エリア ${area.id} の入り口が order の順に並んでいません`)
      last = Math.max(last, i)
    }
    // タイル（M14 の D2）：どれも mapTile の背景。入り口と道の点のタイルは範囲の中。道は入り口の数 − 1 本
    const tileCount = backdrop.tiles.length
    for (const [t, tile] of backdrop.tiles.entries()) {
      usedBackdrops.add(tile)
      const found = art.backdrops[tile]
      if (found === undefined)
        error(`art.json backdrops.${name}.tiles[${t}]`, `背景 ${tile} がありません`)
      else if (found.kind !== 'mapTile')
        error(
          `art.json backdrops.${name}.tiles[${t}]`,
          `背景 ${tile} は ${found.kind} の背景です（mapTile を書きます）`,
        )
    }
    const outOfTiles = (tile: number) => tile >= tileCount
    const tileError = (at: string, tile: number) =>
      error(at, `tile ${tile} がタイルの範囲（0〜${tileCount - 1}）の外です`)
    for (const [i, spot] of backdrop.spots.entries()) {
      if (outOfTiles(spot.tile)) tileError(`${where}[${i}]`, spot.tile)
      for (const [j, p] of (spot.critters ?? []).entries())
        if (outOfTiles(p.tile)) tileError(`${where}[${i}].critters[${j}]`, p.tile)
    }
    for (const [i, spot] of backdrop.spots.entries()) {
      if (spot.emblem === undefined) continue
      usedBackdrops.add(spot.emblem)
      const found = art.backdrops[spot.emblem]
      if (found === undefined)
        error(`art.json backdrops.${name}.spots[${i}].emblem`, `背景 ${spot.emblem} がありません`)
      else if (found.kind !== 'mapEmblem')
        error(
          `art.json backdrops.${name}.spots[${i}].emblem`,
          `背景 ${spot.emblem} は ${found.kind} の背景です（mapEmblem を書きます）`,
        )
    }
    if (backdrop.lock !== undefined) {
      usedBackdrops.add(backdrop.lock)
      const found = art.backdrops[backdrop.lock]
      if (found === undefined)
        error(`art.json backdrops.${name}.lock`, `背景 ${backdrop.lock} がありません`)
      else if (found.kind !== 'mapEmblem')
        error(
          `art.json backdrops.${name}.lock`,
          `背景 ${backdrop.lock} は ${found.kind} の背景です（mapEmblem を書きます）`,
        )
    }
    for (const [i, cloud] of (backdrop.clouds ?? []).entries()) {
      usedBackdrops.add(cloud)
      const found = art.backdrops[cloud]
      if (found === undefined)
        error(`art.json backdrops.${name}.clouds[${i}]`, `背景 ${cloud} がありません`)
      else if (found.kind !== 'mapCloud')
        error(
          `art.json backdrops.${name}.clouds[${i}]`,
          `背景 ${cloud} は ${found.kind} の背景です（mapCloud を書きます）`,
        )
    }
    for (const [i, a] of (backdrop.ambient ?? []).entries())
      if (outOfTiles(a.tile)) tileError(`art.json backdrops.${name}.ambient[${i}]`, a.tile)
    if (backdrop.road.length !== backdrop.spots.length - 1)
      error(
        `art.json backdrops.${name}.road`,
        `道は入り口の数 − 1（${backdrop.spots.length - 1}）本です（今 ${backdrop.road.length} 本）`,
      )
    for (const [i, segment] of backdrop.road.entries()) {
      for (const [j, point] of segment.entries()) {
        if (point.tile >= tileCount)
          error(
            `art.json backdrops.${name}.road[${i}][${j}]`,
            `tile ${point.tile} がタイルの範囲（0〜${tileCount - 1}）の外です`,
          )
      }
    }
  }
  // 地図のタイルは、どれかの地図から使われる（下の「使っていない背景」の警告で知らせる）
  for (const name of Object.keys(art.backdrops)) {
    if (!usedBackdrops.has(name))
      warning(`art.json backdrops.${name}`, 'どのエリアも使っていない背景です')
  }
}

/** エリアとモンスターの参照の整合性と、弱点の割り当てルール（design.md 4.9・7.1・9.2） */
function checkAreas(
  areas: readonly Area[],
  monsterById: ReadonlyMap<string, Monster>,
  balance: Balance,
  { error, warning }: Report,
): void {
  const appearsIn = new Map<string, string>()
  const used = new Set<string>()

  for (const area of areas) {
    const where = `areas.json ${area.id}`
    const zakoIds = areaZakoIds(area)
    for (const id of [...zakoIds, area.bossId]) {
      if (!monsterById.has(id)) {
        error(where, `モンスター ${id} が monsters.json にありません`)
      }
      const other = appearsIn.get(id)
      if (other !== undefined && other !== area.id) {
        error(where, `モンスター ${id} が、エリア ${other} にも出ます`)
      }
      appearsIn.set(id, area.id)
      used.add(id)
    }
    for (const id of area.hiddenMonsterIds ?? []) {
      if (!monsterById.has(id)) error(where, `隠しモンスター ${id} が monsters.json にありません`)
      used.add(id)
    }
    if (zakoIds.includes(area.bossId)) {
      error(where, `ボス ${area.bossId} が、ザコ（ステージの monsterIds）にも入っています`)
    }
    // ステージ（M13 の D1）：ザコの種類が足りなければ警告（ロジックは重複を許す）
    area.stages.forEach((stage, i) => {
      if (stage.monsterIds.length < stage.zakoCount) {
        warning(
          `${where} stages[${i}]`,
          `ザコ ${stage.zakoCount} 体に対して、出るザコが ${stage.monsterIds.length} 種です（同じザコが重なります）`,
        )
      }
    })
    if (area.tutorialMonsterId !== undefined) {
      const tutorial = monsterById.get(area.tutorialMonsterId)
      if (!(area.stages[0]?.monsterIds ?? []).includes(area.tutorialMonsterId)) {
        error(
          where,
          `チュートリアルのザコ ${area.tutorialMonsterId} が、ステージ1の monsterIds にありません`,
        )
      } else if (tutorial !== undefined && !area.theme.includes(tutorial.weakness)) {
        error(
          where,
          `チュートリアルのザコ ${tutorial.id} の弱点（${tutorial.weakness}）が、エリアのテーマではありません`,
        )
      }
    }

    // 弱点の割り当てルール（4.9）
    const zako = zakoIds.flatMap((id) => monsterById.get(id) ?? [])
    const theme: readonly GenreId[] = area.theme
    const themeCount = zako.filter((m) => theme.includes(m.weakness)).length
    const ratio = zako.length === 0 ? 0 : themeCount / zako.length
    const { min, max } = balance.contentRules.themeWeaknessRatio
    if (theme.length > 0 && (ratio < min || ratio > max)) {
      warning(
        where,
        `テーマを弱点にするザコが ${themeCount}/${zako.length} です（目安は ${Math.round(min * 100)}〜${Math.round(max * 100)}%）`,
      )
    }
    const boss = monsterById.get(area.bossId)
    if (boss !== undefined && theme.includes(boss.weakness)) {
      warning(where, `ボス ${boss.id} の弱点（${boss.weakness}）が、テーマのジャンルです`)
    }
    // 7.1（M15 の D5・M19 の D5・N17）：つれている仲間（最大 PARTY_SIZE_MAX 匹。ふつう の型）が1つずつレベルを上げると、
    // ボスに耐えられる回数が1回以上増える（3匹で受けるので、3匹ぶんの HP の伸びと比べる。N17 で敵の攻撃力を上げた）。
    // 難易度の倍率は、選んだ人の歯ごたえなので入れない（のんびり＝倍率1 の攻撃力で確かめる）
    if (boss !== undefined) {
      const growth = balance.party.hpTypes.normal.perLevel * PARTY_SIZE_MAX
      if (boss.attack > growth) {
        warning(
          where,
          `ボス ${boss.id} の攻撃力（${boss.attack}）が、ふつう の仲間 ${PARTY_SIZE_MAX}匹の レベルアップ時の最大HPの増加（${growth}）を越えています（design.md 7.1）`,
        )
      }
    }
    const others = zako.filter((m) => !theme.includes(m.weakness))
    const counts = new Map<GenreId, number>()
    for (const m of others) counts.set(m.weakness, (counts.get(m.weakness) ?? 0) + 1)
    const allowed = Math.ceil(others.length / (PLAYABLE_GENRE_IDS.length - theme.length))
    for (const [genre, count] of counts) {
      if (count > allowed) {
        warning(where, `テーマ以外のザコの弱点が ${genre} に ${count} 種かたよっています`)
      }
    }
  }

  // レアモンスター（M16 の D3）：どのエリアのザコ・ボスでもなく、ほかのエリアのレアでもない
  const rareIn = new Map<string, string>()
  for (const area of areas) {
    const id = area.rareMonsterId
    if (id === undefined) continue
    const where = `areas.json ${area.id}`
    if (!monsterById.has(id)) error(where, `レアモンスター ${id} が monsters.json にありません`)
    const asNormal = appearsIn.get(id)
    if (asNormal !== undefined)
      error(where, `レアモンスター ${id} が、エリア ${asNormal} のザコかボスにもなっています`)
    const other = rareIn.get(id)
    if (other !== undefined)
      error(where, `レアモンスター ${id} が、エリア ${other} のレアにもなっています`)
    if ((area.hiddenMonsterIds ?? []).includes(id))
      error(where, `レアモンスター ${id} が、隠しモンスターにも入っています`)
    rareIn.set(id, area.id)
    used.add(id)
  }

  // 修行の子（M21 の D1）：ザコ・ボス・レア・隠し・ほかのエリアの修行の子と重ならない。
  // 弱点と得意は姿（baseId）ごとに1組で、全エリア共通（同じ種類の敵は最初から弱点が見える。design.md 4.9）
  const trainingIn = new Map<string, string>()
  const formOf = new Map<string, Monster>()
  for (const area of areas) {
    const where = `areas.json ${area.id}`
    const forms: Monster[] = []
    for (const id of areaTrainingIds(area)) {
      const m = monsterById.get(id)
      if (m === undefined) error(where, `修行の子 ${id} が monsters.json にありません`)
      else forms.push(m)
      if (appearsIn.has(id) || rareIn.has(id) || (area.hiddenMonsterIds ?? []).includes(id))
        error(where, `修行の子 ${id} が、ザコ・ボス・レア・隠しモンスターにもなっています`)
      const other = trainingIn.get(id)
      if (other !== undefined)
        error(where, `修行の子 ${id} が、エリア ${other} の修行の子にもなっています`)
      trainingIn.set(id, area.id)
      used.add(id)
    }
    for (const m of forms) {
      const first = formOf.get(m.baseId)
      if (first === undefined) formOf.set(m.baseId, m)
      else if (first.weakness !== m.weakness || first.favorite !== m.favorite)
        error(where, `修行の子 ${m.id} の弱点・得意が、同じ姿の ${first.id} と違います`)
    }
    if (new Set(forms.map((m) => m.weakness)).size !== forms.length)
      warning(where, '修行の子の弱点が、姿どうしで重なっています')
    const rare = area.rareMonsterId === undefined ? undefined : monsterById.get(area.rareMonsterId)
    const exps = [...forms.map((m) => m.exp), ...(rare ? [defeatExp(rare, area, balance)] : [])]
    if (exps.some((exp, i) => i > 0 && exp <= (exps[i - 1] ?? 0)))
      warning(
        where,
        `修行の子の経験値が、1段目 ＜ 2段目 ＜ 3段目 ＜ レア の順ではありません（${exps.join('・')}）`,
      )
  }

  // ためる攻撃はボスと、ランクが bossCharge.zakoFromRank 以上のエリアのザコだけ（M15 の D2、M28 の Q4）。
  // レア・修行の子には付けない
  const bossIds = new Set(areas.map((a) => a.bossId))
  const span = Math.max(1, balance.party.rankAreaSpan)
  const chargeZakoIds = new Set(
    areas
      .filter((a) => Math.ceil(a.order / span) >= balance.bossCharge.zakoFromRank)
      .flatMap((a) => a.stages.flatMap((s) => s.monsterIds)),
  )
  for (const m of monsterById.values()) {
    const nameLimit = bossIds.has(m.id)
      ? balance.contentLimits.bossName
      : balance.contentLimits.monsterName
    const nameLength = plainLength(m.name)
    if (nameLength !== null && nameLength > nameLimit) {
      warning(
        `monsters.json ${m.id} name`,
        `名前が長すぎます（${nameLength}文字。目安は${nameLimit}文字まで）`,
      )
    }
    if (m.charge === true && !bossIds.has(m.id) && !chargeZakoIds.has(m.id))
      error(
        `monsters.json ${m.id}`,
        `${m.id} に charge があります（ボスと、ランク${balance.bossCharge.zakoFromRank}から先のエリアのザコだけに付けます）`,
      )
  }

  for (const id of monsterById.keys()) {
    if (!used.has(id)) error(`monsters.json ${id}`, 'どのエリアにも出ないモンスターです')
  }
  checkGuides(areas, balance, error)

  // 最初のエリア：チュートリアルと、7.1 の数値の意図
  const first = [...areas].sort((a, b) => a.order - b.order)[0]
  if (first === undefined) return
  const where = `areas.json ${first.id}`
  if (first.tutorialMonsterId === undefined) {
    error(where, '最初のエリアには tutorialMonsterId が必要です')
  }
  const zakoExp = (first.stages[0]?.monsterIds ?? []).flatMap(
    (id) => monsterById.get(id)?.exp ?? [],
  )
  const lv2 = balance.expTable[1]
  if (zakoExp.length > 0 && lv2 !== undefined && lv2 > Math.min(...zakoExp) * 2) {
    warning(
      where,
      `Lv2 の必要経験値（${lv2}）が、ザコの最低経験値の2倍（${Math.min(...zakoExp) * 2}）を超えています（design.md 7.1）`,
    )
  }
}

/**
 * 目安 Lv（M25 の D6）：値があるときだけ、1〜Lv の上限（expTable の長さ）か、
 * 地図の順（エリアの order → ステージの順）で奥のステージほど下がらないか（難易度ごと。値の無いステージは飛ばす）
 */
function checkGuides(
  areas: readonly Area[],
  balance: Balance,
  error: (where: string, message: string) => void,
): void {
  const maxLevel = balance.expTable.length
  const last: Partial<Record<Difficulty, { readonly level: number; readonly where: string }>> = {}
  for (const area of [...areas].sort((a, b) => a.order - b.order)) {
    area.stages.forEach((stage, i) => {
      const guide = stage.guide
      if (guide === undefined) return
      const where = `areas.json ${area.id} stages[${i}].guide`
      for (const difficulty of DIFFICULTIES) {
        const level = guide[difficulty]
        if (level < 1 || level > maxLevel) {
          error(where, `${difficulty} の目安 Lv ${level} は 1〜${maxLevel} の外です`)
        }
        const before = last[difficulty]
        if (before !== undefined && level < before.level) {
          error(
            where,
            `${difficulty} の目安 Lv ${level} が、手前の ${before.where}（${before.level}）より下がっています`,
          )
        }
        last[difficulty] = { level, where: `${area.id} stages[${i}]` }
      }
    })
  }
}

/** 遊べる状態かどうか（弱点のジャンルに問題があるか、チュートリアルの1問目が出せるか） */
function computeReadiness(
  areas: readonly Area[],
  monsterById: ReadonlyMap<string, Monster>,
  questions: readonly Question[],
  balance: Balance,
): string[] {
  const messages: string[] = []
  const countByGenre = new Map<GenreId, number>()
  for (const q of questions) countByGenre.set(q.genre, (countByGenre.get(q.genre) ?? 0) + 1)
  const hasQuestions = (genre: GenreId) =>
    GENERATED.includes(genre) || (countByGenre.get(genre) ?? 0) > 0

  for (const area of [...areas].sort((a, b) => a.order - b.order)) {
    const ids = [...areaZakoIds(area), area.bossId, ...areaRareIds(area), ...areaTrainingIds(area)]
    const missing = new Map<GenreId, string[]>()
    for (const id of ids) {
      const m = monsterById.get(id)
      if (m === undefined || hasQuestions(m.weakness)) continue
      missing.set(m.weakness, [...(missing.get(m.weakness) ?? []), m.id])
    }
    for (const genre of GENRE_IDS) {
      const monstersOfGenre = missing.get(genre)
      if (monstersOfGenre !== undefined) {
        messages.push(
          `${area.id}: 弱点のジャンル ${genre} の問題がありません（${monstersOfGenre.join(', ')} の弱点を突けません）`,
        )
      }
    }
    if (area.tutorialMonsterId !== undefined) {
      const tutorial = monsterById.get(area.tutorialMonsterId)
      const stars = balance.tutorial.firstQuestionStars
      if (
        tutorial !== undefined &&
        !GENERATED.includes(tutorial.weakness) &&
        !questions.some((q) => q.genre === tutorial.weakness && q.stars === stars)
      ) {
        messages.push(
          `${area.id}: チュートリアルの1問目（${tutorial.weakness} の★${stars}）の問題がありません`,
        )
      }
    }
  }
  return messages
}
