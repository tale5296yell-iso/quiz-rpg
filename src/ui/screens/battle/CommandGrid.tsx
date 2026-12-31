// コマンドの段（M9 の D4）：ジャンル4択・選択肢4択。高さは2段（56px×2）で変えない。
// 結果表示・決着の後は出さない（［次へ］はメッセージの窓をタップ。窓がこの段の高さまで伸びる。ユーザーの指摘）。
// 再生中の入力は App の全面のボタンが受けるので、ここは見た目だけ disabled にする。

import { useEffect, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { DisplayMode, GenreId, Stars } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { SKILL_BATTLE } from '../../../text/partySkills.ts'
import { GenreIcon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import type { BattleView, Highlight } from '../../view/battleView.ts'
import { StarsText } from './MessageWindow.tsx'

type Props = {
  readonly view: BattleView
  readonly playing: boolean
  readonly changedGenres?: readonly GenreId[]
  readonly highlight: Highlight
  readonly mode: DisplayMode
  readonly onGenre: (genre: GenreId) => () => void
  readonly onShuffle: (index: number) => () => void
  readonly onAnswer: (choice: string) => () => void
}

/**
 * 答えの4択が出てから、押せるようになるまで（ミリ秒）。ジャンルを2回続けて押すと、2回目が同じ場所に出た答えに当たって
 * 誤答になった（いその指摘 2026-12-11）。その間に4択は ふわっと出てくる（問題に変わったことが目でわかる）
 */
const ANSWER_ARM_MS = 450

/** 出てから ANSWER_ARM_MS たつまで false（問題ごとに key で作り直す） */
function useArmed(): boolean {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setArmed(true), ANSWER_ARM_MS)
    return () => clearTimeout(timer)
  }, [])
  return armed
}

export function CommandGrid(props: Props) {
  const phase = props.view.battle.phase
  if (phase === 'question') {
    // 問題ごとに作り直す（押せるまでの時間と、出てくる動きを問題ごとに始めから）。
    // さんすうは ID が★ごとに同じなので、文も key に入れる（べつのみち で替えたときも待ちをかけ直す。M23 の実装レビュー）
    const q = props.view.question
    return <AnswerGrid key={q === null ? '' : `${q.id}|${q.text}`} {...props} />
  }
  return <Grid {...props} armed />
}

function AnswerGrid(props: Props) {
  const armed = useArmed()
  return <Grid {...props} armed={armed} />
}

