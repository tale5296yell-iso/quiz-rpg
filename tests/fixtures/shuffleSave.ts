// シャッフルの抽選に依存せず、同じ4枚と未回答の問題で保存経路を検査する。
import type { BattleState, Save } from '../../src/data/saveSchema.ts'
import type { GameContext } from '../../src/game/context.ts'
import { battleOf, choose, enter, runOf, veteran } from './play.ts'

function withBattle(save: Save, battle: BattleState): Save {
  return { ...save, run: { ...runOf(save), battle } }
}

export function shuffleSaves(ctx: GameContext) {
  const save = enter(veteran(), ctx)
  const { shuffleIndex: _index, ...battle } = battleOf(save)
  const dealt = withBattle(save, {
    ...battle,
    genreOptions: [
      { genre: 'eigo', stars: 2 },
      { genre: 'ikimono', stars: 1 },
      { genre: 'tabemono', stars: 1 },
      { genre: 'kotoba', stars: 2 },
    ],
  })
  const asked = choose(dealt, ctx, 'eigo')
  const { current } = battleOf(asked)
  if (!current) throw new Error('問題がありません')
  return {
    dealt,
    asked,
    before: withBattle(dealt, { ...battleOf(dealt), shuffleIndex: 0 }),
    last: withBattle(dealt, { ...battleOf(dealt), shuffleIndex: 3 }),
    after: withBattle(asked, { ...battleOf(asked), current: { ...current, shuffleBonus: true } }),
  }
}
