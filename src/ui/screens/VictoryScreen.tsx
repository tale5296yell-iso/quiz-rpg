// 勝利の画面（design.md 6.1、M3 の D2、M9 の D11）。
// ザコに勝ったときは、ふだんは戦闘画面のまま結果をまとめる（D31）。この画面に来るのは、呪文を覚えたときだけ：
// 主役に呪文の札（大）を出し、［次へ］（next）でタップを待つ（M15 の D8：4つの画面を同じ骨組みに。components/Reward.tsx）。next の後は歩いて次の戦闘へ（M10 の D2）。
// 再開したときのフィールド（battle が null）は field/FieldScreen.tsx（M10）。
// ボスに勝ったら、クリアの画面：1画面に収め、スクロールさせない（ユーザーの指摘で作り直した、2026-12-09）。
//   見出し（○○ クリア！）と印（はじめて・ノーダメージ）→ 倒したボスの絵（主役）→ ごほうびの窓1つ
//   （育ったこと → 覚えた呪文（小さな札）→ 次のレベルまで（バー）→ 記録の3つの枠。しんきろく は枠に札）。
//   ［次へ］のボタンの段はなくし、窓ぜんたいを押して進む（右下に「次へ ▼」。ボスの絵を大きく残して
//   1画面に収めるため。いその指摘 2026-12-11）。
//   ボスの説明・弱点は図鑑で読む。窓を1つにして、言っていることを「この冒険で 手に入れたもの」にそろえる。

import { toPlainText } from '../../data/furigana.ts'
import { say } from '../../text/entry.ts'
import { COMMON, OUTCOME } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import {
  clearBadges,
  growthRows,
  RecordTile,
  RewardCard,
  RewardHead,
  rowDelay,
} from '../components/Reward.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SpellCard } from '../components/SpellCard.tsx'
import { nextIsBoss, type OutcomeView, outcomeView } from '../view/outcomeView.ts'
import { missionsAfterClear } from '../view/stageView.ts'
import { OverScreen } from './OverScreen.tsx'
import { type PlayProps, sendGame } from './shared.ts'
import { MissionList } from './stage/Missions.tsx'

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
  const missions = missionsAfterClear(save, ctx)
  const growth = growthRows(view, mode, {
    exp: view.exp,
    spells: true,
    cooldown: (spell) => ctx.balance.spells[spell].cooldown,
    catalog: ctx.content.art,
  })
  let d = growth.next
  return (
    <OverScreen area={view.area} isBoss catalog={ctx.content.art} ray>
      <div className="clr">
        <RewardHead
          title={say(OUTCOME.areaCleared, { area: view.area.name })}
          badges={clearBadges(view)}
          mode={mode}
        />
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
        <RewardCard
          next={{
            label: <Ruby text={say(COMMON.next)} mode={mode} />,
            onNext: guard(() => sendGame(dispatch, save, [{ type: 'next' }])),
          }}
        >
          {growth.rows}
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
                icon="flag"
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
          {/* ボスのステージのミッションの王冠3つ（M13 の 7.2） */}
          {missions !== null ? (
            <MissionList
              missions={missions}
              mode={mode}
              className="mission-list-clear rline"
              style={rowDelay(d++)}
            />
          ) : null}
        </RewardCard>
      </div>
    </OverScreen>
  )
}

export function VictoryScreen(props: PlayProps) {
  const { save, ctx, dispatch, guard } = props
  const mode = save.profile.display
  const view = outcomeView(save, ctx)
  if (view === null) return null
  if (view.isBoss) return <ClearScreen {...props} view={view} />
  const area = save.run === null ? undefined : ctx.index.areaById.get(save.run.areaId)

  const growth = growthRows(view, mode, {
    exp: view.exp,
    spells: false,
    cooldown: (spell) => ctx.balance.spells[spell].cooldown,
    catalog: ctx.content.art,
  })
  return (
    <OverScreen area={area} isBoss={false} catalog={ctx.content.art} ray>
      <div className="clr stc">
        {/* 倒した → 主役：覚えた呪文の札 → ごほうびの窓（ユーザーの指摘で「倒した」を先頭に、2026-12-09） */}
        <RewardHead
          title={say(OUTCOME.defeated, { monster: view.monster.name })}
          badges={view.rare ? [say(OUTCOME.rareBadge)] : []}
          mode={mode}
        />
        <div className="clr-hero clr-hero-spell">
          {view.spellsLearned.map((spell, i) => (
            <SpellCard
              key={spell}
              spell={spell}
              cooldown={ctx.balance.spells[spell].cooldown}
              mode={mode}
              size="big"
              note={i === view.spellsLearned.length - 1 ? say(OUTCOME.noAttack) : undefined}
            />
          ))}
        </div>
        <RewardCard>{growth.rows}</RewardCard>
        {/* next の後は、止まらずに歩いて次の戦闘へ（M10 の D2） */}
        <CmdButton
          variant="primary"
          wide
          go
          onClick={guard(() => sendGame(dispatch, save, [{ type: 'next' }]))}
        >
          <Ruby
            text={say(nextIsBoss(save, ctx) ? OUTCOME.advanceBoss : OUTCOME.advance)}
            mode={mode}
          />
        </CmdButton>
      </div>
    </OverScreen>
  )
}
