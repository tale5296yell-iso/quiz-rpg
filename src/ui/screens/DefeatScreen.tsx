// 敗北の画面（design.md 4.10・4.2、M3 の 2.4・D4）。
// 負けても育ったこと（経験値・レベルアップ・覚えた呪文）を先に見せ、次の手を選ばせる。
// ボス：［もういちど ボスへ］［いりぐちから きたえる］、小さく［エリアを でる］。2連敗で「もういちど ボスへ」を強調する。
// ザコ：［もういちど はじめから］、小さく［エリアを でる］。
// 連敗が続き、のんびりでなければ「のんびりに してみる？」と提案する（主なボタンの下に置き、最初に目に入るボタンにしない）。

import { useState } from 'react'
import { say } from '../../text/entry.ts'
import { DEFEAT } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { LearnedSpells, OutcomeList } from '../components/OutcomeList.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { outcomeView } from '../view/outcomeView.ts'
import { OverScreen } from './OverScreen.tsx'
import { type PlayProps, sendGame } from './shared.ts'

export function DefeatScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const view = outcomeView(save, ctx)
  // 提案を受けて「のんびり」にしたら、その場で「したよ」を出す（save からは提案が消えるため）
  const [relaxedDone, setRelaxedDone] = useState(false)
  if (view === null) return null
  const recommend = view.isBoss && view.advice.recommendRetry
  return (
    <OverScreen area={view.area} isBoss={view.isBoss} catalog={ctx.content.art} lose>
      <h1 className="over-title ruby-lines">
        <Ruby text={say(DEFEAT.lost)} mode={mode} />
      </h1>
      {view.isBoss && view.exp > 0 ? (
        // ボスに負けても経験値をもらえたこと（負けても育った）を、因果といっしょに先に見せる
        <p className="over-sub ruby-lines">
          <Ruby text={say(DEFEAT.expFromBoss)} mode={mode} />
        </p>
      ) : null}
      <LearnedSpells view={view} mode={mode} />
      <OutcomeList view={view} mode={mode} />
      {view.isBoss && view.enemyHpLeft !== null ? (
        <p className="over-sub">
          <Ruby text={say(DEFEAT.bossHpLeft, { hp: view.enemyHpLeft })} mode={mode} />
        </p>
      ) : null}
      <p className="over-sub ruby-lines msg-em">
        <Ruby text={say(DEFEAT.keepGrowth)} mode={mode} />
      </p>
      {view.isBoss ? (
        <>
          <div className={recommend ? 'flex flex-col gap-1' : ''}>
            {recommend ? (
              <p className="msg-em px-2 font-bold">
                👍 <Ruby text={say(DEFEAT.recommended)} mode={mode} />
              </p>
            ) : null}
            <CmdButton
              variant="primary"
              wide
              glow={recommend}
              onClick={guard(() => sendGame(dispatch, save, [{ type: 'retryBoss' }]))}
            >
              <Ruby text={say(DEFEAT.retryBoss)} mode={mode} />
            </CmdButton>
          </div>
          <CmdButton
            wide
            onClick={guard(() => sendGame(dispatch, save, [{ type: 'restartStage' }]))}
          >
            <Ruby text={say(DEFEAT.walk)} mode={mode} />
          </CmdButton>
        </>
      ) : (
        <CmdButton
          variant="primary"
          wide
          onClick={guard(() => sendGame(dispatch, save, [{ type: 'restartStage' }]))}
        >
          <Ruby text={say(DEFEAT.restart)} mode={mode} />
        </CmdButton>
      )}
      {view.advice.suggestRelaxed || relaxedDone ? (
        <Window className="reward">
          {relaxedDone ? (
            <p className="rline">
              〇 <Ruby text={say(DEFEAT.relaxedDone)} mode={mode} />
            </p>
          ) : (
            <>
              <p className="rline ruby-lines">
                <Ruby text={say(DEFEAT.suggestRelaxed)} mode={mode} />
              </p>
              <CmdButton
                onClick={guard(() => {
                  dispatch({ type: 'setDifficulty', difficulty: 'relaxed', now: Date.now() })
                  setRelaxedDone(true)
                })}
              >
                <Ruby text={say(DEFEAT.toRelaxed)} mode={mode} />
              </CmdButton>
            </>
          )}
        </Window>
      ) : null}
      <CmdButton
        variant="quiet"
        onClick={guard(() => sendGame(dispatch, save, [{ type: 'exit' }]))}
      >
        <Ruby text={say(DEFEAT.exit)} mode={mode} />
      </CmdButton>
    </OverScreen>
  )
}
