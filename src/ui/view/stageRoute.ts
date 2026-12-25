import type { Area } from '../../data/schema.ts'

/** 上下を霞でつないだ地図（幅5：高さ12）の左上を原点とする百分率。入口からぬしまでの順。 */
const DARKFOREST_ROUTE = [
  { x: 54, y: 90.8 },
  { x: 25.5, y: 78.9 },
  { x: 65.5, y: 68.8 },
  { x: 39, y: 58.6 },
  { x: 68, y: 47.8 },
  { x: 34, y: 37.4 },
  { x: 62, y: 26.2 },
  { x: 68, y: 12 },
] as const

/** 闇の森だけの試作。絵を読めない場合と、面が増減した場合は一覧で全ての面を選べるようにする。 */
export function stageRoute(area: Area, failed: boolean) {
  return !failed && area.id === 'darkforest' && area.stages.length === DARKFOREST_ROUTE.length
    ? DARKFOREST_ROUTE
    : null
}
