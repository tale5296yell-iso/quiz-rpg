// ステージクリアの画面（M13 の D4、M15 の D8 で4つの画面の骨組みにそろえた）。
// ボスのいないステージの最後のザコに勝ったら、勝利のまとめの代わりにこの1枚を出す。
// 見出し（ステージ N クリア！）と印 → 主役：倒した数のメダル → ごほうびの窓（経験値・レベル・覚えた呪文・次のレベルまで・
// はじめての説明・ミッションの王冠3つ）→ ［次の ステージへ］（大きく）と［ステージ 一覧へ］。
// M20 の D7：森のステージ1のクリアで、まだ笛をもらっていなければ、ボタンを押したときに先に母の窓 → 1回目の笛。
// 笛の結果の窓を閉じたら、押したボタンの行き先へ進む（笛で events が置き換わり、まとめは出せなくなるため）。
// D3：笛をもらっていて かけらが足りれば「笛で 呼べるよ（ステージ一覧で）」の一言。

import { useEffect, useState } from 'react'
import type { ActionBody } from '../../../game/run.ts'
import { say } from '../../../text/entry.ts'
import { STAGE, TRAINING, WHISTLE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import {
  clearBadges,
  growthRows,
  RewardCard,
  RewardHead,
  rowDelay,
} from '../../components/Reward.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { areaSeed } from '../../device/ids.ts'
import { playKey } from '../../state/appState.ts'
import { UI_TIP } from '../../view/battleView.ts'
import { outcomeView, stageLevelUps } from '../../view/outcomeView.ts'
import { missionsAfterClear, stageClearSummary } from '../../view/stageView.ts'
import { showsFeatherFirst } from '../../view/trainingView.ts'
import {
  firstWhistlePrompt,
  STAR_DROPS,
  stageClearWhistleHint,
  starGain,
} from '../../view/whistleView.ts'
import { OverScreen } from '../OverScreen.tsx'
import { enterTraining, type PlayProps, sendGame } from '../shared.ts'
import { WhistleGift } from '../whistle/WhistleGift.tsx'
import { WhistleIcon } from '../whistle/WhistleIcon.tsx'
import { MissionList } from './Missions.tsx'

export function StageClearScreen({
  state,
  save,
  ctx,
  dispatch,
  guard,
  fixedSeed,
  story,
}: PlayProps) {
  const mode = save.profile.display
  // 母の窓の後に進む先（押したボタン）。笛の結果を見終えたら送る
  const [pending, setPending] = useState<ActionBody | null>(null)
  const giftOpen = pending !== null && firstWhistlePrompt(save, ctx)
  const whistleDone = pending !== null && !giftOpen && state.whistleSeen === playKey(save)
  useEffect(() => {
    if (!whistleDone || pending === null) return
    setPending(null)
    sendGame(dispatch, save, [pending])
  }, [whistleDone, pending, dispatch, save])
  const press = (body: ActionBody) => {
    if (firstWhistlePrompt(save, ctx)) setPending(body)
    else sendGame(dispatch, save, [body])
  }
  const gift = giftOpen ? (
    <WhistleGift
      ctx={ctx}
      mode={mode}
      guard={guard}
      story={story}
      onBlow={guard(() =>
        sendGame(dispatch, save, [
          { type: 'firstWhistle', seed: areaSeed(fixedSeed, save.eventSeq) },
        ]),
      )}
    />
  ) : null
  const base = outcomeView(save, ctx)
  // レベルアップは、このステージで上がった子ぜんぶ（最後の戦闘の分だけでなく。いその指摘）
  const view =
    base === null ? null : { ...base, levelUps: stageLevelUps(save, ctx) ?? base.levelUps }
  const summary = stageClearSummary(save, ctx)
  const missions = missionsAfterClear(save, ctx)
  if (view === null || summary === null) return gift
  // 修行クリア（番号がない）：見出しと、上のボタンだけが変わる（M21 の D5）
  const { stageIndex } = view
  const training = stageIndex === null
  const { feathers } = save.progress
  const hint = stageClearWhistleHint(save, view.area, ctx)
  // はじめてのステージクリアで1回だけ「HP と MP が元に戻る」（見たことは reducer が次の行動で記録する）
  const showTip = !training && !save.tutorial.seenTips.includes(UI_TIP.stageClear)
  // 金の はねの使い道（2回目のクリアで1回だけ。M21 の D4）
  const tip = showTip
    ? STAGE.healTip
    : showsFeatherFirst(save, view.area, ctx)
      ? TRAINING.featherFirst
      : null
  const star = story === null ? null : starGain(save, view.stageShards, ctx)
  const growth = growthRows(view, mode, {
    exp: summary.exp,
    spells: true,
    cooldown: (spell) => ctx.balance.spells[spell].cooldown,
    catalog: ctx.content.art,
    shards: view.stageShards,
    star:
      story !== null && star !== null ? (
        <story.WhistleStar fill={star.to} from={star.from} drops={STAR_DROPS} />
      ) : undefined,
    feathers: view.feathers,
    stage: true,
  })
  let d = growth.next
  return (
    <OverScreen area={view.area} isBoss={false} catalog={ctx.content.art} ray>
      <div className="clr stc">
        <RewardHead
          title={
            stageIndex === null ? say(TRAINING.cleared) : say(STAGE.cleared, { n: stageIndex + 1 })
          }
          badges={clearBadges(view)}
          mode={mode}
        />
        {/* 倒した数の丸は出さない（下のボタンが見切れてスクロールが要ったため。いその指摘 2026-12-11） */}
        <RewardCard>
          {growth.rows}
          {tip !== null ? (
            <p className="rline stc-tip ruby-lines" style={rowDelay(d++)}>
              <Ruby text={say(tip)} mode={mode} />
            </p>
          ) : null}
          {/* ミッションの王冠3つ（新しく取った王冠に「ゲット！」。M13 の 7.2） */}
          {missions !== null ? (
            <MissionList
              missions={missions}
              mode={mode}
              className="mission-list-clear rline"
              style={rowDelay(d++)}
            />
          ) : null}
        </RewardCard>
        <div className="stc-btns">
          {!training ? (
            <CmdButton
              variant="primary"
              wide
              go
              onClick={guard(() => press({ type: 'nextStage' }))}
            >
              <Ruby text={say(STAGE.nextStage)} mode={mode} />
            </CmdButton>
          ) : feathers > 0 ? (
            // はねが残っていれば、同じ顔ぶれで すぐ次の修行へ
            <CmdButton
              variant="primary"
              wide
              onClick={guard(() =>
                enterTraining(
                  dispatch,
                  save,
                  view.area.id,
                  fixedSeed,
                  (save.run?.members ?? []).map((m) => m.id),
                  true,
                ),
              )}
            >
              <span className="tr-again">
                <Ruby text={say(TRAINING.again)} mode={mode} />
                <small>
                  <Ruby text={say(TRAINING.againLeft, { n: feathers })} mode={mode} />
                </small>
              </span>
            </CmdButton>
          ) : null}
          {/* 笛が吹けるときは、［ステージ一覧へ］に笛の絵と吹き出しを付けて目立たせる（いその指摘「全く目に入らない」2026-12-12） */}
          <CmdButton
            wide
            className={hint ? 'stc-to-list stc-to-list-whistle' : 'stc-to-list'}
            onClick={guard(() => press({ type: 'exit' }))}
          >
            {!hint ? null : story === null ? (
              <WhistleIcon className="stc-btn-whistle" />
            ) : (
              <story.WhistleStar fill={1} />
            )}
            <Ruby text={say(STAGE.toList)} mode={mode} />
          </CmdButton>
          {hint ? (
            <p className="stage-clear-whistle stc-whistle-tip ruby-lines" role="status">
              <Ruby text={say(WHISTLE.clearHint)} mode={mode} />
            </p>
          ) : null}
        </div>
        {gift}
      </div>
    </OverScreen>
  )
}
