// 結果表示・決着の後の「次の札」（M19、いその案 2026-12-11）。
// メッセージの窓の高さは ほかの場面とそろえ、4択の段に1枚の大きな札を出して、押した後に起きることを先に見せる。
// 札を押しても、窓を押しても次へ進む。ここは札の色・見出し・一言を決めるだけ（表示は screens/battle/NextCard.tsx）。

import type { BattlePhase } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'

/** 札の色：倒した＝金、敵の番＝赤、次へ進む＝青 */
export type NextCardTone = 'win' | 'enemy' | 'go'

export type NextCardView = {
  readonly tone: NextCardTone
  /** 押した後に起きること */
  readonly title: string
  /** 添える一言（敵の攻撃の予告・ボスまでの残り） */
  readonly sub: string | null
  /** 右下の ▼ の横の文言 */
  readonly label: string
}

export type NextCardInput = {
  readonly phase: BattlePhase
  /** 結果表示で、とどめの一撃だったか */
  readonly defeated: boolean
  /** 敵の名前（ふりがな記法） */
  readonly monster: string
  /** 次の敵の番の攻撃の予告 */
  readonly incoming: 'sweep' | 'charge' | null
  /** 倒した後のまとめの［次へ］（outcomeView の nextPrompt） */
  readonly prompt: { readonly label: string; readonly info: string | null }
}

/** 結果表示・決着の後でなければ null */
export function nextCard(input: NextCardInput): NextCardView | null {
  const label = say(BATTLE.next)
  if (input.phase === 'result') {
    if (input.defeated) {
      return {
        tone: 'win',
        title: say(BATTLE.defeated, { monster: input.monster }),
        sub: null,
        label,
      }
    }
    const sub =
      input.incoming === 'sweep'
        ? say(BATTLE.sweepLabel)
        : input.incoming === 'charge'
          ? say(BATTLE.chargeLabel)
          : null
    return {
      tone: 'enemy',
      title: say(BATTLE.enemyTurn, { monster: input.monster }),
      sub,
      label,
    }
  }
  if (input.phase === 'won') {
    return { tone: 'go', title: input.prompt.label, sub: input.prompt.info, label }
  }
  if (input.phase === 'lost') {
    return { tone: 'enemy', title: label, sub: null, label }
  }
  return null
}
