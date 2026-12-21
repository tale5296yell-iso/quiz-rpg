// 火山の谷（M29）の本番のデータの決まり。計画は docs/plans/M29.md、顔ぶれは docs/monster-roster.md の「エリア10」。
// 数値の調整値（HP・攻撃力・目安 Lv など）とステージ名は固定しない。問題のファイルの外の警告0件は content-ruins.test.ts が全エリアで確かめる。

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE } from '../src/game/balance.ts'
import { newSave } from '../src/game/save.ts'
import { areaRareIds } from '../src/game/stages.ts'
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
const volcano = area('volcano')
const zakoOf = (id: string) =>
  [...new Set(area(id).stages.flatMap((s) => s.monsterIds))].map(monster)

/** 顔ぶれ表（docs/monster-roster.md エリア10）のザコ9種。番号順。weakness は表の「弱点」 */
const ZAKO = [
  { base: 'hiimori', weakness: 'rika', favorite: 'eigo', skill: 'favoriteCall', hpType: 'frail' },
  { base: 'hinotoge', weakness: 'chiri', favorite: 'sansu', skill: 'cover', hpType: 'sturdy' },
  { base: 'kurozuno', weakness: 'kotoba', favorite: 'chiri', skill: 'starUp', hpType: 'normal' },
  { base: 'gotsutokage', weakness: 'sansu', favorite: 'rika', skill: 'endure', hpType: 'sturdy' },
  {
    base: 'hibayabusa',
    weakness: 'sports',
    favorite: 'norimono',
    skill: 'double',
    hpType: 'frail',
  },
  { base: 'yoroiwani', weakness: 'chiri', favorite: 'ikimono', skill: 'cover', hpType: 'sturdy' },
  {
    base: 'hinokiba',
    weakness: 'rika',
    favorite: 'nazonazo',
    skill: 'steadyDouble',
    hpType: 'normal',
  },
  { base: 'magutora', weakness: 'eigo', favorite: 'geijutsu', skill: 'chain', hpType: 'normal' },
  { base: 'kazandon', weakness: 'rekishi', favorite: 'tabemono', skill: 'cheer', hpType: 'sturdy' },
] as const
const zakoId = (n: number) => `${ZAKO[n - 1]?.base ?? ''}-volcano`

/** 計画 2章の表：ステージごとの出現候補（ZAKO の番号）と、必ずそこにいる会話役 */
const STAGES = [
  { candidates: [1, 2, 3, 4], speaker: 1, field: 1 },
  { candidates: [2, 3, 4, 5], speaker: 3, field: 2 },
  { candidates: [3, 4, 5, 6], speaker: 4, field: 2 },
  { candidates: [4, 5, 6, 7], speaker: 5, field: 3 },
  { candidates: [5, 6, 7, 8], speaker: 6, field: 3 },
  { candidates: [4, 6, 7, 8], speaker: 7, field: 4 },
  { candidates: [6, 7, 8, 9], speaker: 9, field: 4 },
] as const

