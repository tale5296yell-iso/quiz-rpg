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
    /** ボスが ためている（「つよい こうげきが くる！」。M15 の D2） */
    readonly charging: boolean
    /** まもりのたてが立っている */
    readonly shield: boolean
    /** 一言（［ひっさつ］を押せないときの理由など） */
    readonly note: string | null
  }
  /** 行動ごとに文字送りを始めからにする */
  readonly seq: number
  /**
   * 結果表示・決着の後の［次へ］：窓ぜんたいが押せる場所になり、右下に「次へ ▼」、左下に一言
   * （ボタンをなくした。ユーザーの指摘）。演出の後だけ渡す
   */
  readonly next: {
    readonly label: string
    readonly info: string | null
    readonly onNext: () => void
  } | null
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
  next,
}: Props) {
  const question = view.question
  const afterBattle = cue?.kind === 'defeated' || cue?.kind === 'playerDefeated'
  const tab: { genre: GenreId; stars: Stars } | null =
    question !== null && win === null && !afterBattle
      ? { genre: question.genre, stars: question.stars }
      : null
  return (
    <Window
      className={`msg ${next !== null ? 'msg-has-next' : ''}`}
      boss={boss}
      crest
      ariaLive="polite"
    >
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
        {chips.shield ? (
          <span className="chip chip-shield">
            <Icon name="shield" />
            <Ruby text={say(BATTLE.shieldLabel)} mode={mode} />
          </span>
        ) : null}
        {chips.charging ? (
          <span className="chip chip-charge" role="status">
            <Icon name="special" />
            <Ruby text={say(BATTLE.chargeLabel)} mode={mode} />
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
      {/* 本文は［次へ］の透明なボタンより上に置き、長い解説でもスクロールできるようにする。本文をタップしても次へ
          （キーボードと読み上げは、下の［次へ］のボタンで操作する） */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: キーボードでは下の［次へ］のボタンを使う */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 同上（本文のタップは、窓ぜんたいを押せる場所にするための補い） */}
      <div className="msg-body" onClick={next?.onNext}>
        <Body
          view={view}
          cue={cue}
          cueStartedAt={cueStartedAt}
          revealed={revealed}
          mode={mode}
          win={win}
          winInfo={next?.info ?? null}
          tip={tip}
          seq={seq}
        />
      </div>
      {next !== null ? (
        // 窓ぜんたいを覆う透明なボタン（RPG の窓の ▼。押せることは点滅する ▼ と文言で示す）
        <button type="button" className="msg-next" onClick={next.onNext}>
          <span className="msg-next-label">
            <Ruby text={next.label} mode={mode} />
            <i className="msg-next-arrow" aria-hidden="true">
              ▼
            </i>
          </span>
        </button>
      ) : null}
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
  winInfo,
  tip,
  seq,
}: Pick<Props, 'view' | 'cue' | 'cueStartedAt' | 'revealed' | 'mode' | 'win' | 'tip' | 'seq'> & {
  readonly winInfo: string | null
}) {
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
  if (win !== null) return <WinSummary outcome={win} info={winInfo} mode={mode} />
  if (result !== null && question !== null) {
    return (
      <>
        {/* 結果は 正誤・答え・解説 の3つだけ（ダメージ・効果抜群・倒した の札は出さない。ユーザーの指摘）。
            点線の上が結果（正誤の札 → 答え。長い答えは折り返す）、点線の下が解説 */}
        <div className="msg-result">
          <span className={`msg-verdict ${result.correct ? 'msg-verdict-ok' : 'msg-verdict-ng'}`}>
            <Ruby text={say(result.correct ? BATTLE.correct : BATTLE.wrong)} mode={mode} />
          </span>
          <div className="msg-ans">
            <small>
              <Ruby text={say(BATTLE.answer)} mode={mode} />
            </small>
            <b className="ruby-lines">
              <Ruby text={result.correctChoice} mode={mode} />
            </b>
          </div>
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
 * ザコの勝利のまとめ（M3 の D31、M9 の D11）。結果表示と同じ組み方にそろえた（ユーザーの指摘）：
 * 点線の上が結果（「倒した！」の札 → 経験値・レベルの札と金の値）、点線の下が 印＋一言 の行
 * （上がれば最大値の増え、次のレベルまで（レベルアップしたときも消さない。救済の「あと少しで強くなる」）、ボスまでの残り）
 */
function WinSummary({
  outcome,
  info,
  mode,
}: {
  readonly outcome: OutcomeView
  readonly info: string | null
  readonly mode: DisplayMode
}) {
  return (
    <>
      <div className="msg-result">
        <span className="msg-verdict msg-verdict-win">
          <Ruby text={say(OUTCOME.defeated, { monster: outcome.monster.name })} mode={mode} />
        </span>
        {outcome.exp > 0 ? (
          <div className="msg-ans">
            <small>
              <Ruby text={say(OUTCOME.expTag)} mode={mode} />
            </small>
            <b>
              <Ruby text={say(OUTCOME.expValue, { exp: outcome.exp })} mode={mode} />
            </b>
          </div>
        ) : null}
        {outcome.levelUp !== null ? (
          <div className="msg-ans msg-ans-lv">
            <small>
              <Ruby text={say(OUTCOME.levelTag)} mode={mode} />
            </small>
            <b>
              <Ruby text={say(OUTCOME.levelValue, { level: outcome.levelUp.to })} mode={mode} />
            </b>
          </div>
        ) : null}
      </div>
      {outcome.levelUp !== null ? (
        <div className="msg-xp">
          <Icon name="up" />
          <span className="ruby-lines">
            <Ruby
              text={say(OUTCOME.growth, {
                hp: outcome.levelUp.maxHpGain,
                mp: outcome.levelUp.maxMpGain,
              })}
              mode={mode}
            />
          </span>
        </div>
      ) : null}
      <div className="msg-xp">
        <Icon name="star" />
        <span className="ruby-lines">
          <Ruby
            text={
              outcome.toNextLevel === null
                ? say(OUTCOME.maxLevel)
                : say(OUTCOME.nextLevel, { exp: outcome.toNextLevel })
            }
            mode={mode}
          />
        </span>
      </div>
      {info !== null ? (
        <div className="msg-xp msg-xp-em">
          <Icon name="crown" />
          <span className="ruby-lines">
            <Ruby text={info} mode={mode} />
          </span>
        </div>
      ) : null}
    </>
  )
}
