// 勝利の画面（design.md 6.1、M3 の D2、M9 の D11）。
// ザコに勝ったときは、ふだんは戦闘画面のまま結果をまとめる（D31）。この画面に来るのは、呪文を覚えたときだけ：
// 主役に呪文の札（大）を出し、［次へ］（next）でタップを待つ（M15 の D8：4つの画面を同じ骨組みに。components/Reward.tsx）。next の後は歩いて次の戦闘へ（M10 の D2）。
// 再開したときのフィールド（battle が null）は field/FieldScreen.tsx（M10）。
// ボスに勝ったら、クリアの画面（BossClearScreen.tsx）。

import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { growthRows, RewardCard, RewardHead } from '../components/Reward.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SpellCard } from '../components/SpellCard.tsx'
import { nextIsBoss, outcomeView } from '../view/outcomeView.ts'
import { BossClearScreen } from './BossClearScreen.tsx'
import { OverScreen } from './OverScreen.tsx'
import { type PlayProps, sendGame } from './shared.ts'

import { RewardArts } from './stage/RewardArts.tsx'

export function VictoryScreen(props: PlayProps) {
  const { save, ctx, dispatch, guard } = props
  const mode = save.profile.display
  const view = outcomeView(save, ctx)
  if (view === null) return null
  // 物語の版：ぬしの部屋での会話が終わってから、お祝いを始める（M22。いその指摘 2026-12-14）
  if (view.isBoss) return props.storyOpen ? null : <BossClearScreen {...props} view={view} />
  const area = save.run === null ? undefined : ctx.index.areaById.get(save.run.areaId)

  const growth = growthRows(view, mode, {
    exp: view.exp,
    spells: false,
    cooldown: (spell) => ctx.balance.spells[spell].cooldown,
    catalog: ctx.content.art,
    shards: view.stageShards,
  })
  return (
    <OverScreen
      area={area}
      isBoss={false}
      stageIndex={view.stageIndex}
      catalog={ctx.content.art}
      ray
      onTap={guard(() => sendGame(dispatch, save, [{ type: 'next' }]))}
    >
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
        <RewardArts save={save} ctx={ctx} state={props.state} />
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
