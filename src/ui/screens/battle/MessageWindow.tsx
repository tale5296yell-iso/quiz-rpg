// メッセージの窓（M9 の D3・D11）：cue の文（文字送り）、問題、結果と解説、ジャンル選択の案内、ザコの勝利のまとめ。
// 窓の上の左にジャンルと★の札、右に「あぶない！」・ため・一言の札。高さは固定（6.3）。

import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import { generatedQuestionId, isGeneratedQuestionId } from '../../../game/sansu/index.ts'
import { SHUFFLE_MULTIPLIER } from '../../../game/shufflePanel.ts'
import type { DisplayMode, GenreId, PreparedKind, Stars } from '../../../game/types.ts'
import { STARS } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { companionSkillName, GENRE_TEXT, preparedSkillOf } from '../../../text/names.ts'
import { OUTCOME } from '../../../text/screens.ts'
import { AttackGrowth } from '../../components/AttackGrowth.tsx'
import { GenreIcon, Icon } from '../../components/Icon.tsx'
import { MonsterFace } from '../../components/MonsterFace.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Sentences } from '../../components/Sentences.tsx'
import { TypeText } from '../../components/TypeText.tsx'
import { Window } from '../../components/Window.tsx'
import type { Cue, CueKind } from '../../effects/timeline.ts'
import { type BattleView, preparedChipSuffix } from '../../view/battleView.ts'
import { defeatedHeadline, type OutcomeView } from '../../view/outcomeView.ts'

/** 手応えの中心の cue（大きく、色を付けて、ポンと出す。5.7） */
const STRONG: ReadonlySet<CueKind> = new Set<CueKind>(['weaknessHit', 'preparedHit', 'bossAppear'])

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
  /** 仲間の絵（ザコの勝利のまとめで、レベルが上がった子の顔を出す） */
  readonly catalog: ArtCatalog
  readonly cue: Cue | null
  readonly cueStartedAt: number | null
  readonly revealed: boolean
  readonly mode: DisplayMode
  readonly boss: boolean
  readonly showQuestionId: boolean
  /** ザコの勝利のまとめ（勝った後で演出がないときだけ） */
  readonly win: OutcomeView | null
  /**
   * 正解のあと、止まらずに次のジャンル選びへ進んだとき、窓に残す前の問題の答えと解説
   * （学びが要るのは間違えたとき。正解なら止めずに読めるようにする。いその決定 2026-12-11）
   */
  readonly carry: ResultCarry | null
  /** ジャンル選択の窓に出す案内（吹き出し） */
  readonly tip: { readonly text: string; readonly danger: boolean } | null
  /** 窓の上の札 */
  readonly chips: {
    readonly danger: boolean
    readonly prepared: PreparedKind | null
    /** ためた子の技名。進化や同じ型の別名も、仲間の詳細と同じものを使う。 */
    readonly preparedName: string | undefined
    /** ため の残りの回数（2 以上なら「あと n回」） */
    readonly preparedLeft: number
    /** おおにぎわい の今の上乗せ（「＋N」。おおにぎわい でなければ null。M25 の D2） */
    readonly preparedPlus: number | null
    /** ボスが ためている（「つよい こうげきが くる！」。M15 の D2） */
    readonly charging: boolean
    /** 次の敵の番は全体攻撃（「全体攻撃が 来る！」） */
    readonly sweepComing: boolean
    /** まもりのたてが立っている */
    readonly shield: boolean
    /** 一言（スキルを使えないときの理由など） */
    readonly note: string | null
  }
  /** 行動ごとに文字送りを始めからにする */
  readonly seq: number
  /**
   * 結果表示・決着の後の［次へ］：窓ぜんたいが押せる場所になる（ボタンをなくした。ユーザーの指摘）。
   * 「次へ ▼」と一言（ボスまでの残り）は、4択の段の「次の札」に出す（NextCard。M19、いその案 2026-12-11）。演出の後だけ渡す
   */
  readonly next: {
    readonly label: string
    readonly info: string | null
    readonly onNext: () => void
  } | null
}

