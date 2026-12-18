// 本番のコンテンツ（src/data）を parseContent に通す検査（M17 の D7。計画レビューの必須）。
// 弱点の割合（4.9）・ボスの弱点・ボスの攻撃力（7.1）・弱点のかたより は parseContent の「警告」なので、
// validate-content が通っても確かめたことにならない。ここで、問題のファイルの外の警告が0件であることを固める。

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { SaveSchema } from '../src/data/saveSchema.ts'
import { BALANCE } from '../src/game/balance.ts'
import { bestiarySummary, newSave } from '../src/game/save.ts'
import { areaRareIds } from '../src/game/stages.ts'
import { PARTY_SIZE_MAX } from '../src/game/types.ts'

const parsed = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
const content = (() => {
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return parsed.content
})()
const ruins = content.areas.find((a) => a.id === 'ruins')
if (ruins === undefined) throw new Error('遺跡がありません')
const monster = (id: string) => {
  const m = content.monsters.find((x) => x.id === id)
  if (m === undefined) throw new Error(`${id} がありません`)
  return m
}

describe('本番のコンテンツの警告（M17 の D7）', () => {
  it('問題のファイルの外（モンスター・エリア・絵）には、エラーも警告もない', () => {
    const outside = parsed.issues.filter((i) => !i.where.startsWith('questions/'))
    expect(outside).toEqual([])
  })
})

describe('砂漠の遺跡（M17 の D2・D3）', () => {
  it('order 3・テーマは歴史と地理・ステージ5つ（名前つき）・ボスはシシオウ・レアはキラリザ', () => {
    expect(ruins.order).toBe(3)
    expect(ruins.theme).toEqual(['rekishi', 'chiri'])
    expect(ruins.stages).toHaveLength(5)
    expect(ruins.stages.every((s) => (s.name ?? '') !== '')).toBe(true)
    expect(ruins.bossId).toBe('shishiou-ruins')
    expect(areaRareIds(ruins)).toEqual(['kirariza-ruins'])
  })

  it('シシオウは ためる攻撃と全体攻撃を持ち、攻撃力は ふつう の仲間 3匹の レベルごとの最大HPの増え以下（7.1・N17）', () => {
    const boss = monster('shishiou-ruins')
    expect(boss.charge).toBe(true)
    expect(boss.sweep).toBe(true)
    expect(boss.attack).toBeLessThanOrEqual(BALANCE.party.hpTypes.normal.perLevel * PARTY_SIZE_MAX)
  })

  // 経験値は M17 の値のまま（N16・N17 で HP・攻撃力を上げても変えない）ので、「経験値＝HP＋攻撃力」は確かめない
  it('ザコは9種。いちばん攻撃力が高いのは奥のセキゾウだけ（M19 の N16）', () => {
    const zako = [...new Set(ruins.stages.flatMap((s) => s.monsterIds))].map(monster)
    expect(zako).toHaveLength(9)
    const top = Math.max(...zako.map((m) => m.attack))
    expect(zako.filter((m) => m.attack === top).map((m) => m.id)).toEqual(['sekizou-ruins'])
  })

  it('キラリザの経験値は、遺跡のどのザコよりも多い（出会えたら うれしい。M16 の2章の5）', () => {
    const rare = monster('kirariza-ruins')
    const zako = [...new Set(ruins.stages.flatMap((s) => s.monsterIds))].map(monster)
    for (const m of zako) expect(rare.exp, m.id).toBeGreaterThan(m.exp)
  })
})

describe('レアモンスターの数（M17 の D3）', () => {
  it('全体の「レア n/M」の M は、データから数えて 8（森・洞窟・遺跡・果物の島・雪山の村・お祭りの町・からくり工場・星の天文台。M27 で 8 に）', () => {
    const save = newSave({
      id: 'p',
      now: 0,
      name: 'テスト',
      difficulty: 'relaxed',
      display: 'kanji',
    })
    expect(bestiarySummary(save, content).rare).toEqual({ met: 0, total: 8 })
    const met = {
      ...save,
      bestiary: {
        ...save.bestiary,
        'kirariza-ruins': { status: 'met' as const, defeated: 1, favoriteKnown: false },
      },
    }
    expect(bestiarySummary(met, content).rare).toEqual({ met: 1, total: 8 })
    // 遺跡のレアに出会った保存も、保存の形（v7）を通る
    expect(SaveSchema.safeParse(met).success).toBe(true)
  })
})
