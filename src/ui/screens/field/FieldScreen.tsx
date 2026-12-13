// 再開したときのフィールド（M10 の D2。run がフィールドにある＝読み込み直したときだけ出る。ふだんは止まらない）。
// 一人称の道の上に、仲間の顔と HP（M19 の D12）、［いやし］、［設定］（撤退は設定から確かめつき。M4 の D9）、［進む］を置く。

import { toPlainText } from '../../../data/furigana.ts'
import { canCast, learnedSpellsOf, spellCooldownOf } from '../../../game/spells.ts'
import { stageNumber } from '../../../game/stages.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { FIELD } from '../../../text/field.ts'
import { SPELL_TEXT } from '../../../text/names.ts'
import { COMMON } from '../../../text/screens.ts'
import { Bar } from '../../components/Bar.tsx'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { nextIsBoss } from '../../view/outcomeView.ts'
import { missionsNow, runMembers } from '../../view/stageView.ts'
import { type PlayProps, sendGame } from '../shared.ts'
import { StageMissionsButton } from '../stage/Missions.tsx'
import { FieldStage } from './FieldStage.tsx'

export function FieldScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const run = save.run
  if (run === null) return null
  const mode = save.profile.display
  const area = ctx.index.areaById.get(run.areaId)
  // ミッションの王冠の札（上の帯の右。M13 の 7.2）
  const missions = missionsNow(save, ctx)
  const boss = nextIsBoss(save, ctx)
  const iyashi = learnedSpellsOf(save, ctx.balance).includes('iyashi')
  const castable = canCast(save, 'iyashi', ctx)
  const wait = spellCooldownOf(save, 'iyashi')
  const members = runMembers(save, ctx)
  return (
    <main className="q-screen q-root field-screen">
      <FieldStage
        area={area}
        stageIndex={stageNumber(run)}
        zakoCount={run.zakoIds.length}
        nextIndex={run.defeatedCount}
        catalog={ctx.content.art}
        mode={mode}
        topRight={
          missions === null ? null : (
            <StageMissionsButton missions={missions} mode={mode} guard={guard} />
          )
        }
      >
        <div className="field-hud field-hud-resume">
          <Window className="field-status" boss={boss}>
            <p className="field-status-name">{save.profile.name}</p>
            {members.map((m) => (
              <div key={m.id} className="status-row field-member">
                <span className="status-num">
                  <Ruby text={m.monster.name} mode={mode} />
                  <small> Lv{m.level}</small>
                </span>
                <span className="field-member-hp">
                  <Bar value={m.hp} max={m.maxHp} tone="hp" />
                  <small>
                    {m.hp}/{m.maxHp}
                  </small>
                </span>
              </div>
            ))}
            <p className="field-status-msg ruby-lines">
              <Ruby text={say(boss ? FIELD.resumeBoss : FIELD.resume)} mode={mode} />
            </p>
          </Window>
          <div className="field-cmds">
            <CmdButton
              onClick={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
              label={toPlainText(say(COMMON.settings))}
            >
              <Icon name="gear" />
            </CmdButton>
            {iyashi ? (
              // フィールドで いやし（HP が減っているときだけ押せる。M7 の D4）
              <CmdButton
                disabled={!castable}
                glow={castable ? 'green' : false}
                onClick={guard(() =>
                  sendGame(dispatch, save, [{ type: 'castSpell', spell: 'iyashi' }], 'menu'),
                )}
              >
                <Icon name="heal" />
                <span className="field-cmd-label">
                  <Ruby text={say(SPELL_TEXT.iyashi.name)} mode={mode} />
                  {wait > 0 ? (
                    <small>
                      <Ruby text={say(BATTLE.spellWait, { n: wait })} mode={mode} />
                    </small>
                  ) : null}
                </span>
              </CmdButton>
            ) : null}
            <CmdButton
              variant="primary"
              go
              className="field-go"
              onClick={guard(() => sendGame(dispatch, save, [{ type: 'advance' }]))}
            >
              <Ruby text={say(boss ? FIELD.advanceBoss : FIELD.advance)} mode={mode} />
            </CmdButton>
          </div>
        </div>
      </FieldStage>
    </main>
  )
}
