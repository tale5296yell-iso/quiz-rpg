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
  readonly hits: readonly AttackHit[]
  readonly initialHp: number
  readonly total: number
  readonly weakness: boolean
  readonly totalMs: number
  readonly durationMs: number
}

// 仲間は最大3匹。1匹・2匹で終わったら、その匹数のぶんだけ時間を取る。
// 減動の設定でも数字を読める長さを保つ。技名・弱点を初めて知る知らせは別に読ませる。
const NORMAL = { impacts: [210, 480, 770], durations: [900, 1250, 1550] }
const WEAKNESS = { impacts: NORMAL.impacts, durations: [900, 1350, 1650] }
const PREPARED = { impacts: [350, 690, 1040], durations: [1200, 1600, 1950] }
const TOTAL_DELAY_MS = 210

export function attackSequence(
  event: AttackEvent,
  initialHp: number,
  ctx: GameContext,
): AttackSequence | null {
  const timing = event.kind !== 'normal' ? PREPARED : event.weakness ? WEAKNESS : NORMAL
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
      impactMs: at(timing.impacts, hits.length),
      enemyHp,
    })
  }
  const last = hits.at(-1)
  if (!last) return null
  return {
    hits,
    initialHp,
    total,
    weakness: event.weakness,
    totalMs: last.impactMs + TOTAL_DELAY_MS,
    durationMs: at(timing.durations, hits.length - 1),
  }
}
