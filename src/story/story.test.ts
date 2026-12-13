// 物語の場面の並びと、手書きの字（M22 の D2・D5）

import { describe, expect, it } from 'vitest'
import { STORY_CHAPTERS } from '../text/story.ts'
import { glueRuby } from './glue.ts'
import { HANDS, handLines, letterGlyphs } from './handwriting.ts'
import { canSkip, sceneSteps, skipTo } from './sceneSteps.ts'

describe('場面の並び', () => {
  it('ぬしの前は、会話 → 手紙 → 「勝負だ！」の1窓。2回目からは1窓だけで、手紙は出ない', () => {
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      const steps = sceneSteps({ kind: 'boss', areaId, first: true })
      expect(steps.at(-2)?.kind, areaId).toBe('letter')
      expect(steps.filter((s) => s.kind === 'letter')).toHaveLength(1)
      expect(steps.at(-1)?.kind).toBe('talk')
      const again = sceneSteps({ kind: 'boss', areaId, first: false })
      expect(again.map((s) => s.kind)).toEqual(['talk'])
    }
  })
  it('ぬしの前で飛ばすと、手紙へ（必ず1回は開く）。手紙の後と、ほかの場面では終わり', () => {
    const boss = sceneSteps({ kind: 'boss', areaId: 'forest', first: true })
    const letter = boss.findIndex((s) => s.kind === 'letter')
    expect(skipTo(boss, 0)).toBe(letter)
    expect(skipTo(boss, letter + 1)).toBeNull()
    expect(skipTo(sceneSteps({ kind: 'prologue' }), 0)).toBeNull()
  })
  it('［とばす］は2窓以上の場面だけ。キノコンの会話には出さない', () => {
    expect(canSkip({ kind: 'prologue' })).toBe(true)
    expect(canSkip({ kind: 'entry', areaId: 'cave' })).toBe(true)
    expect(canSkip({ kind: 'road', areaId: 'cave', stageIndex: 0 })).toBe(false)
    expect(canSkip({ kind: 'tutorial', areaId: 'forest', part: 'before' })).toBe(false)
    expect(canSkip({ kind: 'boss', areaId: 'forest', first: false })).toBe(false)
  })
  it('文のない場面（森の入り口・まだ作っていないエリア・足りないステージ）は空', () => {
    expect(sceneSteps({ kind: 'entry', areaId: 'forest' })).toEqual([])
    expect(sceneSteps({ kind: 'entry', areaId: 'fruit' })).toEqual([])
    expect(sceneSteps({ kind: 'road', areaId: 'forest', stageIndex: 99 })).toEqual([])
  })
})

describe('手書きの字', () => {
  const lines = ['いそへ', '{水|みず}を ちゃんと {飲|の}めよ。', '{父|ちち}より']
  it('毎回同じ形になり、同じ字でも場所で形が変わる', () => {
    expect(handLines(lines, HANDS.thin)).toEqual(handLines(lines, HANDS.thin))
    const twice = handLines(['ああ'], HANDS.strong)[0]?.words[0]?.[0]?.glyphs
    expect(twice?.[0]?.tilt).not.toBe(twice?.[1]?.tilt)
  })
  it('語ごとに分け、ふりがなは漢字のかたまりに付く。最後の行は右に寄せる', () => {
    const out = handLines(lines, HANDS.strong)
    expect(out[1]?.words).toHaveLength(3)
    expect(out[1]?.words[0]?.[0]?.ruby).toBe('みず')
    expect(out.map((l) => l.sign)).toEqual([false, false, true])
  })
  it('弱りは線の細さと乱れで見せる（strong → thin → shaky）', () => {
    expect(HANDS.thin.stroke).toBeLessThan(HANDS.strong.stroke)
    expect(HANDS.shaky.edge).toBeGreaterThan(HANDS.thin.edge * 2)
    expect(HANDS.strong.fading).toBe(0)
  })
  it('書体に入れる字は、ふりがなを除いて1回ずつ', () => {
    expect(letterGlyphs([{ lines: ['{水|みず}を を'] }])).toBe('を水')
  })
})

describe('glueRuby（ふりがなの前後で行を切らない）', () => {
  it('かなと ふりがなの字の間に、切らない印を入れる', () => {
    expect(glueRuby('お{父|とう}さん')).toBe('お⁠{父|とう}⁠さん')
    expect(glueRuby('{木|き}{陰|かげ}')).toBe('{木|き}⁠{陰|かげ}')
  })
  it('空白・句読点・閉じかっこの所では切れるまま', () => {
    const text = 'いそ。{行|い}く 「{夢|ゆめ}」{見|み} {朝|あさ}、{夜|よる}'
    expect(glueRuby(text)).toBe('いそ。{行|い}⁠く 「⁠{夢|ゆめ}」{見|み} {朝|あさ}、{夜|よる}')
  })
  it('2回かけても同じ', () => {
    const once = glueRuby('お{父|とう}さんの {帽子|ぼうし}よ')
    expect(glueRuby(once)).toBe(once)
  })
})
