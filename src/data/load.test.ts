// 本番のコンテンツ（src/data）を、画面と同じ読み込み口で読めることを確かめる（design.md 10章）。

import { describe, expect, it } from 'vitest'
import { BALANCE } from '../game/balance.ts'
import { areaZakoIds } from '../game/stages.ts'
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

  it('すべての通常ステージに、ぬしを除いて3戦以上ある', async () => {
    for (const area of (await loadContent()).areas) {
      for (const stage of area.stages) expect(stage.zakoCount).toBeGreaterThanOrEqual(3)
    }
  })

  it('森のエリアがあり、6つのステージ（3・3・3・3・3・4体）にザコ10種と、ボスがいる（M13 の D1）', async () => {
    const content = await loadContent()
    const forest = content.areas.find((area) => area.id === 'forest')
    if (forest === undefined) throw new Error('森がありません')
    expect(forest.stages.map((s) => s.zakoCount)).toEqual([3, 3, 3, 3, 3, 4])
    expect(areaZakoIds(forest)).toHaveLength(10)
    expect(content.monsters.map((m) => m.id)).toContain(forest?.bossId)
  })

  // 経験値は「HP ＋ 攻撃力」（design.md 7.2）で決めた v2.23 の値のまま。N17（仲間が1匹ずつ攻撃）で HP・攻撃力を
  // 上げても、経験値は変えない（レベルの上がり方を変えないため）。なので、ここでは等しさを確かめない
  it('奥のステージに出るザコほど強い（M13 の D7）', async () => {
    const content = await loadContent()
    const forest = content.areas.find((area) => area.id === 'forest')
    if (forest === undefined) throw new Error('森がありません')
    const byId = new Map(content.monsters.map((m) => [m.id, m]))
    // 各ステージのザコの HP の平均は、前のステージ以上
    const meanHp = forest.stages.map(
      (s) =>
        s.monsterIds.reduce((sum, id) => sum + (byId.get(id)?.hp ?? 0), 0) / s.monsterIds.length,
    )
    for (let i = 1; i < meanHp.length; i++) {
      expect(meanHp[i], `ステージ${i + 1}`).toBeGreaterThanOrEqual(meanHp[i - 1] ?? 0)
    }
  })

  it('loadContent は2回目も同じ結果を返す', async () => {
    expect(await loadContent()).toBe(await loadContent())
  })
})
