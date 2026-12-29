// 敗北の画面（design.md 4.10・4.2、M3 の 2.4・D4）。
// 負けても育ったこと（経験値・レベルアップ・覚えた呪文）を先に見せ、次の手を選ばせる。
// M15 の D8：勝利の画面と同じ骨組み（見出し → 主役 → ごほうびの窓1つ → ボタン）。型の例外として、
// 主役は「ここまで 削った」（ボス）か、そのステージで倒した数（ザコ）。ボタンの使い分け（4.10）は残す。
// ボス：［もういちど ボスへ］［いりぐちから きたえる］、小さく［エリアを でる］。2連敗で「もういちど ボスへ」を強調する。
// ザコ：［もういちど はじめから］、小さく［エリアを でる］。
// 連敗が続き、のんびりでなければ「のんびりに してみる？」と提案する（主なボタンの下に置き、最初に目に入るボタンにしない）。

import { useState } from 'react'
import { say } from '../../text/entry.ts'
import { DEFEAT, TRAINING } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import {
  DealtBar,
  DefeatedMedals,
  growthRows,
  RewardCard,
  RewardHead,
} from '../components/Reward.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { isSaving } from '../state/storageView.ts'
import { outcomeView } from '../view/outcomeView.ts'
import { ExitConfirm } from './ExitConfirm.tsx'
import { OverScreen } from './OverScreen.tsx'
import { type PlayProps, sendGame } from './shared.ts'

export function DefeatScreen({ state, save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const view = outcomeView(save, ctx)
  // 提案を受けて「のんびり」にしたら、その場で「したよ」を出す（save からは提案が消えるため）
  const [relaxedDone, setRelaxedDone] = useState(false)
  // 修行から出る前の確かめ（金の はねが戻らないことを先に知らせる。M21 の D2）
  const [leaving, setLeaving] = useState(false)
  if (view === null) return null
  const training = view.stageIndex === null
  const exit = guard(() => sendGame(dispatch, save, [{ type: 'exit' }]))
  const recommend = view.isBoss && view.advice.recommendRetry
  const suggestParty =
    recommend &&
    save.profile.difficulty === 'relaxed' &&
    save.progress.companions.length > save.progress.party.length
  const showRetryNote = recommend || view.retryRate !== null
  const growth = growthRows(view, mode, {
    exp: view.exp,
    spells: true,
    cooldown: (spell) => ctx.balance.spells[spell].cooldown,
    catalog: ctx.content.art,
    shards: view.stageShards,
  })
  return (
    <OverScreen
      area={view.area}
      isBoss={view.isBoss}
      stageIndex={view.stageIndex}
      catalog={ctx.content.art}
      lose
    >
      <div className="clr stc dft">
        {/* 「経験値は 減らないよ」の安心の一言を先に（4.10）。ボスに負けても経験値をもらえたら、その因果も */}
        <RewardHead
          title={say(DEFEAT.lost)}
          sub={
            <Ruby
              text={say(view.isBoss && view.exp > 0 ? DEFEAT.expFromBoss : DEFEAT.keepGrowth)}
              mode={mode}
            />
          }
          mode={mode}
        />
        {view.isBoss && view.dealtRatio !== null && view.enemyHpLeft !== null ? (
          <DealtBar
            ratio={view.dealtRatio}
            caption={say(DEFEAT.dealt)}
            sub={say(DEFEAT.bossHpLeft, { hp: view.enemyHpLeft })}
            mode={mode}
          />
        ) : !view.isBoss ? (
          <DefeatedMedals
            count={view.progress.defeated}
            total={view.progress.stages}
            caption={say(training ? TRAINING.wonCount : DEFEAT.zakoDefeated, {
              n: view.progress.defeated,
            })}
            mode={mode}
          />
        ) : null}
        <RewardCard>
          {growth.rows}
          {training ? (
            <p className="rline ruby-lines msg-em">
              <Ruby text={say(TRAINING.retryNote)} mode={mode} />
            </p>
          ) : null}
          {view.isBoss && view.exp > 0 ? (
            <p className="rline ruby-lines msg-em">
              <Ruby text={say(DEFEAT.keepGrowth)} mode={mode} />
            </p>
          ) : null}
          {suggestParty ? (
            <p className="rline ruby-lines msg-em">
              <Ruby text={say(DEFEAT.partyHint)} mode={mode} />
            </p>
          ) : null}
        </RewardCard>
        {view.isBoss ? (
          <>
            <div className={showRetryNote ? 'flex flex-col gap-1' : ''}>
              {showRetryNote ? (
                <p className="msg-em px-2 font-bold">
                  {recommend ? (
                    <>
                      👍 <Ruby text={say(DEFEAT.recommended)} mode={mode} />
                    </>
                  ) : null}
                  {view.retryRate === null ? null : (
                    <span className="retry-preview ruby-lines">
                      <Ruby text={say(DEFEAT.retryPower, { rate: view.retryRate })} mode={mode} />
                    </span>
                  )}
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
            <Ruby text={say(training ? TRAINING.retry : DEFEAT.restart)} mode={mode} />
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
        <CmdButton variant="quiet" onClick={training ? guard(() => setLeaving(true)) : exit}>
          <Ruby text={say(DEFEAT.exit)} mode={mode} />
        </CmdButton>
        {leaving ? (
          <ExitConfirm
            mode={mode}
            training
            saving={isSaving(state)}
            onStay={guard(() => setLeaving(false))}
            onLeave={exit}
          />
        ) : null}
      </div>
    </OverScreen>
  )
}
