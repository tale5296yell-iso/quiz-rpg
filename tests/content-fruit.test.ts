// 果物の島（M23 の D2・D3）の本番のデータの決まり。問題のファイルの外の警告0件は content-ruins.test.ts が全エリアで確かめる。

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE } from '../src/game/balance.ts'
import { areaRareIds } from '../src/game/stages.ts'
import { PARTY_SIZE_MAX } from '../src/game/types.ts'

const parsed = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
const content = (() => {
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return parsed.content
})()
const area = (id: string) => {
  const a = content.areas.find((x) => x.id === id)
  if (a === undefined) throw new Error(`${id} がありません`)
  return a
}
const monster = (id: string) => {
  const m = content.monsters.find((x) => x.id === id)
  if (m === undefined) throw new Error(`${id} がありません`)
  return m
}
const fruit = area('fruit')
const zakoOf = (id: string) =>
  [...new Set(area(id).stages.flatMap((s) => s.monsterIds))].map(monster)

describe('果物の島（M23 の D2・D3）', () => {
  it('order 4・テーマは食べ物と生き物・ステージ6つ（名前つき）・ぬしはトロピケラ・レアはハナドリ・修行の子3段', () => {
    expect(fruit.order).toBe(4)
    expect(fruit.theme).toEqual(['tabemono', 'ikimono'])
    expect(fruit.stages).toHaveLength(6)
    expect(fruit.stages.every((s) => (s.name ?? '') !== '')).toBe(true)
    expect(fruit.bossId).toBe('kabaron-fruit')
    expect(monster('kabaron-fruit').name).toBe('トロピケラ')
    expect(areaRareIds(fruit)).toEqual(['hanadori-fruit'])
    expect(fruit.trainingMonsterIds).toEqual([
      'training1-fruit',
      'training2-fruit',
      'training3-fruit',
    ])
  })

  it('トロピケラは ためる攻撃と全体攻撃を持ち、技は みのりの うた。攻撃力は ふつう の仲間3匹の Lv ごとの最大HPの増え以下（7.1・N17）', () => {
    const boss = monster('kabaron-fruit')
    expect(boss.charge).toBe(true)
    expect(boss.sweep).toBe(true)
    expect(boss.skill).toBe('harvest')
    expect(boss.attack).toBeLessThanOrEqual(BALANCE.party.hpTypes.normal.perLevel * PARTY_SIZE_MAX)
  })

  it('ザコは10種。テーマの弱点は 4/10。いちばん攻撃力が高いのは奥のゴリンゴだけ', () => {
    const zako = zakoOf('fruit')
    expect(zako).toHaveLength(10)
    expect(zako.filter((m) => fruit.theme.includes(m.weakness))).toHaveLength(4)
    const top = Math.max(...zako.map((m) => m.attack))
    expect(zako.filter((m) => m.attack === top).map((m) => m.id)).toEqual(['goringo-fruit'])
  })

  it('並びの決まり：ザコの HP の合計と ぬしの HP×攻撃力は、遺跡より大きい（roster 7章）', () => {
    const sum = (id: string) => zakoOf(id).reduce((n, m) => n + m.hp, 0)
    expect(sum('fruit')).toBeGreaterThan(sum('ruins'))
    const power = (id: string) => monster(id).hp * monster(id).attack
    expect(power('kabaron-fruit')).toBeGreaterThan(power('shishiou-ruins'))
  })

  it('ハナドリの経験値は、果物の島のどのザコよりも多い（M16 の2章の5）', () => {
    const rare = monster('hanadori-fruit')
    for (const m of zakoOf('fruit')) expect(rare.exp, m.id).toBeGreaterThan(m.exp)
  })
})
