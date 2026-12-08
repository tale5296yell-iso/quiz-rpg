// 勝利の画面と「戦闘の間」（design.md 6.1、M3 の D2、M9 の D11・D15）。
// ザコに勝ったときは、ふだんは戦闘画面のまま結果をまとめる（D31）。この画面に来るのは、呪文を覚えたときだけ：
// 呪文の説明をいちばん上に大きく出し、［次へ］（next）でタップを待つ。next の後はフィールドで止まる（M7 の D5）。
// フィールド（battle が null。v0.1 の「戦闘の間」）では、進み具合と、いやし・［すすむ］（advance）・［設定］を出す
// （撤退は設定から確かめつき。M4 の D9）。見た目は戦闘に合わせるだけで、一人称のフィールドは M10。
// ボスに勝ったら、クリアの画面：1画面に収め、スクロールさせない（ユーザーの指摘で作り直した、2026-12-09）。
//   見出し（○○ クリア！）と印（はじめて・ノーダメージ）→ 倒したボスの絵（主役）→ ごほうびの窓1つ
//   （育ったこと → 覚えた呪文 → 記録の3つの枠。しんきろく は枠に札）→［つぎへ］。
//   ボスの説明・弱点は図鑑で読む。窓を1つにして、言っていることを「この冒険で 手に入れたもの」にそろえる。

import type { ReactNode } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import type { ActionBody } from '../../game/run.ts'
import { playerStatus } from '../../game/save.ts'
import { canCast } from '../../game/spells.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { COMMON, OUTCOME } from '../../text/screens.ts'
import { Bar } from '../components/Bar.tsx'
import { CmdButton } from '../components/CmdButton.tsx'
import { Icon, type IconName } from '../components/Icon.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { LearnedSpells, OutcomeList, rowDelay } from '../components/OutcomeList.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { nextIsBoss, type OutcomeView, outcomeView } from '../view/outcomeView.ts'
import { OverScreen } from './OverScreen.tsx'
import { type PlayProps, sendGame } from './shared.ts'

function Progress({ save, ctx }: { readonly save: Save; readonly ctx: GameContext }) {
  const run = save.run
  if (run === null) return null
  const area = ctx.index.areaById.get(run.areaId)
  if (area === undefined) return null
  const mode = save.profile.display
  const status = playerStatus(save, ctx.balance)
  return (
    <Window className="reward">
      <p className="rline">
        <Ruby text={say(OUTCOME.progress)} mode={mode} />
      </p>
      <div
        className="prog prog-inline"
        role="img"
        aria-label={`${run.defeatedCount}/${area.stageCount} ${toPlainText(say(OUTCOME.boss))}`}
      >
        {Array.from({ length: area.stageCount }, (_, i) => (
          // 倒したザコは金の玉、今の位置は白い玉、最後に王冠（ボス）
          <i
            // biome-ignore lint/suspicious/noArrayIndexKey: ステージの位置そのものが識別子
            key={i}
            className={i < run.defeatedCount ? 'done' : i === run.defeatedCount ? 'now' : ''}
          />
        ))}
        <Icon name="crown" />
      </div>
      <div className="status-row">
        <span className="status-num">
          HP {run.hp}
          <small>/{status.maxHp}</small>
        </span>
        <Bar value={run.hp} max={status.maxHp} tone="hp" />
      </div>
      <div className="status-row">
        <span className="status-num">
          MP {run.mp}
          <small>/{status.maxMp}</small>
        </span>
        <Bar value={run.mp} max={status.maxMp} tone="mp" />
      </div>
    </Window>
  )
}

/** ごほうびの1行：左に印（Lv・アイコン）、右に見出しと添え書き */
function GainRow({
  mark,
  tone,
  title,
  sub,
  d,
}: {
  readonly mark: ReactNode
  readonly tone: 'lv' | 'spell' | 'exp'
  readonly title: ReactNode
  readonly sub: ReactNode
  readonly d: number
}) {
  return (
    <div className={`clr-gain clr-gain-${tone}`} style={rowDelay(d)}>
      <span className="clr-mark">{mark}</span>
      <span className="clr-gain-body">
        <b className="ruby-lines">{title}</b>
        <span className="ruby-lines">{sub}</span>
      </span>
    </div>
  )
}

/** 記録の枠。しんきろく なら札を付けて光らせる */
function RecordTile({
  icon,
  value,
  label,
  isNew,
  mode,
}: {
  readonly icon: IconName
  readonly value: ReactNode
  readonly label: string
  readonly isNew: boolean
  readonly mode: Save['profile']['display']
}) {
  return (
    <div className={isNew ? 'rgrid-new' : ''}>
      {isNew ? (
        <em className="clr-new">
          <Ruby text={say(OUTCOME.newRecord)} mode={mode} />
        </em>
      ) : null}
      <Icon name={icon} />
      <b>{value}</b>
      <span>
        <Ruby text={label} mode={mode} />
      </span>
    </div>
  )
}

