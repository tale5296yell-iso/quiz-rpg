// 結果表示・決着の後の「次の札」（M19、いその案 2026-12-11）：4択の段に出す1枚の大きな札。
// 形は「対決の一列」（デザイナー役のA案。いその決定 2026-12-11）：ゲームの窓と同じ金の枠に、
//   上段＝見出し（中央）、中段＝左の大きな絵 → 中央の札（線の矢印・勝ち！）→ 右（狙われる仲間・仲間）、
//   下段＝左に一言、右に「次へ ▼」。進み具合は中段の中央と右をまとめて使う。
// 札のどこを押しても次へ進む（透明なボタンを重ねる）。何を出すかは view/nextCard.ts。CSS は battle.css の .next-card

import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { VictoryGain } from '../../../game/party.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { OUTCOME, WHISTLE } from '../../../text/screens.ts'
import { Icon } from '../../components/Icon.tsx'
import { MonsterFace } from '../../components/MonsterFace.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { BattleView, MemberView } from '../../view/battleView.ts'
import type { NextCardView } from '../../view/nextCard.ts'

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
  // D17：とどめ以外は札を出さず、右下の「次へ ▼」だけ（窓を押しても進む）
  if (card.bare) {
    return (
      <div className="cmd cmd-next cmd-next-bare">
        <button
          type="button"
          className="next-card-hit nc-bare"
          aria-label={[
            card.title,
            card.shards !== null ? say(WHISTLE.shardsGained, { n: card.shards }) : null,
            card.label,
          ]
            .filter((t): t is string => t !== null)
            .map(toPlainText)
            .join(' ')}
          onClick={onNext}
        >
          <Ruby text={card.label} mode={mode} />
          <i className="msg-next-arrow">▼</i>
        </button>
      </div>
    )
  }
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
        <span
          className={`nc-stage ${row.kind === 'none' ? 'nc-stage-solo' : ''}`}
          aria-hidden="true"
        >
          {row.kind === 'gain' ? (
            <Gains
              gains={row.gains}
              shards={card.shards}
              view={view}
              catalog={catalog}
              mode={mode}
            />
          ) : row.kind === 'progress' ? (
            <Road
              view={view}
              end={card.lead === 'enemy' ? 'flag' : card.lead}
              tag={card.tag}
              mode={mode}
            />
          ) : (
            <>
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
            </>
          )}
        </span>
        <span className="nc-foot">
          {/* 下段は「進み具合」と「次へ」だけ。かけらは顔の列の右へ（UI レビュー 2026-12-12） */}
          <span className="nc-foot-text ruby-lines">
            {card.footIcon !== null ? <Icon name={card.footIcon} /> : null}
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

/**
 * 次へ進むの道のり（デザイナー役の再レビューの1案。いその指摘 2026-12-11）：
 * 倒したザコ（金・✓）━ 今の位置（白く光る）- - - これから（灰）- - - 終点（旗か王冠の大きな丸）。
 * 通った区間は実線、これからの区間は破線（敵の番の矢印と同じ描き方）。残りの札は今の位置の次の区間の上
 */
function Road({
  view,
  end,
  tag,
  mode,
}: {
  readonly view: BattleView
  readonly end: 'flag' | 'crown'
  readonly tag: string | null
  readonly mode: DisplayMode
}) {
  const { defeated, stages } = view.progress
  const pips = Array.from({ length: stages }, (_, i) =>
    i < defeated ? 'done' : i === defeated ? 'now' : 'todo',
  )
  // 札を載せる区間：今の位置のすぐ後（今の位置がない＝全部倒したなら、終点の前）
  const nowAt = pips.indexOf('now')
  const tagAt = nowAt === -1 ? stages : nowAt + 1
  const segment = (i: number, solid: boolean) => (
    <span
      key={`s${i}`}
      className={`nc-seg ${solid ? '' : 'nc-seg-dash'} ${i === stages ? 'nc-seg-last' : ''}`}
    >
      {i === tagAt && tag !== null ? (
        <span className="nc-tag nc-tag-road ruby-lines">
          <Ruby text={tag} mode={mode} />
        </span>
      ) : null}
    </span>
  )
  return (
    <span className="nc-road">
      {pips.map((kind, i) => [
        i === 0 ? null : segment(i, kind === 'done'),
        // biome-ignore lint/suspicious/noArrayIndexKey: 道の位置そのものが識別子
        <span key={`p${i}`} className={`nc-pip nc-pip-${kind}`}>
          {kind === 'done' ? '✓' : null}
        </span>,
      ])}
      {segment(stages, false)}
      <span className={`nc-road-end ${nowAt === -1 ? 'nc-road-end-now' : ''}`}>
        <Icon name={end} />
      </span>
    </span>
  )
}

/**
 * ザコへの とどめ（いその案 2026-12-11）：つれている子の顔を真ん中に並べ、顔の下に もらう経験値、
 * Lv が上がる子は その下に緑で「Lv○に アップ！」（3匹とも同じ量なので、差は Lv で見せる）
 */
function Gains({
  gains,
  shards,
  view,
  catalog,
  mode,
}: {
  readonly gains: readonly VictoryGain[]
  /** この戦闘で集めた 星の かけら（顔の列の右に、絵と数で。0 なら null） */
  readonly shards: number | null
  readonly view: BattleView
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
}) {
  return (
    <span className="nc-gains">
      {gains.map((g) => {
        const member = view.members.find((m) => m.id === g.id)
        if (member === undefined) return null
        return (
          <span key={g.id} className={`nc-gain ${g.levelTo !== null ? 'nc-gain-up' : ''}`}>
            <span className="nc-face nc-face-cheer">
              <span className="nc-face-pic">
                <MonsterFace
                  art={member.monster.art}
                  catalog={catalog}
                  label={toPlainText(member.monster.name)}
                  className="face-art face-emoji"
                />
              </span>
              {/* 上がった Lv は顔の下のふちに重ねる（↑の絵と文字。色だけに頼らない） */}
              {g.levelTo !== null ? (
                <span className="nc-gain-lv">
                  <Icon name="up" />
                  <Ruby text={say(BATTLE.gainLevelShort, { level: g.levelTo })} mode={mode} />
                </span>
              ) : null}
            </span>
            <span className="nc-gain-exp">
              <Ruby text={say(OUTCOME.expValue, { exp: g.exp })} mode={mode} />
            </span>
          </span>
        )
      })}
      {shards !== null ? (
        <span className="nc-gain nc-gain-shard">
          <span className="nc-shard-pic">
            <Icon name="shard" />
          </span>
          <span className="nc-gain-exp nc-shard-value">
            <Ruby text={say(OUTCOME.shardsValue, { n: shards })} mode={mode} />
          </span>
        </span>
      ) : null}
    </span>
  )
}
