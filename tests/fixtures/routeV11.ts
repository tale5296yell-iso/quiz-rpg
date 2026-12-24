// 旧本番 2533f37 の面順と戦闘数。移行コードの変換表とは独立に、面名と登場順で照合した。
// 各行は旧面順に、新しい面番号（0始まり）と旧戦闘数を持つ。
import { at } from '../../src/game/array.ts'
import { BALANCE } from '../../src/game/balance.ts'
import { createGameContext, type GameContext } from '../../src/game/context.ts'

export const routesV11 = [
  { id: 'forest', indices: [0, 1, 2, 4, 5], counts: [2, 2, 3, 3, 4] },
  { id: 'cave', indices: [0, 2, 3, 4, 5], counts: [2, 3, 3, 4, 4] },
  { id: 'ruins', indices: [0, 1, 2, 4, 5], counts: [3, 3, 3, 4, 4] },
  { id: 'fruit', indices: [0, 1, 3, 4, 5], counts: [3, 3, 3, 4, 4] },
  { id: 'snow', indices: [0, 2, 3, 4, 6, 7], counts: [4, 4, 4, 4, 4, 4] },
  { id: 'festival', indices: [0, 2, 3, 4, 6, 7], counts: [4, 4, 4, 4, 4, 4] },
  { id: 'factory', indices: [0, 1, 2, 4, 5, 7], counts: [4, 4, 4, 4, 4, 4] },
  { id: 'observatory', indices: [0, 1, 3, 4, 6, 7], counts: [4, 4, 4, 4, 4, 4] },
  { id: 'library', indices: [0, 2, 3, 4, 6, 7, 8], counts: [4, 4, 4, 4, 4, 4, 4] },
  { id: 'volcano', indices: [0, 1, 3, 4, 5, 7, 8], counts: [4, 4, 4, 4, 4, 4, 4] },
  { id: 'seatemple', indices: [0, 1, 3, 4, 6, 7, 8], counts: [4, 4, 4, 4, 4, 4, 4] },
  { id: 'toyland', indices: [0, 1, 3, 4, 6, 7, 8], counts: [4, 4, 4, 4, 4, 4, 4] },
]

export function routeV11Context(ctx: GameContext) {
  const areas = routesV11.map(({ id, indices, counts }) => {
    const area = ctx.index.areaById.get(id)
    if (!area) throw new Error(`旧エリアがありません: ${id}`)
    const stages = indices.map((index, oldIndex) => {
      const stage = at(area.stages, index)
      // 5体目の候補は92面版で追加。既存の候補は旧版から並びも同じ。
      return { ...stage, monsterIds: stage.monsterIds.slice(0, 4), zakoCount: at(counts, oldIndex) }
    })
    return { ...area, stages }
  })
  return createGameContext(
    { ...ctx.content, areas },
    {
      ...BALANCE,
      bossStats: {
        'kumagon-forest': {
          hp: { relaxed: 40, normal: 86, challenge: 96 },
          attack: { relaxed: 5 },
        },
        'oodakon-cave': {
          hp: { relaxed: 165, normal: 249, challenge: 275 },
          attack: { relaxed: 7 },
        },
        'shishiou-ruins': {
          hp: { relaxed: 181, normal: 306, challenge: 326 },
          attack: { relaxed: 9 },
        },
        'kabaron-fruit': {
          hp: { relaxed: 270, normal: 460, challenge: 492 },
          attack: { relaxed: 10 },
        },
        'yukiosa-snow': {
          hp: { relaxed: 305, normal: 525, challenge: 594 },
          attack: { relaxed: 11 },
        },
        'mikeondo-festival': {
          hp: { relaxed: 428, normal: 851, challenge: 981 },
          attack: { relaxed: 16 },
        },
        'takumin-factory': {
          hp: { relaxed: 532, normal: 1058, challenge: 1213 },
          attack: { relaxed: 17 },
        },
        'tenmon-observatory': {
          hp: { relaxed: 750, normal: 1600, challenge: 1736 },
          attack: { relaxed: 21 },
        },
        'shokan-library': {
          hp: { relaxed: 892, normal: 1930, challenge: 2037 },
          attack: { relaxed: 21, challenge: 37 },
        },
        'gouen-volcano': {
          hp: { relaxed: 1121, normal: 2288, challenge: 2794 },
          attack: { relaxed: 21, normal: 38 },
        },
        'tamategame-seatemple': {
          hp: { relaxed: 1310, normal: 2750, challenge: 3300 },
          attack: { relaxed: 26, normal: 47, challenge: 48 },
        },
        'nikoperi-toyland': {
          hp: { relaxed: 1430, normal: 3200, challenge: 3720 },
          attack: { relaxed: 32, normal: 50, challenge: 51 },
        },
      },
    },
  )
}
