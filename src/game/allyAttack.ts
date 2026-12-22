// 既存の「ため」欄に回数と効果を残す。出題・顔ぶれで変わる量は解答時に確定する。
import type { BattleState, RunState, Save } from '../data/saveSchema.ts'
import type { AllyArt } from './balance.ts'
import type { GameContext } from './context.ts'
import { enemyStats } from './enemy.ts'
import { activeFavorites, activeMembers, allyArt, companionInfo } from './party.ts'
import type { GenreId, PreparedKind } from './types.ts'

export function prepareArt(by: string, art: AllyArt, ctx: GameContext): BattleState['prepared'] {
  const {
    party: { skills },
    allyRules: r,
    starPreview,
  } = ctx.balance
  function make(kind: PreparedKind, power: number, keepOnMiss = false) {
    return { kind, by, power, left: art.turns, keepOnMiss }
  }
  switch (art.n) {
    case '2倍':
    case '負けない2倍':
    case '何度でも':
      return make('double', skills.double.power, art.n !== '2倍')
    case '本気':
      return make('double', skills.honki.power)
    case '星読み':
      return make('starUp', skills.starRead.power)
    case '星上げ':
    case '星の守り':
      return make('starUp', skills.starUp.power)
    case '星拾い':
      return starPreview ? make('starUp', art.amt) : make('plus', r.hiddenPower)
    case '星火':
      return make('plus', starPreview ? r.firePower : r.hiddenPower)
    case '先駆け':
    case '追い打ち':
      return make('plus', art.amt)
    case '遠吠え':
    case '実りの歌':
      return make('plus', art.amt, true)
    case '連携':
    case '引き比べ':
      return make('chain', art.amt + art.extra)
    case '大にぎわい':
      return make('oonigiwai', 1)
    default:
      return null
  }
}

export function turnChainBonus(
  run: RunState,
  battle: BattleState,
  genre: GenreId,
  ctx: GameContext,
): number {
  const p = battle.prepared
  if (p?.kind !== 'chain') return 0
  const matches = activeMembers(run.members).filter(
    (m) => ctx.index.monsterById.get(m.id)?.favorite === genre,
  ).length
  if (!matches) return 0
  const art = run.legacySkills ? null : allyArt(p.by, false, ctx.balance)
  if (art?.n === '引き比べ') return Math.min(p.power, activeFavorites(run.members, ctx).length)
  const extra = art?.n === '連携' ? Math.max(0, p.power - art.amt) : 0
  return Math.min(matches + extra, p.power)
}

export function effectiveArt(save: Save, ctx: GameContext, genre: GenreId, stars: number) {
  const run = save.run,
    battle = run?.battle,
    p = battle?.prepared
  if (!run || !battle || !p) return null
  const art = companionInfo(save, p.by, ctx)?.art
  if (!art) return p
  const rules = ctx.balance.allyRules
  switch (art.n) {
    case '引き比べ':
    case '連携':
      return { ...p, kind: 'plus' as const, power: turnChainBonus(run, battle, genre, ctx) }
    case '先駆け':
    case '追い打ち': {
      const enemy = ctx.index.monsterById.get(battle.monsterId)
      if (!enemy) return p
      const front = battle.enemyHp * 2 > enemyStats(enemy, battle.difficulty, ctx.balance).hp
      return { ...p, power: art.amt + (front === (art.n === '先駆け') ? rules.halfBonus : 0) }
    }
    case '遠吠え':
      return { ...p, power: run.members.some((m) => m.hp === 0) ? rules.howlMax : art.amt }
    case '星火':
      return !ctx.balance.starPreview || stars >= rules.fireStar ? p : null
    case '星拾い':
      return !ctx.balance.starPreview
        ? p
        : stars <= rules.lowStar
          ? { ...p, power: Math.max(0, art.amt - stars) }
          : null
    default:
      return p
  }
}
