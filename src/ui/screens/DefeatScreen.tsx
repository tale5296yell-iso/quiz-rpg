// 敗北の画面（design.md 4.10・4.2、M3 の 2.4・D4）。
// 負けても育ったこと（経験値・レベルアップ・覚えた呪文）を先に見せ、次の手を選ばせる。
// ボス：［もういちど ボスへ］［いりぐちから きたえる］、小さく［エリアを でる］。2連敗で「もういちど ボスへ」を強調する。
// ザコ：［もういちど はじめから］、小さく［エリアを でる］。
// 連敗が続き、のんびりでなければ「のんびりに してみる？」と提案する（主なボタンの下に置き、最初に目に入るボタンにしない）。

import { useState } from 'react'
import { say } from '../../text/entry.ts'
import { DEFEAT } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { LearnedSpells, OutcomeList } from '../components/OutcomeList.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { outcomeView } from '../view/outcomeView.ts'
import { type PlayProps, sendGame } from './shared.ts'

export function DefeatScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const view = outcomeView(save, ctx)
  // 提案を受けて「のんびり」にしたら、その場で「したよ」を出す（save からは提案が消えるため）
  const [relaxedDone, setRelaxedDone] = useState(false)
  if (view === null) return null
  const recommend = view.isBoss && view.advice.recommendRetry
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-3 p-4">
      <h1 className="text-ui ruby-lines text-2xl font-bold">
        <Ruby text={say(DEFEAT.lost)} mode={mode} />
      </h1>
      {view.isBoss && view.exp > 0 ? (
        // ボスに負けても経験値をもらえたこと（負けても育った）を、因果といっしょに先に見せる
        <p className="text-ui ruby-lines rounded-2xl bg-emerald-50 px-3 py-2 text-lg font-bold text-emerald-800">
          <Ruby text={say(DEFEAT.expFromBoss)} mode={mode} />
        </p>
      ) : null}
      <LearnedSpells view={view} mode={mode} />
      <OutcomeList view={view} mode={mode} />
      <p className="text-ui ruby-lines text-base">
        <Ruby text={say(DEFEAT.keepGrowth)} mode={mode} />
      </p>
      {view.isBoss && view.enemyHpLeft !== null ? (
        <p className="text-ui text-lg font-bold">
          <Ruby text={say(DEFEAT.bossHpLeft, { hp: view.enemyHpLeft })} mode={mode} />
        </p>
      ) : null}
      {view.isBoss ? (
        <>
          <div
            className={
              recommend ? 'flex flex-col gap-1 rounded-3xl border-4 border-amber-400 p-2' : ''
            }
          >
            {recommend ? (
              <p className="text-ui px-2 font-bold text-amber-800">
                👍 <Ruby text={say(DEFEAT.recommended)} mode={mode} />
              </p>
            ) : null}
            <Button
              className="w-full"
              glow={recommend}
              onClick={guard(() => sendGame(dispatch, save, [{ type: 'retryBoss' }]))}
            >
              <Ruby text={say(DEFEAT.retryBoss)} mode={mode} />
            </Button>
          </div>
          <Button
            variant="secondary"
            onClick={guard(() => sendGame(dispatch, save, [{ type: 'restartArea' }]))}
          >
            <Ruby text={say(DEFEAT.walk)} mode={mode} />
          </Button>
        </>
      ) : (
        <Button onClick={guard(() => sendGame(dispatch, save, [{ type: 'restartArea' }]))}>
          <Ruby text={say(DEFEAT.restart)} mode={mode} />
        </Button>
      )}
      {view.advice.suggestRelaxed || relaxedDone ? (
        <section className="flex flex-col gap-2 rounded-3xl border-2 border-sky-300 bg-sky-50 p-3">
          {relaxedDone ? (
            <p className="text-ui font-bold">
              〇 <Ruby text={say(DEFEAT.relaxedDone)} mode={mode} />
            </p>
          ) : (
            <>
              <p className="text-ui ruby-lines font-bold">
                <Ruby text={say(DEFEAT.suggestRelaxed)} mode={mode} />
              </p>
              <Button
                variant="secondary"
                onClick={guard(() => {
                  dispatch({ type: 'setDifficulty', difficulty: 'relaxed', now: Date.now() })
                  setRelaxedDone(true)
                })}
              >
                <Ruby text={say(DEFEAT.toRelaxed)} mode={mode} />
              </Button>
            </>
          )}
        </section>
      ) : null}
      <Button
        variant="quiet"
        className="text-base"
        onClick={guard(() => sendGame(dispatch, save, [{ type: 'exit' }]))}
      >
        <Ruby text={say(DEFEAT.exit)} mode={mode} />
      </Button>
    </main>
  )
}
