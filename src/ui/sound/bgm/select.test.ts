// どの曲を鳴らすか（M11 の D3・C1）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../../tests/fixtures/content.ts'
import { battleOf, enter, fresh, runOf } from '../../../../tests/fixtures/play.ts'
import type { Save } from '../../../data/saveSchema.ts'
import type { Cue, CueKind } from '../../effects/timeline.ts'
import { BOSS_BGM_DELAY_MS, bgmOf } from './select.ts'

const ctx = fixtureContext('full')

const cue = (kind: CueKind): Cue => ({
  kind,
  text: '',
  effect: 'none',
  amount: null,
  enemyHp: 1,
  members: [],
  targets: [],
  targetAmounts: [],
  weaknessKnown: false,
  favoriteKnown: false,
  combo: 0,
  prepared: null,
  shield: false,
  charging: false,
  attackKind: null,
  favorite: false,
  attacker: null,
  attackStyle: null,
  praise: null,
  typed: false,
  rare: false,
})

/** 森のザコ戦 */
const zako = enter(fresh(), ctx)

/** 森のボス戦 */
const boss: Save = (() => {
  const run = runOf(zako)
  return { ...zako, run: { ...run, battle: { ...battleOf(zako), isBoss: true } } }
})()

const fieldOnly: Save = { ...zako, run: { ...runOf(zako), battle: null } }

describe('bgmOf', () => {
  it('タイトル・選択・作成は title', () => {
    for (const screen of ['title', 'select', 'create'] as const) {
      expect(bgmOf(screen, null, null)).toEqual({ id: 'title', delayMs: 0 })
    }
  })

  it('ステージ一覧は、そのエリアの曲（エリアが分からなければ map）', () => {
    expect(bgmOf('stages', zako, null, 'forest')).toEqual({ id: 'forest', delayMs: 0 })
    expect(bgmOf('stages', zako, null, null)).toEqual({ id: 'map', delayMs: 0 })
  })

  it.each(['volcano', 'skytemple', 'ice', 'darkforest', 'castle'])(
    '%s は一覧と道中、クリア後に専用曲、戦闘は共通曲',
    (areaId) => {
      const save = { ...zako, run: { ...runOf(zako), areaId } }
      expect(bgmOf('stages', save, null, areaId)?.id).toBe(areaId)
      expect(bgmOf('battle', save, cue('walk'))?.id).toBe(areaId)
      expect(bgmOf('battle', save, cue('encounter'))?.id).toBe('battle')
      expect(bgmOf('battle', save, cue('bossAppear'))?.id).toBe('boss')
      expect(bgmOf('stageClear', save, null)?.after).toBe(areaId)
    },
  )

  it('ステージクリアは、短いクリアの曲を1回鳴らしてから、そのエリアの曲（戦闘の曲を引きずらない）', () => {
    expect(bgmOf('stageClear', zako, null)).toEqual({
      id: 'stageClear',
      delayMs: 0,
      after: 'forest',
    })
  })

  it('地図・クリア後・ステータス・仲間・図鑑は同じ地図曲', () => {
    for (const screen of ['map', 'afterClear', 'status', 'companions', 'zukan'] as const) {
      expect(bgmOf(screen, zako, null)).toEqual({ id: 'map', delayMs: 0 })
    }
  })

  it('エリアの曲がない場合はクリアの短い曲の後に地図曲を流す', () => {
    expect(bgmOf('stageClear', null, null)?.after).toBe('map')
  })

  it('道中（歩く間・道中の再開の画面）はエリアの曲', () => {
    expect(bgmOf('interlude', fieldOnly, null)).toEqual({ id: 'forest', delayMs: 0 })
    expect(bgmOf('battle', zako, cue('walkIn'))).toEqual({ id: 'forest', delayMs: 0 })
    expect(bgmOf('battle', zako, cue('walk'))).toEqual({ id: 'forest', delayMs: 0 })
  })

  it('出会いの「！」から、ザコ戦は戦闘の曲', () => {
    expect(bgmOf('battle', zako, cue('encounter'))).toEqual({ id: 'battle', delayMs: 0 })
    expect(bgmOf('battle', zako, cue('appear'))).toEqual({ id: 'battle', delayMs: 0 })
    expect(bgmOf('battle', zako, null)).toEqual({ id: 'battle', delayMs: 0 })
  })

  it('ザコを倒しても、勝利のまとめ・呪文を覚えた画面でも、戦闘の曲のまま', () => {
    expect(bgmOf('victory', zako, null)).toEqual({ id: 'battle', delayMs: 0 })
  })

  it('ボスの手前の歩きは道中の曲、すみかに ふみこむ瞬間は無音、登場から boss（うなりの後に入る）', () => {
    expect(bgmOf('battle', boss, cue('walkBoss'))).toEqual({ id: 'forest', delayMs: 0 })
    expect(bgmOf('battle', boss, cue('lair'))).toBeNull()
    expect(bgmOf('battle', boss, cue('bossAppear'))).toEqual({
      id: 'boss',
      delayMs: BOSS_BGM_DELAY_MS,
    })
    expect(bgmOf('battle', boss, null)).toEqual({ id: 'boss', delayMs: 0 })
  })

  it('とどめ・負けの直前の cue では曲が消えない（結果が先に分からない）', () => {
    for (const kind of ['correct', 'wrong', 'attack', 'weaknessHit', 'enemyAttack'] as const) {
      expect(bgmOf('battle', boss, cue(kind))?.id).toBe('boss')
      expect(bgmOf('battle', zako, cue(kind))?.id).toBe('battle')
    }
  })

  it('ぬしに勝った瞬間（とどめの演出の後）は、曲を止めて余韻にする', () => {
    const run = boss.run
    if (run === null || run.battle === null) throw new Error('戦闘がありません')
    const beaten: Save = {
      ...boss,
      run: { ...run, battle: { ...run.battle, phase: 'result', enemyHp: 0 } },
    }
    expect(bgmOf('battle', beaten, null)).toBeNull()
    expect(bgmOf('battle', beaten, cue('attack'))?.id).toBe('boss')
  })

  it('負けた cue で無音、敗北の画面も無音', () => {
    expect(bgmOf('battle', boss, cue('playerDefeated'))).toBeNull()
    expect(bgmOf('battle', zako, cue('playerDefeated'))).toBeNull()
    expect(bgmOf('defeat', boss, null)).toBeNull()
  })

  it('クリアの画面は clear（ファンファーレは、その前の勝った瞬間に鳴っている）', () => {
    expect(bgmOf('victory', boss, null)).toEqual({ id: 'clear', delayMs: 0 })
  })

  it('曲のないエリアの道中は無音（戦闘の曲は全エリアで共通）', () => {
    const lake: Save = { ...zako, run: { ...runOf(zako), areaId: 'lake' } }
    expect(bgmOf('battle', lake, cue('walk'))).toBeNull()
    expect(bgmOf('battle', lake, null)).toEqual({ id: 'battle', delayMs: 0 })
  })
})
