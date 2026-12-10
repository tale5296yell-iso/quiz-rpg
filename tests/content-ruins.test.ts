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

  it('シシオウは ためる攻撃を持ち、攻撃力はレベルごとの最大HPの増え以下（7.1）', () => {
    const boss = monster('shishiou-ruins')
    expect(boss.charge).toBe(true)
    expect(boss.attack).toBeLessThanOrEqual(BALANCE.player.hpPerLevel)
  })

  it('ザコの経験値は HP＋攻撃力、攻撃力3は奥の1種だけ（D6 の値の決まり）', () => {
    const zako = [...new Set(ruins.stages.flatMap((s) => s.monsterIds))].map(monster)
    expect(zako).toHaveLength(9)
    for (const m of zako) expect(m.exp).toBe(m.hp + m.attack)
    expect(zako.filter((m) => m.attack >= 3).map((m) => m.id)).toEqual(['sekizou-ruins'])
  })

  it('キラリザの経験値は HP＋攻撃力の約3倍（M16 の2章の5）', () => {
    const rare = monster('kirariza-ruins')
    expect(rare.exp / (rare.hp + rare.attack)).toBeCloseTo(3, 0)
  })
})

describe('レアモンスターの数（M17 の D3）', () => {
  it('全体の「レア n/M」の M は、データから数えて 3（森・洞窟・遺跡）', () => {
    const save = newSave({
      id: 'p',
      now: 0,
      name: 'テスト',
      difficulty: 'relaxed',
      display: 'kanji',
    })
    expect(bestiarySummary(save, content).rare).toEqual({ met: 0, total: 3 })
    const met = {
      ...save,
      bestiary: { ...save.bestiary, 'kirariza-ruins': { status: 'met' as const, defeated: 1 } },
    }
    expect(bestiarySummary(met, content).rare).toEqual({ met: 1, total: 3 })
    // 遺跡のレアに出会った保存も、保存の形（v6）を通る
    expect(SaveSchema.safeParse(met).success).toBe(true)
  })
})
