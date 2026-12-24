// 雪山の村（M24 の D4）の本番のデータの決まり。問題のファイルの外の警告0件は content-ruins.test.ts が全エリアで確かめる。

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
const snow = area('snow')
const zakoOf = (id: string) =>
  [...new Set(area(id).stages.flatMap((s) => s.monsterIds))].map(monster)

describe('雪山の村（M24 の D4）', () => {
  it('order 5・テーマは地理と食べ物・ステージ8つ（名前つき）・ぬしはユキオサ・レアはギンミミ・修行の子3段', () => {
    expect(snow.order).toBe(5)
    expect(snow.theme).toEqual(['chiri', 'tabemono'])
    expect(snow.stages).toHaveLength(8)
    expect(snow.stages.every((s) => (s.name ?? '') !== '')).toBe(true)
    expect(snow.bossId).toBe('yukiosa-snow')
    expect(monster('yukiosa-snow').name).toBe('ユキオサ')
    expect(areaRareIds(snow)).toEqual(['ginmimi-snow'])
    expect(snow.trainingMonsterIds).toEqual(['training1-snow', 'training2-snow', 'training3-snow'])
  })

  it('ユキオサは ためる攻撃と全体攻撃を持ち、技は いろりばた。攻撃力は ふつう の仲間3匹の Lv ごとの最大HPの増え以下（7.1・N17）', () => {
    const boss = monster('yukiosa-snow')
    expect(boss.charge).toBe(true)
    expect(boss.sweep).toBe(true)
    expect(boss.skill).toBe('hearth')
    expect(boss.attack).toBeLessThanOrEqual(BALANCE.party.hpTypes.normal.perLevel * PARTY_SIZE_MAX)
  })

  it('ザコは11種。テーマの弱点は 4/11。いちばん攻撃力が高いのは奥のユキヒョンだけ。ランク2の型（れんけい・おうえん・ふんばり）がそろう', () => {
    const zako = zakoOf('snow')
    expect(zako).toHaveLength(11)
    expect(zako.filter((m) => snow.theme.includes(m.weakness))).toHaveLength(4)
    const top = Math.max(...zako.map((m) => m.attack))
    expect(zako.filter((m) => m.attack === top).map((m) => m.id)).toEqual(['yukihyon-snow'])
    const skills = new Set(zako.map((m) => m.skill))
    for (const s of ['chain', 'cheer', 'endure'] as const) expect(skills.has(s), s).toBe(true)
  })

  it('並びの決まり：ザコの HP の合計と ぬしの HP×攻撃力は、果物の島より大きい（roster 7章）', () => {
    const sum = (id: string) => zakoOf(id).reduce((n, m) => n + m.hp, 0)
    expect(sum('snow')).toBeGreaterThan(sum('fruit'))
    const power = (id: string) => monster(id).hp * monster(id).attack
    expect(power('yukiosa-snow')).toBeGreaterThan(power('kabaron-fruit'))
  })

  it('ギンミミの経験値は、雪山の村のどのザコよりも多い（M16 の2章の5）', () => {
    const rare = monster('ginmimi-snow')
    for (const m of zakoOf('snow')) expect(rare.exp, m.id).toBeGreaterThan(m.exp)
  })
})
