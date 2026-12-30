// シャッフルは通常の4枚を配った後、1枚のジャンルだけを隠す。中身は押すまで決めない。
import type { BattleState, GenreOption, RunState, Save } from '../data/saveSchema.ts'
import type { Question } from '../data/schema.ts'
import { at } from './array.ts'
import { type GameContext, genreStarsKey, isGeneratedGenre } from './context.ts'
import type { AttackHit } from './damage.ts'
import { activeFavorites } from './party.ts'
import { resolveStars } from './questionPicker.ts'
import { nextFloat, nextInt, pickWeighted, seedRng } from './random.ts'
import { stageNumber, stageOfRun, stageRecordOf } from './stages.ts'

export function visiblePanels(battle: BattleState) {
  return battle.genreOptions.map((o, i) => ({
    ...o,
    genre: i === battle.shuffleIndex ? null : o.genre,
  }))
}

export function ordinaryPanels(battle: BattleState) {
  const { shuffleIndex: _, ...normal } = battle
  return normal
}

function allowed(run: RunState, battle: BattleState, ctx: GameContext) {
  return (
    run.mode === 'stage' &&
    !battle.isBoss &&
    !battle.isTutorial &&
    battle.phase === 'selectGenre' &&
    !battle.rerolled &&
    ctx.balance.starPreview &&
    battle.genreOptions.length === 4
  )
}

function unseen(save: Save, run: RunState) {
  const excluded = new Set([...save.questions.seenIds, ...run.recentQuestionIds])
  return (q: Question) => !excluded.has(q.id) && !save.questions.stats[q.id]?.shown
}

function pools(save: Save, run: RunState, battle: BattleState, ctx: GameContext) {
  const index = battle.shuffleIndex
  const stars = index === undefined ? undefined : battle.genreOptions[index]?.stars
  if (!stars || !allowed(run, battle, ctx)) return []
  const blocked = new Set(visiblePanels(battle).map((o) => o.genre))
  const enemy = ctx.index.monsterById.get(battle.monsterId)
  if (!enemy) return []
  blocked.add(enemy.favorite)
  const fresh = unseen(save, run)
  return ctx.index.availableGenres.flatMap((genre) => {
    if (isGeneratedGenre(genre) || blocked.has(genre)) return []
    const questions = (ctx.index.byGenreStars.get(genreStarsKey(genre, stars)) ?? []).filter(fresh)
    return questions.length ? [{ genre, questions }] : []
  })
}

export function dealPanels(
  save: Save,
  run: RunState,
  source: BattleState,
  rng: number,
  ctx: GameContext,
): BattleState {
  const battle = ordinaryPanels(source)
  if (!allowed(run, battle, ctx)) return battle
  // 通常の抽選を進めない。連続する乱数列と重ならないよう状態を分ける。
  const [roll, next] = nextFloat(seedRng(rng ^ 0x3912be17 ^ battle.questionCount))
  if (roll >= ctx.balance.shuffleChance) return battle
  const monster = ctx.index.monsterById.get(battle.monsterId)
  const area = ctx.index.areaById.get(run.areaId)
  const stage = stageNumber(run)
  if (!monster || !area || stage === null) return battle
  const keep = new Set([...activeFavorites(run.members, ctx), monster.weakness])
  const record = stageRecordOf(save.records[area.id], area, stage)
  stageOfRun(area, run)?.missions.forEach((m, i) => {
    if (
      m.kind === 'genre' &&
      !record?.missions[i] &&
      run.stageAnswers.filter((a) => a.correct && a.genre === m.genre).length < m.count
    )
      keep.add(m.genre)
  })
  const options = battle.genreOptions
  const slots = options.flatMap((o, i) =>
    o.stars &&
    !keep.has(o.genre) &&
    options.some((other, j) => i !== j && (other.stars ?? 6) <= (o.stars ?? 0))
      ? [i]
      : [],
  )
  if (!slots.length) return battle
  const [start] = nextInt(next, 0, slots.length - 1)
  for (let i = 0; i < slots.length; i++) {
    const candidate = { ...battle, shuffleIndex: at(slots, (start + i) % slots.length) }
    if (pools(save, run, candidate, ctx).length >= 2) return candidate
  }
  return battle
}

