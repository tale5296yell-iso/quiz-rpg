// 本番のコンテンツ（src/data）を、画面と同じ読み込み口で読めることを確かめる（design.md 10章）。

import { describe, expect, it } from 'vitest'
import { BALANCE } from '../game/balance.ts'
import { loadContent, loadRawContent } from './load.ts'
import { parseContent } from './parseContent.ts'

describe('本番のコンテンツ', () => {
  it('エラーがなく、モンスターとエリアには警告もない（弱点の割り当てルールや 7.1 の数値の意図を満たす）', async () => {
    const result = parseContent(await loadRawContent(), { balance: BALANCE })
    expect(result.issues.filter((issue) => issue.level === 'error')).toEqual([])
    // 問題の警告（時期の語など）は、確認者が見たうえで取り込むことがあるので、ここでは求めない。
    // validate-content と approve が表示する
    expect(result.issues.filter((issue) => !issue.where.startsWith('questions/'))).toEqual([])
  })

  it('森のエリアがあり、ザコ9種とボスがいる', async () => {
    const content = await loadContent()
    const forest = content.areas.find((area) => area.id === 'forest')
    expect(forest?.monsterIds).toHaveLength(9)
    expect(content.monsters.map((m) => m.id)).toContain(forest?.bossId)
  })

  it('チュートリアルのザコ以外は経験値が6以上（1周目で必ず Lv3 に届く。M1 計画 D13）', async () => {
    const content = await loadContent()
    const forest = content.areas.find((area) => area.id === 'forest')
    const zako = content.monsters.filter(
      (m) => forest?.monsterIds.includes(m.id) && m.id !== forest.tutorialMonsterId,
    )
    expect(zako.length).toBeGreaterThan(0)
    for (const m of zako) expect(m.exp, m.id).toBeGreaterThanOrEqual(6)
  })

  it('loadContent は2回目も同じ結果を返す', async () => {
    expect(await loadContent()).toBe(await loadContent())
  })
})
