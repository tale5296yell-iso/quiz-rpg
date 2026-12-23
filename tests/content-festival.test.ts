// お祭りの町（M25 の D4）の本番のデータの決まり。問題のファイルの外の警告0件は content-ruins.test.ts が全エリアで確かめる。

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
const festival = area('festival')
const zakoOf = (id: string) =>
  [...new Set(area(id).stages.flatMap((s) => s.monsterIds))].map(monster)

describe('お祭りの町（M25 の D4）', () => {
  it('order 6・テーマはスポーツと芸術・ステージ8つ（名前つき）・ぬしはミケオンド・レアはキンギョン・修行の子3段', () => {
    expect(festival.order).toBe(6)
    expect(festival.theme).toEqual(['sports', 'geijutsu'])
    expect(festival.stages).toHaveLength(8)
    expect(festival.stages.every((s) => (s.name ?? '') !== '')).toBe(true)
    expect(festival.bossId).toBe('mikeondo-festival')
    expect(monster('mikeondo-festival').name).toBe('ミケオンド')
    expect(areaRareIds(festival)).toEqual(['kingyon-festival'])
    expect(festival.trainingMonsterIds).toEqual([
      'training1-festival',
      'training2-festival',
      'training3-festival',
    ])
  })

  it('8つの面で道の絵が重複しない', () => {
    expect(festival.stages.map((s) => s.fields)).toEqual([
      ['festival-field-1'],
      ['festival-field-5'],
      ['festival-field-6'],
      ['festival-field-7', 'festival-field-2'],
      ['festival-field-3'],
      ['festival-field-8'],
      ['festival-field-9'],
      ['festival-field-4'],
    ])
  })

  it('ミケオンドは ためる攻撃と全体攻撃を持ち、技は おおにぎわい。攻撃力は ふつう の仲間3匹の Lv ごとの最大HPの増え以下（7.1・N17）', () => {
    const boss = monster('mikeondo-festival')
    expect(boss.charge).toBe(true)
    expect(boss.sweep).toBe(true)
    expect(boss.skill).toBe('oonigiwai')
    expect(boss.attack).toBeLessThanOrEqual(BALANCE.party.hpTypes.normal.perLevel * PARTY_SIZE_MAX)
  })

  it('ザコは11種。テーマの弱点は 5/11。いちばん攻撃力が高いのは奥のワッショイだけ。ランク2の型（れんけい・おうえん・ふんばり）がそろう', () => {
    const zako = zakoOf('festival')
    expect(zako).toHaveLength(11)
    expect(zako.filter((m) => festival.theme.includes(m.weakness))).toHaveLength(5)
    const top = Math.max(...zako.map((m) => m.attack))
    expect(zako.filter((m) => m.attack === top).map((m) => m.id)).toEqual(['wasshoi-festival'])
    const skills = new Set(zako.map((m) => m.skill))
    for (const s of ['chain', 'cheer', 'endure'] as const) expect(skills.has(s), s).toBe(true)
  })

  it('並びの決まり：ザコの HP の平均と ぬしの HP×攻撃力は、雪山の村より大きい（roster 7章）', () => {
    // 登場しない種の増減で順序が変わらないよう1体あたりで比較。
    const mean = (id: string) => {
      const enemies = zakoOf(id)
      return enemies.reduce((n, m) => n + m.hp, 0) / enemies.length
    }
    expect(mean('festival')).toBeGreaterThan(mean('snow'))
    const power = (id: string) => monster(id).hp * monster(id).attack
    expect(power('mikeondo-festival')).toBeGreaterThan(power('yukiosa-snow'))
  })

  it('キンギョンの経験値は、お祭りの町のどのザコよりも多い（M16 の2章の5）', () => {
    const rare = monster('kingyon-festival')
    for (const m of zakoOf('festival')) expect(rare.exp, m.id).toBeGreaterThan(m.exp)
  })
})

describe('地図の「行けるように なった！」（M16 の D4。本番の地図とデータ）', () => {
  const save = (() => {
    const s = newSave({ id: 'p', now: 0, name: 'テスト', difficulty: 'relaxed', display: 'kanji' })
    const cleared = ['forest', 'cave', 'ruins', 'fruit', 'snow']
    return {
      ...s,
      progress: { ...s.progress, clearedAreaIds: cleared },
      records: Object.fromEntries(cleared.map((id) => [id, { stages: {}, boss: null, clears: 1 }])),
    }
  })()
  const upcoming = Object.fromEntries(Object.keys(MAP_UPCOMING).map((id) => [id, id]))
  const spots = mapSpots(content.areas, content.art, save, upcoming)

  it('お祭りの町は「まだ作っていないエリア」から外れ、地図で遊べる', () => {
    expect(Object.keys(MAP_UPCOMING)).not.toContain('festival')
    expect(spots.find((s) => s.id === 'festival')?.playable).toBe(true)
  })

  it('前から雪山の村をクリアしていて、お祭りの町をまだ遊んでいなければ、お祭りの町を1回だけ知らせる（open:festival）', () => {
    expect(pendingAreaOpen(spots, save)?.id).toBe('festival')
    expect(areaOpenTip('festival')).toBe('open:festival')
    const seen = {
      ...save,
      tutorial: {
        ...save.tutorial,
        seenTips: [...save.tutorial.seenTips, areaOpenTip('festival')],
      },
    }
    expect(pendingAreaOpen(mapSpots(content.areas, content.art, seen, upcoming), seen)).toBeNull()
  })
})

describe('ステージ一覧の目安 Lv（M25 の D6。値は pnpm sim --guide で出して手で貼る）', () => {
  it('本番のデータは、全部のエリアの全部のステージに guide がある', () => {
    const missing = content.areas.flatMap((a) =>
      a.stages.flatMap((s, i) => (s.guide === undefined ? [`${a.id} のステージ${i + 1}`] : [])),
    )
    expect(missing).toEqual([])
  })
})
