// ステージクリアの画面（M13 の D4、M15 の D8 で4つの画面の骨組みにそろえた）。
// ボスのいないステージの最後のザコに勝ったら、勝利のまとめの代わりにこの1枚を出す。
// 見出し（ステージ N クリア！）と印 → 主役：倒した数のメダル → ごほうびの窓（経験値・レベル・覚えた呪文・次のレベルまで・
// はじめての説明・ミッションの王冠3つ）→ ［次の ステージへ］（大きく）と［ステージ 一覧へ］。

import { say } from '../../../text/entry.ts'
import { STAGE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import {
  clearBadges,
  growthRows,
  RewardCard,
  RewardHead,
  rowDelay,
} from '../../components/Reward.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { UI_TIP } from '../../view/battleView.ts'
import { outcomeView, stageLevelUps } from '../../view/outcomeView.ts'
import { missionsAfterClear, stageClearSummary } from '../../view/stageView.ts'
import { OverScreen } from '../OverScreen.tsx'
import { type PlayProps, sendGame } from '../shared.ts'
import { MissionList } from './Missions.tsx'

export function StageClearScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const base = outcomeView(save, ctx)
  // レベルアップは、このステージで上がった子ぜんぶ（最後の戦闘の分だけでなく。いその指摘）
  const view =
    base === null ? null : { ...base, levelUps: stageLevelUps(save, ctx) ?? base.levelUps }
  const summary = stageClearSummary(save, ctx)
  const missions = missionsAfterClear(save, ctx)
  if (view === null || summary === null) return null
  // はじめてのステージクリアで1回だけ「HP と MP が元に戻る」（見たことは reducer が次の行動で記録する）
  const showTip = !save.tutorial.seenTips.includes(UI_TIP.stageClear)
  const growth = growthRows(view, mode, {
    exp: summary.exp,
    spells: true,
    cooldown: (spell) => ctx.balance.spells[spell].cooldown,
    catalog: ctx.content.art,
  })
  let d = growth.next
  return (
    <OverScreen area={view.area} isBoss={false} catalog={ctx.content.art} ray>
      <div className="clr stc">
        <RewardHead
          title={say(STAGE.cleared, { n: view.stageIndex + 1 })}
          badges={clearBadges(view)}
          mode={mode}
        />
        {/* 倒した数の丸は出さない（下のボタンが見切れてスクロールが要ったため。いその指摘 2026-12-11） */}
        <RewardCard>
          {growth.rows}
          {showTip ? (
            <p className="rline stc-tip ruby-lines" style={rowDelay(d++)}>
              <Ruby text={say(STAGE.healTip)} mode={mode} />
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
          <CmdButton
            variant="primary"
            wide
            go
            onClick={guard(() => sendGame(dispatch, save, [{ type: 'nextStage' }]))}
          >
            <Ruby text={say(STAGE.nextStage)} mode={mode} />
          </CmdButton>
          <CmdButton wide onClick={guard(() => sendGame(dispatch, save, [{ type: 'exit' }]))}>
            <Ruby text={say(STAGE.toList)} mode={mode} />
          </CmdButton>
        </div>
      </div>
    </OverScreen>
  )
}
