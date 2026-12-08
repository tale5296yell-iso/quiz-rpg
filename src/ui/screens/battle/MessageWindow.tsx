// メッセージの窓（M9 の D3・D11）：cue の文（文字送り）、問題、結果と解説、ジャンル選択の案内、ザコの勝利のまとめ。
// 窓の上の左にジャンルと★の札、右に「あぶない！」・ため・一言の札。高さは固定（6.3）。

import type { DisplayMode, GenreId, PreparedKind, Stars } from '../../../game/types.ts'
import { STARS } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { OUTCOME } from '../../../text/screens.ts'
import { GenreIcon, Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { TypeText } from '../../components/TypeText.tsx'
import { Window } from '../../components/Window.tsx'
import type { Cue, CueKind } from '../../effects/timeline.ts'
import type { BattleView } from '../../view/battleView.ts'
import type { OutcomeView } from '../../view/outcomeView.ts'

/** 手応えの中心の cue（大きく、色を付けて、ポンと出す。5.7） */
const STRONG: ReadonlySet<CueKind> = new Set<CueKind>([
  'weaknessHit',
  'special',
  'hinotamaHit',
  'specialPrepared',
  'bossAppear',
])

export function StarsText({ stars }: { readonly stars: Stars }) {
  return (
    <span className="q-stars" role="img" aria-label={`★${stars}`}>
      {'★'.repeat(stars)}
      <s>{'★'.repeat(STARS.length - stars)}</s>
    </span>
  )
}

type Props = {
  readonly view: BattleView
  readonly cue: Cue | null
  readonly cueStartedAt: number | null
  readonly revealed: boolean
  readonly mode: DisplayMode
  readonly boss: boolean
  readonly showQuestionId: boolean
  /** ザコの勝利のまとめ（勝った後で演出がないときだけ） */
  readonly win: OutcomeView | null
  /** ジャンル選択の窓に出す案内（吹き出し） */
  readonly tip: { readonly text: string; readonly danger: boolean } | null
  /** 窓の上の札 */
  readonly chips: {
    readonly danger: boolean
    readonly prepared: PreparedKind | null
    /** 一言（［ひっさつ］を押せないときの理由など） */
    readonly note: string | null
  }
  /** 行動ごとに文字送りを始めからにする */
  readonly seq: number
}

export function MessageWindow({
  view,
  cue,
  cueStartedAt,
  revealed,
  mode,
  boss,
  showQuestionId,
  win,
  tip,
  chips,
  seq,
}: Props) {
  const question = view.question
  const afterBattle = cue?.kind === 'defeated' || cue?.kind === 'playerDefeated'
  const tab: { genre: GenreId; stars: Stars } | null =
    question !== null && win === null && !afterBattle
      ? { genre: question.genre, stars: question.stars }
      : null
  return (
    <Window className="msg" boss={boss} crest ariaLive="polite">
      {tab !== null ? (
        <div className="msg-tab">
          <GenreIcon genre={tab.genre} />
          <Ruby text={say(GENRE_TEXT[tab.genre].name)} mode={mode} />
          <StarsText stars={tab.stars} />
        </div>
      ) : null}
      <div className="msg-chips">
        {chips.note !== null ? (
          <span className="chip chip-note" role="status">
            <Ruby text={chips.note} mode={mode} />
          </span>
        ) : null}
        {chips.prepared === 'hinotama' ? (
          <span className="chip chip-magic">
            <Icon name="fire" />
            <Ruby text={say(BATTLE.hinotamaReady)} mode={mode} />
          </span>
        ) : chips.prepared === 'special' ? (
          <span className="chip chip-special">
            <Icon name="special" />
            <Ruby text={say(BATTLE.specialReady)} mode={mode} />
          </span>
        ) : null}
        {chips.danger ? (
          <span className="chip chip-danger">
            <Ruby text={say(BATTLE.dangerLabel)} mode={mode} />
          </span>
        ) : null}
      </div>
      {showQuestionId && tab !== null && question !== null ? (
        <span className="msg-qid">{question.id}</span>
      ) : null}
      <div className="msg-body">
        <Body
          view={view}
          cue={cue}
          cueStartedAt={cueStartedAt}
          revealed={revealed}
          mode={mode}
          win={win}
          tip={tip}
          seq={seq}
        />
      </div>
    </Window>
  )
}

function Body({
  view,
  cue,
  cueStartedAt,
  revealed,
  mode,
  win,
  tip,
  seq,
}: Pick<Props, 'view' | 'cue' | 'cueStartedAt' | 'revealed' | 'mode' | 'win' | 'tip' | 'seq'>) {
  const question = view.question
  const result = view.result
  if (cue !== null) {
    if (cue.kind === 'correct' || cue.kind === 'wrong') {
      const ok = cue.kind === 'correct'
      return (
        <div className={`msg-head ${ok ? 'msg-head-ok' : 'msg-head-ng'}`}>
          <Ruby text={cue.text} mode={mode} />
          {cue.praise !== null ? (
            <span className="chip chip-praise">
              <Ruby text={say(BATTLE.praise, { n: cue.praise })} mode={mode} />
            </span>
          ) : null}
        </div>
      )
    }
    if (STRONG.has(cue.kind)) {
      return (
        <span className={`msg-strong ${cue.kind === 'weaknessHit' ? 'msg-strong-weak' : ''}`}>
          <Ruby text={cue.text} mode={mode} />
        </span>
      )
    }
    return (
      <p className="ruby-lines">
        <TypeText
          key={`${seq}-${cue.kind}-${cue.text}`}
          text={cue.text}
          mode={mode}
          startedAt={cueStartedAt ?? undefined}
          revealed={revealed}
        />
      </p>
    )
  }
  if (win !== null) return <WinSummary outcome={win} mode={mode} />
  if (result !== null && question !== null) {
    return (
      <>
        <div className={`msg-head ${result.correct ? 'msg-head-ok' : 'msg-head-ng'}`}>
          {result.correct ? (
            <Ruby text={say(BATTLE.correct)} mode={mode} />
          ) : (
            <Ruby text={say(BATTLE.wrong)} mode={mode} />
          )}
          {result.attack?.kind === 'special' ? (
            <span className="hb hb-special">
              <Ruby text={say(BATTLE.special)} mode={mode} />
            </span>
          ) : null}
          {result.attack?.kind === 'hinotama' ? (
            <span className="hb hb-magic">
              <Ruby text={say(BATTLE.hinotamaHit)} mode={mode} />
            </span>
          ) : null}
          {result.attack?.weakness === true ? (
            <span className="hb hb-weak">
              <Ruby text={say(BATTLE.weaknessHit)} mode={mode} />
            </span>
          ) : null}
          {result.attack !== null ? (
            <span className="hb hb-lost">
              <Ruby text={say(BATTLE.damage, { damage: result.attack.damage })} mode={mode} />
            </span>
          ) : null}
          {result.defeated ? (
            <span className="hb hb-down">
              <Ruby text={say(BATTLE.defeatedTag)} mode={mode} />
            </span>
          ) : null}
        </div>
        <div className="msg-xp">
          <Icon name="bulb" />
          <span className="ruby-lines">
            <Ruby text={question.explanation} mode={mode} />
          </span>
        </div>
      </>
    )
  }
  if (question !== null) {
    return (
      <p className="msg-q ruby-lines">
        <Ruby text={question.text} mode={mode} />
      </p>
    )
  }
  if (tip !== null) {
    return (
      <p className={`ruby-lines ${tip.danger ? 'status-danger' : 'msg-em'}`} role="status">
        <Ruby text={tip.text} mode={mode} />
      </p>
    )
  }
  return (
    <p className="ruby-lines">
      <TypeText key={`choose-${seq}`} text={say(BATTLE.chooseGenre)} mode={mode} />
    </p>
  )
}

/**
 * ザコの勝利のまとめ（M3 の D31、M9 の D11）。倒した → 経験値・レベルアップの札 →（上がれば）最大値の増え →
 * 次のレベルまで（レベルアップしたときも消さない。救済の「あと少しで強くなる」）。ボスまでの残りは4択の段に出す
 */
function WinSummary({
  outcome,
  mode,
}: {
  readonly outcome: OutcomeView
  readonly mode: DisplayMode
}) {
  return (
    <div className="ruby-lines msg-win">
      <div className="msg-head">
        <Ruby text={say(OUTCOME.defeated, { monster: outcome.monster.name })} mode={mode} />
      </div>
      <div className="rw">
        {outcome.exp > 0 ? (
          <span className="rc">
            <Icon name="star" />
            <Ruby text={say(OUTCOME.exp, { exp: outcome.exp })} mode={mode} />
          </span>
        ) : null}
        {outcome.levelUp !== null ? (
          <span className="rc rc-lv">
            <Icon name="up" />
            <Ruby text={say(OUTCOME.levelUp, { level: outcome.levelUp.to })} mode={mode} />
          </span>
        ) : null}
      </div>
      {outcome.levelUp !== null ? (
        <p className="msg-sub">
          <Ruby
            text={say(OUTCOME.growth, {
              hp: outcome.levelUp.maxHpGain,
              mp: outcome.levelUp.maxMpGain,
            })}
            mode={mode}
          />
        </p>
      ) : null}
      <p className="msg-sub">
        <Ruby
          text={
            outcome.toNextLevel === null
              ? say(OUTCOME.maxLevel)
              : say(OUTCOME.nextLevel, { exp: outcome.toNextLevel })
          }
          mode={mode}
        />
      </p>
    </div>
  )
}
