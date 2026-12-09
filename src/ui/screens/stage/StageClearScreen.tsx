// ステージクリアの画面（M13 の D4）。ボスのいないステージの最後のザコに勝ったら、勝利のまとめの代わりにこの1枚を出す。
// 見出し（ステージ N クリア！）と印 → ごほうびの窓（経験値・レベル・覚えた呪文・はじめての説明・記録の3つの枠）
// → ［次の ステージへ］（大きく）と［ステージ 一覧へ］。クリアの画面（VictoryScreen の ClearScreen）を小さくした形。

import { say } from '../../../text/entry.ts'
import { SPELL_TEXT } from '../../../text/names.ts'
import { OUTCOME, STAGE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Icon } from '../../components/Icon.tsx'
import { rowDelay } from '../../components/OutcomeList.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { UI_TIP } from '../../view/battleView.ts'
import { outcomeView } from '../../view/outcomeView.ts'
import { stageClearSummary } from '../../view/stageView.ts'
import { OverScreen } from '../OverScreen.tsx'
import { type PlayProps, sendGame } from '../shared.ts'
import { GainRow, RecordTile } from '../VictoryScreen.tsx'

export function StageClearScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const view = outcomeView(save, ctx)
  const summary = stageClearSummary(save, ctx)
  if (view === null || summary === null) return null
  const cleared = view.cleared
  const records = cleared?.newRecords ?? []
  const badges = [
    cleared?.firstClear ? say(OUTCOME.firstClear) : null,
    cleared?.noDamage ? say(OUTCOME.recordNoDamage) : null,
  ].filter((text): text is string => text !== null)
  // はじめてのステージクリアで1回だけ「HP と MP が元に戻る」（見たことは reducer が次の行動で記録する）
  const showTip = !save.tutorial.seenTips.includes(UI_TIP.stageClear)
  let d = 0
  return (
    <OverScreen area={view.area} isBoss={false} catalog={ctx.content.art} ray>
      <div className="clr stc">
        <header className="clr-head">
          <h1 className="over-title ruby-lines">
            <Ruby text={say(STAGE.cleared, { n: view.stageIndex + 1 })} mode={mode} />
          </h1>
          {badges.length > 0 ? (
            <p className="clr-badges">
              {badges.map((text) => (
                <span key={text} className="chip chip-praise">
                  <Ruby text={text} mode={mode} />
                </span>
              ))}
            </p>
          ) : null}
          <p className="over-sub">
            <Ruby text={say(STAGE.defeatedCount, { n: summary.defeated })} mode={mode} />
          </p>
        </header>
        <Window className="reward clr-card">
          {view.levelUp !== null ? (
            <GainRow
              tone="lv"
              d={d++}
              mark={
                <>
                  <small>Lv</small>
                  {view.levelUp.to}
                </>
              }
              title={<Ruby text={say(OUTCOME.levelUpShort)} mode={mode} />}
              sub={
                <>
                  <Ruby text={say(OUTCOME.exp, { exp: summary.exp })} mode={mode} />
                  {'　'}
                  <Ruby
                    text={say(OUTCOME.growth, {
                      hp: view.levelUp.maxHpGain,
                      mp: view.levelUp.maxMpGain,
                    })}
                    mode={mode}
                  />
                </>
              }
            />
          ) : (
            <GainRow
              tone="exp"
              d={d++}
              mark={<Icon name="star" />}
              title={<Ruby text={say(OUTCOME.exp, { exp: summary.exp })} mode={mode} />}
              sub={
                <Ruby
                  text={
                    view.toNextLevel === null
                      ? say(OUTCOME.maxLevel)
                      : say(OUTCOME.nextLevel, { exp: view.toNextLevel })
                  }
                  mode={mode}
                />
              }
            />
          )}
          {view.spellsLearned.map((spell) => (
            <GainRow
              key={spell}
              tone="spell"
              d={d++}
              mark={<Icon name="spell" />}
              title={
                <Ruby
                  text={say(OUTCOME.spellLearned, { spell: say(SPELL_TEXT[spell].name) })}
                  mode={mode}
                />
              }
              sub={<Ruby text={say(SPELL_TEXT[spell].learned)} mode={mode} />}
            />
          ))}
          {showTip ? (
            <p className="rline stc-tip ruby-lines" style={rowDelay(d++)}>
              <Ruby text={say(STAGE.healTip)} mode={mode} />
            </p>
          ) : null}
          {cleared !== null ? (
            <div className="rgrid clr-grid" style={rowDelay(d++)}>
              <RecordTile
                icon="combo"
                value={cleared.combo}
                label={say(OUTCOME.gridCombo)}
                isNew={records.includes('bestCombo')}
                mode={mode}
              />
              <RecordTile
                icon="crown"
                value={
                  <>
                    {cleared.questions}
                    <small>
                      <Ruby text={say(OUTCOME.questionsUnit)} mode={mode} />
                    </small>
                  </>
                }
                label={say(OUTCOME.gridFewest)}
                isNew={records.includes('fewestQuestions')}
                mode={mode}
              />
              <RecordTile
                icon="shield"
                value={cleared.noDamage ? '〇' : '－'}
                label={say(STAGE.noDamageMark)}
                isNew={records.includes('noDamageClear')}
                mode={mode}
              />
            </div>
          ) : null}
        </Window>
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