function ClearScreen({
  save,
  ctx,
  dispatch,
  guard,
  view,
}: PlayProps & { readonly view: OutcomeView }) {
  const mode = save.profile.display
  const cleared = view.cleared
  const records = cleared?.newRecords ?? []
  const badges = [
    cleared?.firstClear ? say(OUTCOME.firstClear) : null,
    cleared?.noDamage ? say(OUTCOME.recordNoDamage) : null,
  ].filter((text): text is string => text !== null)
  let d = 0
  return (
    <OverScreen area={view.area} isBoss catalog={ctx.content.art} ray>
      <div className="clr">
        <header className="clr-head">
          <h1 className="over-title ruby-lines">
            <Ruby text={say(OUTCOME.areaCleared, { area: view.area.name })} mode={mode} />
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
        </header>
        {/* 主役：倒したボス（場所が余るほど大きく。短い画面では小さく） */}
        <figure className="clr-hero">
          <MonsterArt
            art={view.monster.art}
            catalog={ctx.content.art}
            label={toPlainText(view.monster.name)}
            face="defeated"
            still
            className="clr-hero-art"
            emojiClassName=""
          />
          <figcaption className="over-head ruby-lines">
            <Ruby text={say(OUTCOME.defeated, { monster: view.monster.name })} mode={mode} />
          </figcaption>
        </figure>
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
                  <Ruby text={say(OUTCOME.exp, { exp: view.exp })} mode={mode} />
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
              title={<Ruby text={say(OUTCOME.exp, { exp: view.exp })} mode={mode} />}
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
          {view.spellsLearned.length > 1 ? (
            // 一度に2つ以上覚えたら1行にまとめる（説明は呪文のシートで読む）
            <GainRow
              tone="spell"
              d={d++}
              mark={<Icon name="spell" />}
              title={
                <Ruby
                  text={say(OUTCOME.spellsLearnedMany, { n: view.spellsLearned.length })}
                  mode={mode}
                />
              }
              sub={
                <Ruby
                  text={view.spellsLearned.map((spell) => say(SPELL_TEXT[spell].name)).join('・')}
                  mode={mode}
                />
              }
            />
          ) : null}
          {view.spellsLearned.length === 1 &&
            view.spellsLearned.map((spell) => (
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
          {cleared !== null ? (
            <div className="rgrid clr-grid" style={rowDelay(d++)}>
              <RecordTile
                icon="book"
                value={
                  <>
                    {view.bestiary.met}
                    <small>/{view.bestiary.total}</small>
                  </>
                }
                label={say(OUTCOME.gridBestiary)}
                isNew={false}
                mode={mode}
              />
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
            </div>
          ) : null}
        </Window>
        <CmdButton
          variant="primary"
          wide
          go
          onClick={guard(() => sendGame(dispatch, save, [{ type: 'next' }]))}
        >
          <Ruby text={say(COMMON.next)} mode={mode} />
        </CmdButton>
      </div>
    </OverScreen>
  )
}

export function VictoryScreen(props: PlayProps) {
  const { save, ctx, dispatch, guard } = props
  const mode = save.profile.display
  const view = outcomeView(save, ctx)
  if (view?.isBoss) return <ClearScreen {...props} view={view} />
  // フィールド（battle が null）なら advance、勝利の画面なら next だけ（フィールドで止まる。M7 の D5）
  const proceed: readonly ActionBody[] = view === null ? [{ type: 'advance' }] : [{ type: 'next' }]
  const status = playerStatus(save, ctx.balance)
  const iyashi = view === null && status.spells.includes('iyashi')
  const area = save.run === null ? undefined : ctx.index.areaById.get(save.run.areaId)

  return (
    <OverScreen area={area} isBoss={false} catalog={ctx.content.art}>
      {view !== null ? (
        <>
          {/* 倒した → 覚えた呪文 → ごほうび（ユーザーの指摘で「倒した」を先頭に、2026-12-09） */}
          <h1 className="over-head ruby-lines">
            <Ruby text={say(OUTCOME.defeated, { monster: view.monster.name })} mode={mode} />
          </h1>
          <LearnedSpells view={view} mode={mode} />
          <OutcomeList view={view} mode={mode} />
        </>
      ) : null}
      {/* 進み具合と HP・MP は、止まるフィールドだけ（いやし を使うか決めるため）。勝利の画面には出さない（ユーザーの指摘） */}
      {view === null ? <Progress save={save} ctx={ctx} /> : null}
      {iyashi ? (
        // フィールドで いやし（HP が減っているときだけ押せる。M7 の D4）
        <CmdButton
          disabled={!canCast(save, 'iyashi', ctx)}
          glow={canCast(save, 'iyashi', ctx) ? 'green' : false}
          onClick={guard(() =>
            sendGame(dispatch, save, [{ type: 'castSpell', spell: 'iyashi' }], 'menu'),
          )}
        >
          <Icon name="heal" />
          <Ruby text={say(SPELL_TEXT.iyashi.name)} mode={mode} />{' '}
          <Ruby text={say(BATTLE.mpCost, { mp: ctx.balance.spells.iyashi.mpCost })} mode={mode} />
        </CmdButton>
      ) : null}
      <CmdButton variant="primary" wide go onClick={guard(() => sendGame(dispatch, save, proceed))}>
        <Ruby
          text={say(nextIsBoss(save, ctx) ? OUTCOME.advanceBoss : OUTCOME.advance)}
          mode={mode}
        />
      </CmdButton>
      {view === null ? (
        // 戦闘の間から再開したとき：撤退は設定から、確かめつき（design.md 4.14、M4 の D9）
        <CmdButton
          variant="quiet"
          onClick={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
        >
          <Icon name="gear" />
          <Ruby text={say(COMMON.settings)} mode={mode} />
        </CmdButton>
      ) : null}
    </OverScreen>
  )
}
