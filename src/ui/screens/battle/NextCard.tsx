// 結果表示・決着の後の「次の札」（M19、いその案 2026-12-11）：4択の段に出す1枚の大きな札。
// 形は「対決の一列」（デザイナー役のA案。いその決定 2026-12-11）：ゲームの窓と同じ金の枠に、
//   上段＝見出し（中央）、中段＝左の大きな絵 → 中央の札（線の矢印・勝ち！）→ 右（狙われる仲間・仲間）、
//   下段＝左に一言、右に「次へ ▼」。進み具合は中段の中央と右をまとめて使う。
// 札のどこを押しても次へ進む（透明なボタンを重ねる）。何を出すかは view/nextCard.ts。CSS は battle.css の .next-card

import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { Icon } from '../../components/Icon.tsx'
import { MonsterFace } from '../../components/MonsterFace.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { BattleView, MemberView } from '../../view/battleView.ts'
import type { NextCardView } from '../../view/nextCard.ts'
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
  const row = card.row
  const active = view.members.filter((m) => !m.fainted)
  // 狙われる仲間：かばう なら その仲間だけ、ほかは全員（だれか1匹は「？」、全体攻撃は「！」）
  const targets =
    row.kind === 'aim' && row.aim === 'cover' ? active.filter((m) => m.id === view.coverBy) : active
  return (
    <div className="cmd cmd-next">
      <Window className={`next-card next-card-${card.tone}`} boss={view.battle.isBoss}>
        <span className="nc-title ruby-lines">
          <Ruby text={card.title} mode={mode} />
        </span>
        <span className="nc-stage" aria-hidden="true">
          <span className="nc-lead">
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
              <i className="nc-mark nc-mark-crown">
                <Icon name="crown" />
              </i>
            ) : null}
          </span>
          <span className="nc-mid">
            {row.kind === 'progress' ? <ProgressPips view={view} className="prog-card" /> : null}
            {row.kind === 'aim' ? (
              <>
                {card.tag !== null ? (
                  <span className="nc-tag ruby-lines">
                    <Ruby text={card.tag} mode={mode} />
                  </span>
                ) : null}
                {/* だれか1匹は破線、全員（かばう も まとめて受ける）は実線：色だけで分けない */}
                <span className={`nc-arrow ${row.aim === 'one' ? 'nc-arrow-dash' : ''}`} />
              </>
            ) : null}
            {row.kind === 'win' && card.tag !== null ? (
              <span className="nc-tag nc-tag-win ruby-lines">
                <Ruby text={card.tag} mode={mode} />
              </span>
            ) : null}
          </span>
          {row.kind === 'aim' || row.kind === 'win' ? (
            <span className="nc-right">
              {row.kind === 'aim' && row.shield ? (
                <span className="nc-shield">
                  <Icon name="shield" />
                </span>
              ) : null}
              {(row.kind === 'win' ? active : targets).map((m) => (
                <Face
                  key={m.id}
                  member={m}
                  catalog={catalog}
                  mark={
                    row.kind === 'win'
                      ? 'cheer'
                      : row.aim === 'one'
                        ? 'maybe'
                        : row.aim === 'cover'
                          ? 'cover'
                          : 'hit'
                  }
                />
              ))}
            </span>
          ) : null}
        </span>
        <span className="nc-foot">
          <span className="nc-foot-text ruby-lines">
            {card.foot !== null ? <Ruby text={card.foot} mode={mode} /> : null}
          </span>
          <span className="nc-more" aria-hidden="true">
            <Ruby text={card.label} mode={mode} />
            <i className="msg-next-arrow">▼</i>
          </span>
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
    <span className={`nc-face nc-face-${mark}`}>
      <span className="nc-face-pic">
        <MonsterFace
          art={member.monster.art}
          catalog={catalog}
          label={toPlainText(member.monster.name)}
          className="face-art face-emoji"
        />
      </span>
      <i className="nc-mark">
        {mark === 'maybe' ? '?' : mark === 'hit' ? '!' : mark === 'cover' ? '◆' : '★'}
      </i>
    </span>
  )
}
