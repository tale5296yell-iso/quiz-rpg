// 星の天文台（M27 の D4）の本番のデータの決まり。問題のファイルの外の警告0件は content-ruins.test.ts が全エリアで確かめる。

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE } from '../src/game/balance.ts'
import { newSave } from '../src/game/save.ts'
import { areaRareIds } from '../src/game/stages.ts'
import { PARTY_SIZE_MAX } from '../src/game/types.ts'
import { MAP_UPCOMING } from '../src/text/screens.ts'
import { areaOpenTip, mapSpots, pendingAreaOpen } from '../src/ui/view/mapView.ts'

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
const observatory = area('observatory')
const zakoOf = (id: string) =>
  [...new Set(area(id).stages.flatMap((s) => s.monsterIds))].map(monster)

describe('星の天文台（M27 の D4）', () => {
  it('本番のデータにエラーも警告もない（問題のファイルの外）', () => {
    expect(parsed.issues.filter((i) => !i.where.startsWith('questions/'))).toEqual([])
  })

  it('order 8・テーマは理科と算数・ステージ6つ（名前つき）・ぬしはテンモン・レアはナガレリス・修行の子3段', () => {
    expect(observatory.order).toBe(8)
    expect(observatory.theme).toEqual(['rika', 'sansu'])
    expect(observatory.stages).toHaveLength(6)
    expect(observatory.stages.every((s) => (s.name ?? '') !== '' && s.zakoCount === 4)).toBe(true)
    expect(observatory.bossId).toBe('tenmon-observatory')
    expect(monster('tenmon-observatory').name).toBe('テンモン')
    expect(areaRareIds(observatory)).toEqual(['nagarerisu-observatory'])
    expect(monster('nagarerisu-observatory').skill).toBe('expUp')
    expect(observatory.trainingMonsterIds).toEqual([
      'training1-observatory',
      'training2-observatory',
      'training3-observatory',
    ])
  })

  it('戦闘の背景は作らない（M26 の D12）。ぬし戦の背景だけ', () => {
    expect(observatory.art?.battle).toBeUndefined()
    expect(observatory.art?.boss).toBe('observatory-lair')
  })

  it('全ステージに目安 Lv がある（M25。pnpm sim --guide の値）', () => {
    expect(observatory.stages.every((s) => s.guide !== undefined)).toBe(true)
  })

  it('ステージの道の絵の並び（6ステージ：S1[1]・S2[1, 2]・S3[2]・S4[3]・S5[3]・S6[4]。手順書 3章）', () => {
    // 道の絵がまだ無いので、仮にからくり工場の絵を指している（M27 の D1。届いたら observatory-field-* に替える）
    expect(
      observatory.stages.map((s) => s.fields?.map((f) => f.replace(/^.*-field-/, ''))),
    ).toEqual([['1'], ['1', '2'], ['2'], ['3'], ['3'], ['4']])
  })

  it('テンモンは ためる攻撃と全体攻撃を持つ。攻撃力は ふつう の仲間3匹の Lv ごとの最大HPの増え以下（7.1・N17）', () => {
    const boss = monster('tenmon-observatory')
    expect(boss.charge).toBe(true)
    expect(boss.sweep).toBe(true)
    // 技は ほしよみ（★を2つ上げる。M27.md の D1）
    expect(boss.skill).toBe('starRead')
    expect(boss.attack).toBeLessThanOrEqual(BALANCE.party.hpTypes.normal.perLevel * PARTY_SIZE_MAX)
  })

  it('ザコは9種。テーマの弱点は 4/9。いちばん攻撃力が高いのは奥のツキノワだけ', () => {
    const zako = zakoOf('observatory')
    expect(zako).toHaveLength(9)
    expect(zako.filter((m) => observatory.theme.includes(m.weakness))).toHaveLength(4)
    const top = Math.max(...zako.map((m) => m.attack))
    expect(zako.filter((m) => m.attack === top).map((m) => m.id)).toEqual(['tsukinowa-observatory'])
  })

  it('並びの決まり：ザコの HP の合計と ぬしの HP×攻撃力は、からくり工場より大きい。ぬしの伸びは こうたい の分だけ大きい（手順書 2章）', () => {
    const sum = (id: string) => zakoOf(id).reduce((n, m) => n + m.hp, 0)
    expect(sum('observatory')).toBeGreaterThan(sum('factory'))
    const power = (id: string) => monster(id).hp * monster(id).attack
    expect(power('tenmon-observatory')).toBeGreaterThan(power('takumin-factory'))
    // 星の天文台は こうたい（気絶した子を満タンの控えと替える）を使える最初のエリアなので、ぬしだけ 1.3倍の決まりを外し、
    // こうたい ありの sim で決めた（いその決定 2026-12-18：案A、難しめ。M27.md 11.6）。2倍は越えない
    expect(power('tenmon-observatory') / power('takumin-factory')).toBeLessThanOrEqual(2)
  })

  it('ナガレリスの経験値は、星の天文台のどのザコよりも多い（M16 の2章の5）', () => {
    const rare = monster('nagarerisu-observatory')
    for (const m of zakoOf('observatory')) expect(rare.exp, m.id).toBeGreaterThan(m.exp)
  })
})

describe('地図の「行けるように なった！」（星の天文台）', () => {
  const save = (() => {
    const s = newSave({ id: 'p', now: 0, name: 'テスト', difficulty: 'relaxed', display: 'kanji' })
    const cleared = ['forest', 'cave', 'ruins', 'fruit', 'snow', 'festival', 'factory']
    return {
      ...s,
      progress: { ...s.progress, clearedAreaIds: cleared },
      records: Object.fromEntries(cleared.map((id) => [id, { stages: {}, boss: null, clears: 1 }])),
    }
  })()
  const upcoming = Object.fromEntries(Object.keys(MAP_UPCOMING).map((id) => [id, id]))
  const spots = mapSpots(content.areas, content.art, save, upcoming)

  it('星の天文台は「まだ作っていないエリア」から外れ、地図で遊べる', () => {
    expect(Object.keys(MAP_UPCOMING)).not.toContain('observatory')
    expect(spots.find((s) => s.id === 'observatory')?.playable).toBe(true)
  })

  it('前からからくり工場をクリアしていて、星の天文台をまだ遊んでいなければ、1回だけ知らせる（open:observatory）', () => {
    expect(pendingAreaOpen(spots, save)?.id).toBe('observatory')
    expect(areaOpenTip('observatory')).toBe('open:observatory')
    const seen = {
      ...save,
      tutorial: {
        ...save.tutorial,
        seenTips: [...save.tutorial.seenTips, areaOpenTip('observatory')],
      },
    }
    expect(pendingAreaOpen(mapSpots(content.areas, content.art, seen, upcoming), seen)).toBeNull()
  })
})
