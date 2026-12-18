// 魔法の図書館（M28 の A2）の本番のデータの決まり。問題のファイルの外の警告0件は content-ruins.test.ts が全エリアで確かめる。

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
const library = area('library')
const zakoOf = (id: string) =>
  [...new Set(area(id).stages.flatMap((s) => s.monsterIds))].map(monster)

describe('魔法の図書館（M28 の A2）', () => {
  it('本番のデータにエラーも警告もない（問題のファイルの外）', () => {
    expect(parsed.issues.filter((i) => !i.where.startsWith('questions/'))).toEqual([])
  })

  it('order 9・テーマは ことばと えいご・ステージ7つ（名前つき、M28 の Q2）・ぬしはショカン・レアはルミフェレ・修行の子3段', () => {
    expect(library.order).toBe(9)
    expect(library.theme).toEqual(['kotoba', 'eigo'])
    expect(library.stages).toHaveLength(7)
    expect(library.stages.every((s) => (s.name ?? '') !== '' && s.zakoCount === 4)).toBe(true)
    expect(library.bossId).toBe('shokan-library')
    expect(monster('shokan-library').name).toBe('ショカン')
    expect(areaRareIds(library)).toEqual(['lumifere-library'])
    expect(monster('lumifere-library').skill).toBe('shards')
    expect(library.trainingMonsterIds).toEqual([
      'training1-library',
      'training2-library',
      'training3-library',
    ])
  })

  it('戦闘の背景は作らない（M26 の D12）。ぬし戦の背景だけ。窓の絵が無い間は art.sheet を書かない（色の窓）', () => {
    expect(library.art?.battle).toBeUndefined()
    expect(library.art?.boss).toBeDefined()
    expect(library.art?.sheet).toBeUndefined()
  })

  it('全ステージに目安 Lv がある（M25。pnpm sim --guide の値）', () => {
    expect(library.stages.every((s) => s.guide !== undefined)).toBe(true)
  })

  it('ステージの道の絵の並び（7ステージ：S1[1]・S2[2]・S3[2]・S4[3]・S5[3]・S6[4]・S7[4]。ステージの名前の場所の絵で始まる）', () => {
    expect(library.stages.map((s) => s.fields?.map((f) => f.replace(/^.*-field-/, '')))).toEqual([
      ['1'],
      ['2'],
      ['2'],
      ['3'],
      ['3'],
      ['4'],
      ['4'],
    ])
  })

  it('物語の道の話し手（下書きの道1〜7）が、そのステージに出る', () => {
    const speakers = ['shiorin', 'pendori', 'yomimi', 'nazofin', 'houkin', 'mojikui', 'zousho']
    speakers.forEach((base, i) => {
      expect(library.stages[i]?.monsterIds, base).toContain(`${base}-library`)
    })
  })

  it('ショカンは ためる攻撃と全体攻撃と ひらくほん を持つ。攻撃力は ふつう の仲間3匹の Lv ごとの最大HPの増え以下（7.1・N17）', () => {
    const boss = monster('shokan-library')
    expect(boss.charge).toBe(true)
    expect(boss.sweep).toBe(true)
    expect(boss.skill).toBe('openBook')
    expect(boss.attack).toBeLessThanOrEqual(BALANCE.party.hpTypes.normal.perLevel * PARTY_SIZE_MAX)
  })

  it('ザコは9種。テーマの弱点は 4/9。ためる攻撃のザコは奥のゾウショだけ（M28 の Q4）で、最後のステージにだけ出る', () => {
    const zako = zakoOf('library')
    expect(zako).toHaveLength(9)
    expect(zako.filter((m) => library.theme.includes(m.weakness))).toHaveLength(4)
    expect(zako.filter((m) => m.charge === true).map((m) => m.id)).toEqual(['zousho-library'])
    expect(
      library.stages.flatMap((s, i) => (s.monsterIds.includes('zousho-library') ? [i + 1] : [])),
    ).toEqual([7])
  })

  it('並びの決まり：ザコの HP の合計と ぬしの HP×攻撃力は、星の天文台より大きく、伸びは 1.5倍まで（手順書 2章）', () => {
    const sum = (id: string) => zakoOf(id).reduce((n, m) => n + m.hp, 0)
    expect(sum('library')).toBeGreaterThan(sum('observatory'))
    const power = (id: string) => monster(id).hp * monster(id).attack
    expect(power('shokan-library')).toBeGreaterThan(power('tenmon-observatory'))
    expect(power('shokan-library') / power('tenmon-observatory')).toBeLessThanOrEqual(1.5)
  })

  it('ルミフェレの経験値は、魔法の図書館のどのザコよりも多い（M16 の2章の5）', () => {
    const rare = monster('lumifere-library')
    for (const m of zakoOf('library')) expect(rare.exp, m.id).toBeGreaterThan(m.exp)
  })
})

describe('地図の「行けるように なった！」（魔法の図書館）', () => {
  const save = (() => {
    const s = newSave({ id: 'p', now: 0, name: 'テスト', difficulty: 'relaxed', display: 'kanji' })
    const cleared = [
      'forest',
      'cave',
      'ruins',
      'fruit',
      'snow',
      'festival',
      'factory',
      'observatory',
    ]
    return {
      ...s,
      progress: { ...s.progress, clearedAreaIds: cleared },
      records: Object.fromEntries(cleared.map((id) => [id, { stages: {}, boss: null, clears: 1 }])),
    }
  })()
  const upcoming = Object.fromEntries(Object.keys(MAP_UPCOMING).map((id) => [id, id]))
  const spots = mapSpots(content.areas, content.art, save, upcoming)

  it('魔法の図書館は「まだ作っていないエリア」から外れ、地図で遊べる', () => {
    expect(Object.keys(MAP_UPCOMING)).not.toContain('library')
    expect(spots.find((s) => s.id === 'library')?.playable).toBe(true)
  })

  it('前から星の天文台をクリアしていて、図書館をまだ遊んでいなければ、1回だけ知らせる（open:library）', () => {
    expect(pendingAreaOpen(spots, save)?.id).toBe('library')
    expect(areaOpenTip('library')).toBe('open:library')
    const seen = {
      ...save,
      tutorial: {
        ...save.tutorial,
        seenTips: [...save.tutorial.seenTips, areaOpenTip('library')],
      },
    }
    expect(pendingAreaOpen(mapSpots(content.areas, content.art, seen, upcoming), seen)).toBeNull()
  })
})
