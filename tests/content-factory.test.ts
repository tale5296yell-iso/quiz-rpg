// からくり工場（M26 の D4）の本番のデータの決まり。問題のファイルの外の警告0件は content-ruins.test.ts が全エリアで確かめる。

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
const factory = area('factory')
const zakoOf = (id: string) =>
  [...new Set(area(id).stages.flatMap((s) => s.monsterIds))].map(monster)

describe('からくり工場（M26 の D4）', () => {
  it('本番のデータにエラーも警告もない（問題のファイルの外）', () => {
    expect(parsed.issues.filter((i) => !i.where.startsWith('questions/'))).toEqual([])
  })

  it('order 7・テーマは乗り物と算数・ステージ6つ（名前つき）・ぬしはタクミン・レアはオルゴリ・修行の子3段', () => {
    expect(factory.order).toBe(7)
    expect(factory.theme).toEqual(['norimono', 'sansu'])
    expect(factory.stages).toHaveLength(6)
    expect(factory.stages.every((s) => (s.name ?? '') !== '' && s.zakoCount === 4)).toBe(true)
    expect(factory.bossId).toBe('takumin-factory')
    expect(monster('takumin-factory').name).toBe('タクミン')
    expect(areaRareIds(factory)).toEqual(['orugori-factory'])
    expect(factory.trainingMonsterIds).toEqual([
      'training1-factory',
      'training2-factory',
      'training3-factory',
    ])
  })

  it('戦闘の背景は作らない（D12）。ぬし戦の背景と窓の絵だけ', () => {
    expect(factory.art?.battle).toBeUndefined()
    expect(factory.art?.boss).toBe('factory-lair')
  })

  it('ステージの道の絵の並び（6ステージ：S1[1]・S2[1, 2]・S3[2]・S4[3]・S5[3]・S6[4]。手順書 3章）', () => {
    // 道の絵がまだ無いので、仮にお祭りの絵を指している（M26 の D9。届いたら factory-field-* に替える）
    expect(factory.stages.map((s) => s.fields?.map((f) => f.replace(/^.*-field-/, '')))).toEqual([
      ['1'],
      ['1', '2'],
      ['2'],
      ['3'],
      ['3'],
      ['4'],
    ])
  })

  it('タクミンは ためる攻撃と全体攻撃を持ち、技は なおしや。攻撃力は ふつう の仲間3匹の Lv ごとの最大HPの増え以下（7.1・N17）', () => {
    const boss = monster('takumin-factory')
    expect(boss.charge).toBe(true)
    expect(boss.sweep).toBe(true)
    expect(boss.skill).toBe('resetSpells')
    expect(boss.attack).toBeLessThanOrEqual(BALANCE.party.hpTypes.normal.perLevel * PARTY_SIZE_MAX)
  })

  it('ザコは9種。テーマの弱点は 4/9。いちばん攻撃力が高いのは奥のテツギュウだけ', () => {
    const zako = zakoOf('factory')
    expect(zako).toHaveLength(9)
    expect(zako.filter((m) => factory.theme.includes(m.weakness))).toHaveLength(4)
    const top = Math.max(...zako.map((m) => m.attack))
    expect(zako.filter((m) => m.attack === top).map((m) => m.id)).toEqual(['tetsugyu-factory'])
  })

  it('並びの決まり：ザコの HP の合計と ぬしの HP×攻撃力は、お祭りの町より大きく、伸びは 1.3倍まで（手順書 2章）', () => {
    const sum = (id: string) => zakoOf(id).reduce((n, m) => n + m.hp, 0)
    expect(sum('factory')).toBeGreaterThan(sum('festival'))
    const power = (id: string) => monster(id).hp * monster(id).attack
    expect(power('takumin-factory')).toBeGreaterThan(power('mikeondo-festival'))
    expect(power('takumin-factory') / power('mikeondo-festival')).toBeLessThanOrEqual(1.3)
  })

  it('オルゴリの経験値は、からくり工場のどのザコよりも多い（M16 の2章の5）', () => {
    const rare = monster('orugori-factory')
    for (const m of zakoOf('factory')) expect(rare.exp, m.id).toBeGreaterThan(m.exp)
  })
})

describe('地図の「行けるように なった！」（からくり工場）', () => {
  const save = (() => {
    const s = newSave({ id: 'p', now: 0, name: 'テスト', difficulty: 'relaxed', display: 'kanji' })
    const cleared = ['forest', 'cave', 'ruins', 'fruit', 'snow', 'festival']
    return {
      ...s,
      progress: { ...s.progress, clearedAreaIds: cleared },
      records: Object.fromEntries(cleared.map((id) => [id, { stages: {}, boss: null, clears: 1 }])),
    }
  })()
  const upcoming = Object.fromEntries(Object.keys(MAP_UPCOMING).map((id) => [id, id]))
  const spots = mapSpots(content.areas, content.art, save, upcoming)

  it('からくり工場は「まだ作っていないエリア」から外れ、地図で遊べる', () => {
    expect(Object.keys(MAP_UPCOMING)).not.toContain('factory')
    expect(spots.find((s) => s.id === 'factory')?.playable).toBe(true)
  })

  it('前からお祭りの町をクリアしていて、からくり工場をまだ遊んでいなければ、1回だけ知らせる（open:factory）', () => {
    expect(pendingAreaOpen(spots, save)?.id).toBe('factory')
    expect(areaOpenTip('factory')).toBe('open:factory')
    const seen = {
      ...save,
      tutorial: {
        ...save.tutorial,
        seenTips: [...save.tutorial.seenTips, areaOpenTip('factory')],
      },
    }
    expect(pendingAreaOpen(mapSpots(content.areas, content.art, seen, upcoming), seen)).toBeNull()
  })
})
