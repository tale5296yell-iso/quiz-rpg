// 結果表示・決着の後の「次の札」（M19、いその案 2026-12-11）：4択の段に出す1枚の大きな札。
// 押した後に起きること（倒した・敵の番・次の行き先）を先に見せ、右下に「次へ ▼」。札を押すと次へ進む。
// 何を出すかは view/nextCard.ts。ここは表示に徹する。CSS は battle.css の .next-card

import type { DisplayMode } from '../../../game/types.ts'
import { Icon, type IconName } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import type { NextCardTone, NextCardView } from '../../view/nextCard.ts'

/** 見出しの左の印（色だけで場面を分けない） */
const TONE_ICON: Readonly<Record<NextCardTone, IconName>> = {
  win: 'crown',
  enemy: 'fire',
  go: 'flag',
}

export function NextCard({
  card,
  mode,
  onNext,
}: {
  readonly card: NextCardView
  readonly mode: DisplayMode
  readonly onNext: () => void
}) {
  return (
    <div className="cmd cmd-next">
      <button type="button" className={`next-card next-card-${card.tone}`} onClick={onNext}>
        <span className="next-card-head">
          <Icon name={TONE_ICON[card.tone]} />
          <span className="next-card-title ruby-lines">
            <Ruby text={card.title} mode={mode} />
          </span>
        </span>
        {card.sub !== null ? (
          <span className="next-card-sub ruby-lines">
            <Ruby text={card.sub} mode={mode} />
          </span>
        ) : null}
        <span className="next-card-more">
          <Ruby text={card.label} mode={mode} />
          <i className="msg-next-arrow" aria-hidden="true">
            ▼
          </i>
        </span>
      </button>
    </div>
  )
}