/** スキルの予告と実行、復帰に共通。別の枠だけを替えても未表示候補を数え直す。 */
export function changedPanels(
  save: Save,
  run: RunState,
  battle: BattleState,
  options: GenreOption[],
  ctx: GameContext,
  replacedIndex?: number,
): BattleState {
  const i = battle.shuffleIndex
  const updated = { ...battle, genreOptions: options }
  if (i === undefined) return updated
  const slot = options[i]
  if (!slot || i === replacedIndex || slot.genre !== battle.genreOptions[i]?.genre)
    return ordinaryPanels(updated)
  if (options.some((o, j) => j !== i && o.genre === slot.genre)) {
    const genre = ctx.index.availableGenres.find((g) => !options.some((o) => o.genre === g))
    if (!genre) return ordinaryPanels(updated)
    updated.genreOptions = options.map((o, j) => (j === i ? { ...o, genre } : o))
  }
  if (pools(save, run, updated, ctx).length >= 2) return updated
  return restorePanels(save, run, updated, ctx)
}

/** 仲間技で新しく作られた札は、元札とたまたま同ジャンルでも通常札に戻す。 */
export function allyPanels(
  save: Save,
  run: RunState,
  battle: BattleState,
  options: GenreOption[],
  ctx: GameContext,
) {
  const i = battle.shuffleIndex
  return changedPanels(
    save,
    run,
    battle,
    options,
    ctx,
    i !== undefined && battle.genreOptions[i] !== options[i] ? i : undefined,
  )
}

export function restorePanels(
  save: Save,
  run: RunState,
  battle: BattleState,
  ctx: GameContext,
): BattleState {
  const i = battle.shuffleIndex
  return {
    ...ordinaryPanels(battle),
    genreOptions: battle.genreOptions.map((o, j) =>
      j !== i || !o.stars
        ? o
        : {
            ...o,
            stars: resolveStars(
              o.genre,
              o.stars,
              save.questions.seenIds,
              run.recentQuestionIds,
              ctx,
              battle.difficulty,
            ),
          },
    ),
  }
}

export function drawShuffle(save: Save, run: RunState, battle: BattleState, ctx: GameContext) {
  const choices = pools(save, run, battle, ctx)
  if (choices.length < 2) return null
  const counts = choices.map(({ genre }) =>
    (ctx.index.byGenre.get(genre) ?? []).reduce(
      (n, q) => n + (save.questions.stats[q.id]?.shown ?? 0),
      0,
    ),
  )
  const median = at(
    [...counts].sort((a, b) => a - b),
    Math.floor((counts.length - 1) / 2),
  )
  const weights = counts.map((n) => (n <= median ? ctx.balance.shuffleLowPlayWeight : 1))
  const [which, next] = pickWeighted(
    seedRng(run.rngState ^ 0x72f246a1 ^ battle.questionCount),
    weights,
  )
  const pool = at(choices, which).questions
  const [id] = nextInt(next, 0, pool.length - 1)
  return at(pool, id)
}

export function shuffleAlternates(save: Save, ctx: GameContext) {
  const run = save.run
  const current = run?.battle?.current
  if (!run || !current?.shuffleBonus) return []
  const q = current.question
  const fresh = unseen(save, run)
  return (ctx.index.byGenreStars.get(genreStarsKey(q.genre, q.stars)) ?? []).filter(
    (o) => o.id !== q.id && fresh(o),
  )
}
export function canKeepShuffleBonus(save: Save, ctx: GameContext) {
  return shuffleAlternates(save, ctx).length > 0
}

export function boostShuffle(
  attack: {
    readonly hits: readonly AttackHit[]
    readonly total: number
  },
  balance: GameContext['balance'],
) {
  let base = 0,
    total = 0
  const hits = attack.hits.map((hit) => {
    base += hit.damage
    const boosted =
      base === 0 ? 0 : Math.max(base + 1, Math.round(base * balance.shuffleMultiplier))
    const damage = boosted - total
    total = boosted
    return { ...hit, damage }
  })
  return { hits, total }
}