describe('火山の谷（M29）', () => {
  it('本番のデータにエラーも警告もない（問題のファイルの外）', () => {
    expect(parsed.issues.filter((i) => !i.where.startsWith('questions/'))).toEqual([])
  })

  it('order 10・テーマは りか と ちり・ステージ7つ（各4戦）・ぬしはゴウエン・レアはホノオドリ・修行の子3段', () => {
    expect(volcano.order).toBe(10)
    expect(volcano.theme).toEqual(['rika', 'chiri'])
    expect(volcano.stages).toHaveLength(7)
    expect(volcano.stages.every((s) => (s.name ?? '') !== '' && s.zakoCount === 4)).toBe(true)
    expect(volcano.bossId).toBe('gouen-volcano')
    expect(monster('gouen-volcano').name).toBe('ゴウエン')
    expect(areaRareIds(volcano)).toEqual(['honoodori-volcano'])
    expect(volcano.trainingMonsterIds).toEqual([
      'training1-volcano',
      'training2-volcano',
      'training3-volcano',
    ])
  })

  it('全ステージに王冠3個（ミッション3つ）と目安 Lv がある', () => {
    expect(volcano.stages.every((s) => s.missions.length === 3)).toBe(true)
    expect(volcano.stages.every((s) => s.guide !== undefined)).toBe(true)
  })

  it('ステージの出現候補（計画 2章の表）：各ステージ4種の候補が表どおり', () => {
    expect(volcano.stages.map((s) => s.monsterIds)).toEqual(
      STAGES.map((s) => s.candidates.map(zakoId)),
    )
  })

  it('会話役が、そのステージに必ず出る', () => {
    STAGES.forEach((st, i) => {
      expect(volcano.stages[i]?.monsterIds, `ステージ${i + 1}`).toContain(zakoId(st.speaker))
    })
  })

  it('道の絵の並び（1・2・2・3・3・4・4）で、ザコ戦専用の背景はない', () => {
    expect(volcano.stages.map((s) => s.fields)).toEqual(
      STAGES.map((s) => [`volcano-field-${s.field}`]),
    )
    expect(volcano.art?.battle).toBeUndefined()
  })

  it('ザコは9種。弱点・得意・スキル・体格が顔ぶれ表どおりで、テーマの弱点は 4/9', () => {
    const zako = zakoOf('volcano')
    expect(zako).toHaveLength(9)
    expect(zako.filter((m) => volcano.theme.includes(m.weakness))).toHaveLength(4)
    ZAKO.forEach((z, i) => {
      const m = monster(zakoId(i + 1))
      expect(m.baseId, z.base).toBe(z.base)
      expect(
        { weakness: m.weakness, favorite: m.favorite, skill: m.skill, hpType: m.hpType },
        z.base,
      ).toEqual({
        weakness: z.weakness,
        favorite: z.favorite,
        skill: z.skill,
        hpType: z.hpType,
      })
    })
  })

  it('ためる攻撃はカザンドンとゴウエンだけ。全体攻撃はゴウエンだけ。カザンドンは最後のステージにだけ出る', () => {
    const zako = zakoOf('volcano')
    expect(zako.filter((m) => m.charge === true).map((m) => m.id)).toEqual(['kazandon-volcano'])
    expect(zako.some((m) => m.sweep === true)).toBe(false)
    const boss = monster('gouen-volcano')
    expect(boss.charge).toBe(true)
    expect(boss.sweep).toBe(true)
    expect(
      volcano.stages.flatMap((s, i) => (s.monsterIds.includes('kazandon-volcano') ? [i + 1] : [])),
    ).toEqual([7])
  })

  it('ゴウエンは食べ物が弱点・スポーツが得意・仲間の技は ほんき・体格はじょうぶ（ザコより強く、ぬしの HP が最大）', () => {
    const boss = monster('gouen-volcano')
    expect(boss.weakness).toBe('tabemono')
    expect(boss.favorite).toBe('sports')
    expect(boss.skill).toBe('honki')
    expect(boss.hpType).toBe('sturdy')
    for (const m of zakoOf('volcano')) expect(boss.hp, m.id).toBeGreaterThan(m.hp)
  })

  it('ホノオドリは経験値型のレア：けいけんアップで、どのザコよりも経験値が多い（M16 の2章の5）', () => {
    const rare = monster('honoodori-volcano')
    expect(rare.skill).toBe('expUp')
    for (const m of zakoOf('volcano')) expect(rare.exp, m.id).toBeGreaterThan(m.exp)
  })

  it('並びの決まり：最終ステージのザコとぬしの HP×攻撃力は図書館より大きく、伸びは 1.5倍まで', () => {
    const power = (id: string) => monster(id).hp * monster(id).attack
    const lastStage = (id: string) => {
      const stage = area(id).stages.at(-1)
      if (stage === undefined) throw new Error(id)
      return (
        (stage.monsterIds.reduce((sum, mid) => sum + power(mid), 0) * stage.zakoCount) /
        stage.monsterIds.length
      )
    }
    expect(lastStage('volcano')).toBeGreaterThan(lastStage('library'))
    expect(lastStage('volcano') / lastStage('library')).toBeLessThanOrEqual(1.5)
    expect(power('gouen-volcano')).toBeGreaterThan(power('shokan-library'))
    expect(power('gouen-volcano') / power('shokan-library')).toBeLessThanOrEqual(1.5)
  })

  it('修行の子は3段で、HP が段ごとに増える', () => {
    const [a, b, c] = (volcano.trainingMonsterIds ?? []).map(monster)
    expect(a?.hp ?? 0).toBeLessThan(b?.hp ?? 0)
    expect(b?.hp ?? 0).toBeLessThan(c?.hp ?? 0)
  })
})

describe('地図の「行けるように なった！」（火山の谷）', () => {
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
      'library',
    ]
    return {
      ...s,
      progress: { ...s.progress, clearedAreaIds: cleared },
      records: Object.fromEntries(cleared.map((id) => [id, { stages: {}, boss: null, clears: 1 }])),
    }
  })()
  const upcoming = Object.fromEntries(Object.keys(MAP_UPCOMING).map((id) => [id, id]))
  const spots = mapSpots(content.areas, content.art, save, upcoming)

  it('火山は「まだ作っていないエリア」から外れ、地図で遊べる', () => {
    expect(Object.keys(MAP_UPCOMING)).not.toContain('volcano')
    expect(spots.find((s) => s.id === 'volcano')?.playable).toBe(true)
  })

  it('図書館をクリアしていて、火山をまだ遊んでいなければ、1回だけ知らせる（open:volcano）', () => {
    expect(pendingAreaOpen(spots, save)?.id).toBe('volcano')
    expect(areaOpenTip('volcano')).toBe('open:volcano')
    const seen = {
      ...save,
      tutorial: {
        ...save.tutorial,
        seenTips: [...save.tutorial.seenTips, areaOpenTip('volcano')],
      },
    }
    expect(pendingAreaOpen(mapSpots(content.areas, content.art, seen, upcoming), seen)).toBeNull()
  })
})
