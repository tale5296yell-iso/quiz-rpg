// コマンドの段（M9 の D4）：ジャンル4択・選択肢4択・結果表示の［つぎへ］。高さは2段（56px×2）で変えない。
// 再生中の入力は App の全面のボタンが受けるので、ここは見た目だけ disabled にする。

import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { OUTCOME } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { GenreIcon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import type { BattleView, Highlight } from '../../view/battleView.ts'
import { StarsText } from './MessageWindow.tsx'

type Props = {
  readonly view: BattleView
  readonly playing: boolean
  readonly highlight: Highlight
  readonly mode: DisplayMode
  readonly onGenre: (genre: BattleView['genres'][number]['genre']) => () => void
  readonly onAnswer: (choice: string) => () => void
  readonly onNext: () => void
  /** ザコに勝ったとき：次がボスか、ボスまでの残り（M3 の D31） */
  readonly win: { readonly bossNext: boolean; readonly left: number | null } | null
}

export function CommandGrid({
  view,
  playing,
  highlight,
  mode,
  onGenre,
  onAnswer,
  onNext,
  win,
}: Props) {
  const phase = view.battle.phase
  if (phase === 'selectGenre') {
    return (
      <div className="cmd">
        {view.genres.map((g) => {
          const glow =
            highlight !== null && typeof highlight === 'object' && highlight.genre === g.genre
          return (
            <button
              key={g.genre}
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
              {g.stars !== null ? (
                <span className={highlight === 'stars' ? 'q-glow' : ''}>
                  <StarsText stars={g.stars} />
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    )
  }
  // 結果表示・決着の後は、演出が終わったら［つぎへ］（上の段に答え・ボスまでの残り）
  const done = phase === 'result' || phase === 'won' || phase === 'lost'
  if (done && !playing) {
    const result = view.result
    let info: string | null = null
    if (win !== null) {
      info =
        win.left === null
          ? null
          : win.bossNext || win.left === 0
            ? say(BATTLE.bossNext)
            : say(BATTLE.bossAhead, { n: win.left })
    } else if (result !== null && phase === 'result') {
      info = say(BATTLE.answerInfo, { choice: result.correctChoice })
    }
    const label =
      win === null ? say(BATTLE.next) : say(win.bossNext ? OUTCOME.advanceBoss : OUTCOME.advance)
    return (
      <div className="cmd">
        {info !== null ? (
          <div className="cmd-info ruby-lines">
            <Ruby text={info} mode={mode} />
          </div>
        ) : (
          <div className="cmd-info cmd-info-empty" aria-hidden="true" />
        )}
        <CmdButton variant="primary" wide go onClick={onNext}>
          <Ruby text={label} mode={mode} />
        </CmdButton>
      </div>
    )
  }
  const answered = phase !== 'question'
  return (
    <div className="cmd">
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
            onClick={onAnswer(c.text)}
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