function Grid({
  view,
  playing,
  changedGenres,
  highlight,
  mode,
  onGenre,
  onShuffle,
  onAnswer,
  armed,
}: Props & { readonly armed: boolean }) {
  const phase = view.battle.phase
  if (phase === 'selectGenre') {
    return (
      <div className="cmd">
        {view.genres.map((g, index) => {
          if (g.genre === null)
            return (
              <ShuffleButton
                key="shuffle"
                rate={view.shuffleRate}
                stars={g.stars}
                mode={mode}
                disabled={playing}
                glow={highlight === 'stars'}
                onClick={onShuffle(index)}
              />
            )
          const glow =
            highlight !== null &&
            typeof highlight === 'object' &&
            'genre' in highlight &&
            highlight.genre === g.genre
          return (
            <button
              key={g.genre}
              data-genre={g.genre}
              data-ally-received={changedGenres?.includes(g.genre) || undefined}
              type="button"
              className={`cbtn gbtn ${glow ? 'q-glow' : ''}`}
              disabled={playing}
              onClick={onGenre(g.genre)}
            >
              <GenreIcon genre={g.genre} />
              <span className="gbtn-name">
                <Ruby text={say(GENRE_TEXT[g.genre].name)} mode={mode} />
                {g.isWeakness ? (
                  <span className="cbtn-tag">
                    <Ruby text={say(BATTLE.weakness)} mode={mode} />
                  </span>
                ) : null}
              </span>
              <span className="choices-rank">
                {g.stars !== null ? (
                  <span className={highlight === 'stars' ? 'q-glow' : ''}>
                    <StarsText stars={g.stars} />
                  </span>
                ) : null}
                {/* 仲間と敵の得意を矢印で区別。増減幅はレベルや丸めで異なる */}
                <AffinityTags choice={g} />
                {/* れんけい を ためている間は、その ジャンルで増える数（M24 の D2・計画レビュー G3） */}
                {g.chainBonus !== null && g.chainBonus > 0 ? (
                  <span className="gbtn-mod gbtn-mod-up">
                    <Ruby text={say(SKILL_BATTLE.strength, { n: g.chainBonus })} mode={mode} />
                  </span>
                ) : null}
              </span>
            </button>
          )
        })}
      </div>
    )
  }
  if ((phase === 'result' || phase === 'won' || phase === 'lost') && !playing) return null
  const answered = phase !== 'question'
  return (
    <div
      className={`cmd ${phase === 'question' ? 'cmd-answers' : ''}`}
      data-armed={armed ? 'true' : 'false'}
    >
      {view.choices.map((c) => {
        const tone =
          c.mark === 'correct'
            ? 'cbtn-correct'
            : c.mark === 'wrong'
              ? 'cbtn-wrong'
              : c.removed
                ? 'cbtn-gone'
                : answered
                  ? 'cbtn-dim'
                  : ''
        return (
          <button
            key={c.text}
            type="button"
            className={`cbtn ${tone}`}
            disabled={answered || c.removed || playing}
            aria-hidden={c.removed ? true : undefined}
            onClick={armed ? onAnswer(c.text) : undefined}
          >
            {c.mark !== null ? (
              <span className="cbtn-mark" role="img" aria-label={c.mark === 'correct' ? '〇' : '×'}>
                {c.mark === 'correct' ? '〇' : '✕'}
              </span>
            ) : null}
            <span className="ruby-lines">
              <Ruby text={c.text} mode={mode} />
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** 元のジャンルを受け取らず、通常の4択と選び星で同じ文を読み上げる。 */
export function ShuffleButton({
  rate,
  stars,
  mode,
  disabled,
  picked,
  glow,
  onClick,
}: {
  readonly rate: number
  readonly stars: Stars | null
  readonly mode: DisplayMode
  readonly disabled?: boolean
  readonly picked?: boolean
  readonly glow?: boolean
  readonly onClick: () => void
}) {
  const label = say(BATTLE.shuffle)
  const rank = stars === null ? '' : `★${stars}`
  const bonus = say(BATTLE.shuffleBonus, { rate })
  return (
    <button
      type="button"
      className={`cbtn gbtn shuffle-btn ${picked ? 'eb-picked' : ''}`}
      disabled={disabled}
      aria-pressed={picked || undefined}
      aria-label={toPlainText(`${label} ${rank} ${bonus}`)}
      onClick={onClick}
    >
      <span className="shuffle-deck" aria-hidden="true">
        <svg aria-hidden="true" viewBox="0 0 52 54" fill="none">
          <rect
            x="5"
            y="10"
            width="29"
            height="38"
            rx="4"
            transform="rotate(-14 19 29)"
            fill="#352474"
            stroke="#ffc56e"
            strokeWidth="2"
          />
          <g transform="rotate(9 29 27)">
            <rect
              x="13"
              y="5"
              width="31"
              height="42"
              rx="4"
              fill="#29154e"
              stroke="#fff5af"
              strokeWidth="2.5"
            />
            <path d="M17 14l5-5h13l5 5v24l-5 5H22l-5-5Z" fill="#6936af" stroke="#e3a4ff" />
            <path
              d="M22 21c0-8 13-9 13-1 0 6-7 5-7 10"
              stroke="#ffe277"
              strokeWidth="4.6"
              strokeLinecap="round"
            />
            <circle cx="28" cy="36" r="2.6" fill="#ffeb93" />
          </g>
          <path
            d="M8 30l2 7 6 2-6 2-2 7-2-7-6-2 6-2ZM43 0l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"
            fill="#fffad4"
          />
        </svg>
      </span>
      <span className="shuffle-heading">
        <span className="gbtn-name">{say(BATTLE.shuffleTitle)}</span>
        <span className={`q-stars ${glow ? 'q-glow' : ''}`} role="img" aria-label={rank}>
          {rank}
        </span>
      </span>
      <span className="shuffle-bonus">
        <Ruby text={bonus} mode={mode} />
      </span>
    </button>
  )
}

/** えらびぼしでも同じ印を使う。両方が得意ならどちらも知らせる。 */
export function AffinityTags({
  choice,
}: {
  readonly choice: { readonly isFavorite: boolean; readonly isResisted: boolean }
}) {
  return (
    <>
      {choice.isFavorite ? (
        <span
          className="gbtn-mod gbtn-mod-up"
          role="img"
          aria-label={toPlainText(say(BATTLE.favoriteUp))}
        >
          ↑
        </span>
      ) : null}
      {choice.isResisted ? (
        <span
          className="gbtn-mod gbtn-mod-down"
          role="img"
          aria-label={toPlainText(say(BATTLE.favoriteDown))}
        >
          ↓
        </span>
      ) : null}
    </>
  )
}
