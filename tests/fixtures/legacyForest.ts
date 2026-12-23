import { resolve } from 'node:path'
import { readRawContent } from '../../scripts/lib/fs-content.ts'
import { parseContent } from '../../src/data/parseContent.ts'
import { BALANCE } from '../../src/game/balance.ts'
import { createGameContext } from '../../src/game/context.ts'

// v7・v8 の中断見本は、森の第1面が2戦だったときのもの。
// 見本の戦闘数から逆算すると破損を検出できないので、当時の仕様で固定する。
export function legacyForestContext() {
  const { content } = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
  if (content === null) throw new Error('コンテンツが読めません')
  const areas = content.areas.map((area) => {
    if (area.id !== 'forest') return area
    const stages = area.stages.map((stage, i) => (i === 0 ? { ...stage, zakoCount: 2 } : stage))
    return { ...area, stages }
  })
  return createGameContext({ ...content, areas }, BALANCE)
}
