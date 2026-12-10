// レアモンスターの画面の判断（M16 の D3）：図鑑の枠と数、倒したときの見出しと札（3通り）、出会いの演出と音。
// 共有の fixtures は変えず、テストの中で写した content にレアを足す（M16 の計画レビューの必須）。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../../tests/fixtures/content.ts'
import { act, battleOf, fightUntilEnd, runOf, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Monster } from '../../data/schema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext, type GameContext } from '../../game/context.ts'
import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'
import { clearBadges } from '../components/Reward.tsx'
import { buildTimeline } from '../effects/timeline.ts'
import { cueSfx } from '../sound/sfx.ts'
import { battleView } from './battleView.ts'
import { defeatedHeadline, outcomeView } from './outcomeView.ts'
import { statusView } from './statusView.ts'
import { zukanAreas } from './zukanView.ts'

const RARE: Monster = {
  id: 'rare-forest',
  baseId: 'rare',
  name: 'レアン',
  look: 'cute',
  hp: 1,
  attack: 1,
  exp: 18,
  weakness: 'nazonazo',
  art: { emoji: '🍀' },
  description: 'めずらしい',
}
const base = fixtureContent('full')
const ctx: GameContext = createGameContext(
  {
    ...base,
    monsters: [...base.monsters, RARE],
    areas: base.areas.map((a) => (a.id === 'forest' ? { ...a, rareMonsterId: RARE.id } : a)),
  },
  { ...BALANCE, rare: { chancePerStage: 1 } },
)
const explorer = (): Save => {
  const save = veteran()
  return { ...save, progress: { ...save.progress, reachedStage: { forest: 4 } } }
}

/** レアの戦闘の頭（ステージ1、チュートリアル済み。割合 1 なのでどちらかがレア） */
function toRareBattle(): { prev: Save; save: Save } {
  let save = act(explorer(), { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 3 }, ctx)
  for (let i = 0; i < 5; i++) {
    const prev = save
    save = act(save, { type: 'advance' }, ctx)
    if (battleOf(save).monsterId === RARE.id) return { prev, save }
    save = act(fightUntilEnd(save, ctx, true), { type: 'next' }, ctx)
  }
  throw new Error('レアに出会いません')
}

describe('出会いの演出（timeline・音・戦闘中のきらめき）', () => {
  it('道中の「！」の cue と あらわれた の cue に rare が付き、文は「めずらしい モンスター」、音はレアの音', () => {
    const { prev, save } = toRareBattle()
    const cues = buildTimeline(prev, save, ctx)
    const encounter = cues.find((c) => c.kind === 'encounter')
    const appear = cues.find((c) => c.kind === 'appear')
    expect(encounter?.rare).toBe(true)
    expect(appear?.rare).toBe(true)
    expect(appear?.text).toContain('めずらしい')
    expect(appear === undefined ? null : cueSfx(appear)).toEqual({ id: 'rare', delayMs: 0 })
    expect(battleView(save, ctx)?.rare).toBe(true)
  })

  it('ふつうのザコの あらわれた は今のまま（音なし）', () => {
    const plain = createGameContext(base, BALANCE)
    const prev = act(
      explorer(),
      { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 3 },
      plain,
    )
    const save = act(prev, { type: 'advance' }, plain)
    const appear = buildTimeline(prev, save, plain).find((c) => c.kind === 'appear')
    expect(appear?.rare).toBe(false)
    expect(appear === undefined ? null : cueSfx(appear)).toBeNull()
    expect(battleView(save, plain)?.rare).toBe(false)
  })
})

describe('倒したときの見出しと札（3通り）', () => {
  it('レアに勝つと outcomeView.rare。メッセージ欄の見出しは「めずらしい モンスターを たおした！」、勝利の画面の札は「めずらしい！」', () => {
    const { save } = toRareBattle()
    const won = fightUntilEnd(save, ctx, true)
    const view = outcomeView(won, ctx)
    expect(view?.rare).toBe(true)
    if (view === null) throw new Error('結果がありません')
    // ステージの途中（メッセージ欄）
    expect(defeatedHeadline(view)).toBe(say(OUTCOME.rareDefeated))
    // ステージクリア・呪文の勝利の画面（RewardHead の札。clearBadges はステージクリアの札）
    expect(clearBadges(view)).toContain(say(OUTCOME.rareBadge))
  })

  it('ふつうのザコなら、見出しは「〇〇を たおした！」で札もない（レアのないコンテンツで1戦する）', () => {
    const plain = createGameContext(base, BALANCE)
    const entered = act(
      act(explorer(), { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 3 }, plain),
      { type: 'advance' },
      plain,
    )
    const view = outcomeView(fightUntilEnd(entered, plain, true), plain)
    if (view === null) throw new Error('結果がありません')
    expect(view.rare).toBe(false)
    expect(defeatedHeadline(view)).toBe(say(OUTCOME.defeated, { monster: view.monster.name }))
    expect(clearBadges(view)).not.toContain(say(OUTCOME.rareBadge))
  })
})

describe('図鑑（金の枠と「レア n/M」。エリア・全体の数には入れない）', () => {
  it('出会う前：エリアの数にレアは入らず、レアは別の欄（未遭遇）', () => {
    const forest = zukanAreas(ctx.content.areas, ctx.index.monsterById, explorer())[0]
    expect(forest?.entries.some((e) => e.monster.id === RARE.id)).toBe(false)
    expect(forest?.rare.map((e) => [e.monster.id, e.state, e.isRare])).toEqual([
      [RARE.id, 'unseen', true],
    ])
    expect(forest?.rareMet).toBe(0)
  })

  it('出会った後：レアは 1/1、ステータスの全体の数は変わらず、レアは別に数える', () => {
    const met: Save = { ...explorer(), bestiary: { [RARE.id]: { status: 'met', defeated: 1 } } }
    const forest = zukanAreas(ctx.content.areas, ctx.index.monsterById, met)[0]
    expect(forest?.rareMet).toBe(1)
    expect(forest?.met).toBe(0)
    const status = statusView(met, ctx)
    expect(status.zukanMet).toBe(0)
    expect(status.zukanRare).toEqual({ met: 1, total: 1 })
  })

  it('レアのないコンテンツでは、レアの欄は空（数も 0/0）', () => {
    const plain = createGameContext(base, BALANCE)
    const forest = zukanAreas(plain.content.areas, plain.index.monsterById, explorer())[0]
    expect(forest?.rare).toEqual([])
    expect(statusView(explorer(), plain).zukanRare).toEqual({ met: 0, total: 0 })
    expect(
      runOf(
        act(explorer(), { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 1 }, plain),
      ).zakoIds,
    ).not.toContain(RARE.id)
  })
})
