import type { Area } from '../../data/schema.ts'

/** 道の絵の左上を原点とする百分率。入口からぬしまでの順。 */
const DARKFOREST_ROUTE = [
  { x: 55, y: 93.4 },
  { x: 19, y: 82 },
  { x: 74, y: 74.6 },
  { x: 44, y: 68.3 },
  { x: 75, y: 58.5 },
  { x: 34, y: 51.2 },
  { x: 63, y: 24.6 },
  { x: 71, y: 9.4 },
] as const

/** 闇の森だけの試作。絵を読めない場合と、面が増減した場合は一覧で全ての面を選べるようにする。 */
export function stageRoute(area: Area, failed: boolean) {
  return !failed && area.id === 'darkforest' && area.stages.length === DARKFOREST_ROUTE.length
    ? DARKFOREST_ROUTE
    : null
}