export function MessageWindow({
  view,
  catalog,
  cue,
  cueStartedAt,
  revealed,
  mode,
  boss,
  showQuestionId,
  win,
  tip,
  carry,
  chips,
  seq,
  next,
}: Props) {
  const question = view.question
  const shuffle = view.battle.phase === 'question' && view.battle.current?.shuffleBonus
  const afterBattle = cue?.kind === 'playerDefeated'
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
        <div className={shuffle ? 'msg-tab shuffle-reveal' : 'msg-tab'}>
          {shuffle ? (
            <span className="shuffle-rate">
              <span className="sr-only">{say(BATTLE.shuffle)}</span>×{SHUFFLE_MULTIPLIER}
            </span>
          ) : view.battle.phase === 'question' ? (
            <span className="msg-kind">
              <Ruby text={say(BATTLE.questionHead)} mode={mode} />
            </span>
          ) : null}
          <GenreIcon genre={tab.genre} />
          <Ruby text={say(GENRE_TEXT[tab.genre].name)} mode={mode} />
          <StarsText stars={tab.stars} />
          {showQuestionId && question !== null ? (
            <span className="msg-qid" title={question.id}>
              {isGeneratedQuestionId(question.id)
                ? generatedQuestionId(question.stars)
                : question.id}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className={`msg-chips ${chipCount(chips) >= 3 ? 'msg-chips-many' : ''}`}>
        {chips.note !== null ? (
          <span className="chip chip-note" role="status">
            <Ruby text={chips.note} mode={mode} />
          </span>
        ) : null}
        {chips.prepared !== null ? (
          <span className="chip chip-power">
            <Icon name="power" />
            <Ruby
              text={`${chips.preparedName ?? say(companionSkillName(preparedSkillOf(chips.prepared), false))} ${say(BATTLE.memberCharged)}${preparedChipSuffix(chips.preparedLeft, chips.preparedPlus)}`}
              mode={mode}
            />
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
            <Icon name="power" />
            <Ruby text={say(BATTLE.chargeLabel)} mode={mode} />
          </span>
        ) : null}
        {chips.sweepComing ? (
          <span className="chip chip-charge" role="status">
            <Icon name="power" />
            <Ruby text={say(BATTLE.sweepLabel)} mode={mode} />
          </span>
        ) : null}
        {chips.danger ? (
          <span className="chip chip-danger">
            <Ruby
              text={say(
                view.members.some((m) => m.danger && m.hp === m.maxHp)
                  ? BATTLE.fullHpDangerLabel
                  : BATTLE.dangerLabel,
              )}
              mode={mode}
            />
          </span>
        ) : null}
      </div>
      {/* 本文は［次へ］の透明なボタンより上に置き、長い解説でもスクロールできるようにする。本文をタップしたときの
          ［次へ］は、戦闘の画面ぜんたいで受ける（BattleScreen・tapAnywhere.ts。ここで受けると二重になる） */}
      <div className="msg-body">
        <Body
          view={view}
          cue={cue}
          cueStartedAt={cueStartedAt}
          revealed={revealed}
          mode={mode}
          win={win}
          catalog={catalog}
          tip={tip}
          carry={carry}
          seq={seq}
        />
      </div>
      {next !== null ? (
        // 窓ぜんたいを覆う透明な押し場所（「次へ ▼」は4択の段の次の札に出す。キーボードと読み上げは札のボタンを使う）
        <button
          type="button"
          className="msg-next"
          onClick={next.onNext}
          tabIndex={-1}
          aria-hidden="true"
        />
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
  catalog,
  tip,
  carry,
  seq,
}: Pick<
  Props,
  | 'view'
  | 'catalog'
  | 'cue'
  | 'cueStartedAt'
  | 'revealed'
  | 'mode'
  | 'win'
  | 'tip'
  | 'carry'
  | 'seq'
> & {}) {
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
          {cue.kind === 'bossAppear' && view.retryRate !== null ? (
            <small className="retry-start">
              <Ruby text={say(BATTLE.retryPower)} mode={mode} />
            </small>
          ) : null}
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
          timeScale={cue.enemyScale}
          revealed={revealed}
        />
      </p>
    )
  }
  if (win !== null) return <WinSummary outcome={win} mode={mode} catalog={catalog} />
  if (result !== null && question !== null) {
    return (
      <ResultBody
        correct={result.correct}
        correctChoice={result.correctChoice}
        explanation={question.explanation}
        mode={mode}
      />
    )
  }
  if (question !== null) {
    return (
      <p className="msg-q ruby-lines">
        <Sentences text={question.text} mode={mode} />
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
  // 正解のあとは止まらずにジャンル選びへ。前の問題の答えと解説を残す（ジャンルを選ぶまで読める）
  if (carry !== null) {
    return (
      <ResultBody
        correct
        correctChoice={carry.correctChoice}
        explanation={carry.explanation}
        mode={mode}
      />
    )
  }
  return (
    <p className="ruby-lines choose-call">
      <TypeText
        key={`choose-${seq}`}
        text={say(view.battle.isTutorial ? BATTLE.chooseGenreTutorial : BATTLE.chooseGenre)}
        mode={mode}
      />
    </p>
  )
}

/** 窓の上に並ぶ札の数（3つ以上なら札を小さくする。いその指摘 2026-12-11：スキルを重ねると見切れた） */
function chipCount(chips: Props['chips']): number {
  return [
    chips.note !== null,
    chips.prepared !== null,
    chips.shield,
    chips.charging,
    chips.sweepComing,
    chips.danger,
  ].filter(Boolean).length
}

/** 前の問題の答えと解説（正解のあと、止まらずに次のジャンル選びへ進んだときに窓に残す） */
export type ResultCarry = { readonly correctChoice: string; readonly explanation: string }

/**
 * 結果は 正誤・答え・解説 の3つだけ（ダメージ・効果抜群・倒した の札は出さない。ユーザーの指摘）。
 * 点線の上が結果（正誤の札 → 答え。長い答えは折り返す）、点線の下が解説
 */
function ResultBody({
  correct,
  correctChoice,
  explanation,
  mode,
}: {
  readonly correct: boolean
  readonly correctChoice: string
  readonly explanation: string
  readonly mode: DisplayMode
}) {
  return (
    <>
      <div className="msg-result msg-result-row">
        <span className={`msg-verdict ${correct ? 'msg-verdict-ok' : 'msg-verdict-ng'}`}>
          <Ruby text={say(correct ? BATTLE.correct : BATTLE.wrong)} mode={mode} />
        </span>
        <div className="msg-ans">
          <small>
            <Ruby text={say(BATTLE.answer)} mode={mode} />
          </small>
          <b className="ruby-lines">
            <Ruby text={correctChoice} mode={mode} />
          </b>
        </div>
      </div>
      <div className="msg-xp">
        <Icon name="bulb" />
        <span className="ruby-lines">
          <Sentences text={explanation} mode={mode} />
        </span>
      </div>
    </>
  )
}

/**
 * ザコの勝利のまとめ（M3 の D31、M9 の D11）。結果表示と同じ組み方にそろえた（ユーザーの指摘）：
 * 点線の上が結果（「倒した！」の札 → 経験値・レベルの札と金の値）、点線の下が 印＋一言 の行
 * （上がれば最大値の増え、ボスまでの残り）。「次の レベルまで あと ○」は毎回出すとうるさいので出さない（いその指摘、2026-12-11。
 * 次のレベルまでは ステータスの画面で見られる）
 */
function WinSummary({
  outcome,
  mode,
  catalog,
}: {
  readonly catalog: ArtCatalog
  readonly outcome: OutcomeView
  readonly mode: DisplayMode
}) {
  return (
    <>
      <div className="msg-result">
        <span className="msg-verdict msg-verdict-win">
          {/* 知恵比べに勝って仲間に なった（M19 の D9） */}
          <Ruby
            text={
              outcome.joined !== null
                ? say(BATTLE.joined, { monster: outcome.joined.name })
                : defeatedHeadline(outcome)
            }
            mode={mode}
          />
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
      </div>
      {/* 仲間ごとの レベルアップ。2匹以上は顔と Lv を横に並べた1行（窓の高さを ほかの場面とそろえた。M19、2026-12-11） */}
      {outcome.levelUps.length >= 2 ? (
        <div className="msg-xp msg-xp-lv msg-xp-many">
          <span className="ruby-lines">
            <Ruby text={say(OUTCOME.levelUpMany)} mode={mode} />
          </span>
          {outcome.levelUps.slice(0, 3).map((u) => (
            <span key={u.id} className="msg-xp-up">
              {u.monster === null ? (
                <Icon name="up" />
              ) : (
                <span className="msg-xp-face">
                  <MonsterFace
                    art={u.monster.art}
                    catalog={catalog}
                    label={toPlainText(u.monster.name)}
                    className="face-art face-emoji"
                  />
                </span>
              )}
              <b>
                Lv{u.to}
                <AttackGrowth attack={u.attack} mode={mode} compact />
              </b>
            </span>
          ))}
        </div>
      ) : null}
      {outcome.levelUps.length >= 2
        ? null
        : outcome.levelUps.map((u) => (
            <div key={u.id} className="msg-xp msg-xp-lv">
              {u.monster === null ? (
                <Icon name="up" />
              ) : (
                <span className="msg-xp-face">
                  <MonsterFace
                    art={u.monster.art}
                    catalog={catalog}
                    label={toPlainText(u.monster.name)}
                    className="face-art face-emoji"
                  />
                </span>
              )}
              <span className="ruby-lines">
                <Ruby
                  text={`${say(OUTCOME.memberLevelUp, { monster: u.name, level: u.to })} ${say(OUTCOME.growth, { hp: u.maxHpGain })}`}
                  mode={mode}
                />
                <AttackGrowth attack={u.attack} mode={mode} />
              </span>
            </div>
          ))}
    </>
  )
}
