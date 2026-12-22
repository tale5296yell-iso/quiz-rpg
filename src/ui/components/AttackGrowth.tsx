// 1匹ずつのレベルアップで、攻撃倍率が伸びる様子を同じ行に出す。
// 顔の下では新しい値だけ。読み上げはいつも両方の値を読む。
import { toPlainText } from '../../data/furigana.ts'
import type { DisplayMode } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import type { AttackRise } from '../view/attackView.ts'
import { Icon } from './Icon.tsx'
import { Ruby } from './Ruby.tsx'

export function AttackGrowth({
  attack,
  mode,
  compact = false,
}: {
  readonly attack: AttackRise
  readonly mode: DisplayMode
  readonly compact?: boolean
}) {
  const text = say(BATTLE.attackRise, attack)
  if (compact)
    return (
      <span className="atk-growth atk-compact" role="img" aria-label={toPlainText(text)}>
        <Icon name="power" />
        <b>×{attack.rate}</b>
      </span>
    )
  return (
    <span className="atk-growth ruby-lines">
      <Ruby text={text} mode={mode} />
    </span>
  )
}
