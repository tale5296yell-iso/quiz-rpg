// 結果表示・決着の後の「次の札」（M19、いその案 2026-12-11）：4択の段に出す1枚の大きな札。
// ゲームの窓と同じ金の枠に、左に大きな絵（敵の顔・旗・王冠）、右に見出しと下の段（狙われる仲間の顔・
// 仲間の顔・進み具合の丸）、右下に「次へ ▼」。札のどこを押しても次へ進む（透明なボタンを重ねる）。
// 何を出すかは view/nextCard.ts。ここは表示に徹する。CSS は battle.css の .next-card

import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { Icon } from '../../components/Icon.tsx'
import { MonsterFace } from '../../components/MonsterFace.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { BattleView, MemberView } from '../../view/battleView.ts'
import type { NextCardRow, NextCardView } from '../../view/nextCard.ts'
import { ProgressPips } from './BattleScene.tsx'

export function NextCard({
  card,
  view,
  catalog,
  mode,
  onNext,
}: {
  readonly card: NextCardView
  readonly view: BattleView
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly onNext: () => void
}) {
  return (
    <div className="cmd cmd-next">
      <Window className={`next-card next-card-${card.tone}`} boss={view.battle.isBoss}>
        <span className="next-card-lead" aria-hidden="true">
          {card.lead === 'enemy' ? (
            <MonsterFace
              art={view.monster.art}
              catalog={catalog}
              label={toPlainText(view.monster.name)}
              className="face-art face-emoji"
            />
          ) : (
            <Icon name={card.lead} />
          )}
          {card.tone === 'win' ? (
            <span className="next-card-badge">
              <Icon name="crown" />
            </span>
          ) : null}
        </span>
        <span className="next-card-main">
          <span className="next-card-title ruby-lines">
            <Ruby text={card.title} mode={mode} />
          </span>
          <CardRow row={card.row} view={view} catalog={catalog} />
          {card.sub !== null ? (
            <span className="next-card-sub ruby-lines">
              <Ruby text={card.sub} mode={mode} />
            </span>
          ) : null}
        </span>
        <span className="next-card-more" aria-hidden="true">
          <Ruby text={card.label} mode={mode} />
          <i className="msg-next-arrow">▼</i>
        </span>
        {/* 札ぜんたいを覆う押し場所（読み上げには見出しと「次へ」を渡す） */}
        <button
          type="button"
          className="next-card-hit"
          aria-label={`${toPlainText(card.title)} ${toPlainText(card.label)}`}
          onClick={onNext}
        />
      </Window>
    </div>
  )
}

function CardRow({
  row,
  view,
  catalog,
}: {
  readonly row: NextCardRow
  readonly view: BattleView
  readonly catalog: ArtCatalog
}) {
  if (row.kind === 'none') return null
  if (row.kind === 'progress') return <ProgressPips view={view} className="prog-card" />
  const active = view.members.filter((m) => !m.fainted)
  if (row.kind === 'party') {
    return (
      <span className="next-card-faces" aria-hidden="true">
        {active.map((m) => (
          <Face key={m.id} member={m} catalog={catalog} mark="cheer" />
        ))}
      </span>
    )
  }
  // 狙われる仲間：かばう なら その仲間だけ、全体攻撃なら全員に的、だれか1匹なら全員に「？」
  const shown = row.aim === 'cover' ? active.filter((m) => m.id === view.coverBy) : active
  return (
    <span className="next-card-faces" aria-hidden="true">
      <span className="next-card-arrow">➜</span>
      {row.shield ? (
        <span className="next-card-shield">
          <Icon name="shield" />
        </span>
      ) : null}
      {shown.map((m) => (
        <Face
          key={m.id}
          member={m}
          catalog={catalog}
          mark={row.aim === 'one' ? 'maybe' : row.aim === 'cover' ? 'cover' : 'hit'}
        />
      ))}
    </span>
  )
}

function Face({
  member,
  catalog,
  mark,
}: {
  readonly member: MemberView
  readonly catalog: ArtCatalog
  readonly mark: 'maybe' | 'hit' | 'cover' | 'cheer'
}) {
  return (
    <span className={`next-card-face next-card-face-${mark}`}>
      <span className="next-card-face-pic">
        <MonsterFace
          art={member.monster.art}
          catalog={catalog}
          label={toPlainText(member.monster.name)}
          className="face-art face-emoji"
        />
      </span>
      <i className="next-card-face-mark">
        {mark === 'maybe' ? '?' : mark === 'hit' ? '!' : mark === 'cover' ? '◆' : '★'}
      </i>
    </span>
  )
}
