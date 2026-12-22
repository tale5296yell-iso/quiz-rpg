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
  readonly fast?: boolean
}

// 仲間は最大3匹。1匹・2匹で終わったら、その匹数のぶんだけ時間を取る。
// 減動の設定でも数字を読める長さを保つ。技名・弱点を初めて知る知らせは別に読ませる。
// 標準では一撃の輪郭が消えるころに次の技が届く。高速は従来の間隔。
// 最後の一撃と合計のあいだにも間を取り、最後の1匹の数字を読めるようにする。
const STANDARD = {
  normal: { impacts: [340, 860, 1380], durations: [1200, 1900, 2430] },
  weakness: { impacts: [380, 940, 1500], durations: [1300, 2060, 2620] },
  prepared: { impacts: [470, 1090, 1710], durations: [1480, 2280, 2900] },
  totalDelay: 390,
}
const FAST = {
  normal: { impacts: [210, 480, 770], durations: [900, 1250, 1550] },
  weakness: { impacts: [210, 480, 770], durations: [900, 1350, 1650] },
  prepared: { impacts: [350, 690, 1040], durations: [1200, 1600, 1950] },
  totalDelay: 210,
}

export function flightMs(attack: AttackSequence): number {
  return attack.fast ? 200 : 320
}

export function attackSequence(
  event: AttackEvent,
  initialHp: number,
  ctx: GameContext,
  fast = false,
): AttackSequence | null {
  const pace = fast ? FAST : STANDARD
  const timing =
    event.kind !== 'normal' ? pace.prepared : event.weakness ? pace.weakness : pace.normal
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
    fast,
    totalMs: last.impactMs + pace.totalDelay,
    durationMs: at(timing.durations, hits.length - 1),
  }
}
