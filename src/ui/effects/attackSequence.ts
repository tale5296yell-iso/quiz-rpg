// 1回の正解から出す連撃。とどめより後の仲間は、合計・効果音・読み上げも含めて出さない。
// ここで扱うのは表示用の量だけ。記録した全員分のダメージや、実際に削った HP は変えない。
import type { GameEvent } from '../../data/saveSchema.ts'
import { at } from '../../game/array.ts'
import type { GameContext } from '../../game/context.ts'
import type { AttackStyle } from '../../game/types.ts'

type AttackEvent = Extract<GameEvent, { type: 'playerAttack' }>

export type AttackHit = {
  readonly attacker: string
  readonly attackStyle: AttackStyle
  readonly favorite: boolean
  readonly amount: number
  /** 攻撃を出し始めてから着弾まで（ミリ秒） */
  readonly impactMs: number
  /** この一撃を受けた直後の表示用 HP */
  readonly enemyHp: number
}

export type AttackSequence = {
  readonly combined?: boolean
  readonly breakAfter?: number
  readonly breakReady?: boolean
  readonly burst?: number
  readonly hits: readonly AttackHit[]
  readonly initialHp: number
  readonly total: number
  readonly weakness: boolean
  readonly totalMs: number
  readonly durationMs: number
  readonly fast?: boolean
}

// 仲間は最大3匹。1匹・2匹で終わったら、その匹数のぶんだけ時間を取る。
// 減動の設定でも数字を読める長さを保つ。技名・弱点を初めて知る知らせは別に読ませる。
// 標準では一撃の輪郭が消えるころに次の技が届く。倍速は全ての打点と余韻を同じ比率で縮める。
// 最後の一撃と合計のあいだにも間を取り、最後の1匹の数字を読めるようにする。
const TIMING = {
  normal: { impacts: [340, 860, 1380], durations: [1200, 1900, 2430] },
  weakness: { impacts: [380, 940, 1500], durations: [1300, 2060, 2620] },
  prepared: { impacts: [470, 1090, 1710], durations: [1480, 2280, 2900] },
  totalDelay: 390,
}
// 仲間と敵の攻撃だけを従来より2割長く見せる。倍速は新しい標準のちょうど半分。
export function attackTime(ms: number, fast = false): number {
  return Math.round(ms * (fast ? 0.6 : 1.2))
}

// ぬし戦は3匹の技を続けて見せ、最後の着弾で合計を出す。技と弱点は少し長く残す。
const VOLLEY = {
  normal: { impacts: [340, 550, 760], durations: [1000, 1200, 1400] },
  weakness: { impacts: [380, 680, 980], durations: [1200, 1500, 1800] },
  prepared: { impacts: [470, 820, 1170], durations: [1400, 1750, 2100] },
  totalDelay: 0,
}

export function flightMs(attack: AttackSequence): number {
  return attackTime(320, attack.fast)
}

export function attackSequence(
  event: AttackEvent,
  initialHp: number,
  ctx: GameContext,
  fast = false,
  combined = false,
): AttackSequence | null {
  const times = combined ? VOLLEY : TIMING
  const timing =
    event.kind !== 'normal' ? times.prepared : event.weakness ? times.weakness : times.normal
  const hits: AttackHit[] = []
  let enemyHp = initialHp
  let total = 0
  for (const hit of event.hits) {
    if (enemyHp <= 0) break
    enemyHp = Math.max(event.enemyHpAfter, enemyHp - hit.damage)
    total += hit.damage
    hits.push({
      attacker: hit.by,
      attackStyle: ctx.index.monsterById.get(hit.by)?.attackStyle ?? 'strike',
      favorite: hit.favorite,
      amount: hit.damage,
      impactMs: attackTime(at(timing.impacts, hits.length), fast),
      enemyHp,
    })
  }
  const last = hits.at(-1)
  if (!last) return null
  return {
    hits,
    initialHp,
    combined,
    total,
    weakness: event.weakness,
    fast,
    totalMs: last.impactMs + attackTime(times.totalDelay, fast),
    durationMs: attackTime(at(timing.durations, hits.length - 1), fast),
  }
}
