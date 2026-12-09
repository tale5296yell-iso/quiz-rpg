// BGM の望む状態と今の状態の合わせ方（M11 の D9・C1b）

import { describe, expect, it } from 'vitest'
import { type BgmFacts, planBgm, shouldRender } from './reconcile.ts'

const base: BgmFacts = {
  enabled: true,
  running: true,
  desired: 'map',
  ready: true,
  current: null,
}

describe('planBgm', () => {
  it('鳴らせる：書き出し済みなら始める', () => {
    expect(planBgm(base)).toBe('start')
  })

  it('同じ曲が鳴っていれば何もしない（地図 → ステータス → 地図で頭に戻らない）', () => {
    expect(planBgm({ ...base, current: 'map' })).toBe('none')
  })

  it('ちがう曲が鳴っていれば切り替える', () => {
    expect(planBgm({ ...base, current: 'title' })).toBe('switch')
  })

  it('書き出し中に画面が変わった：今の曲（もう望まれていない）だけ止めて待つ', () => {
    expect(planBgm({ ...base, desired: 'forest', ready: false, current: 'map' })).toBe('stop')
    expect(planBgm({ ...base, desired: 'forest', ready: false, current: null })).toBe('none')
  })

  it('書き出しの完了が遅れて届いても、望む曲が変わっていれば鳴らさない', () => {
    // 'forest' の書き出しが終わったが、そのときはもう無音（ボスの手前）を望んでいる
    expect(planBgm({ ...base, desired: null, ready: false, current: null })).toBe('none')
  })

  it('オフにしたら止める・オフなら始めない', () => {
    expect(planBgm({ ...base, enabled: false, current: 'map' })).toBe('stop')
    expect(planBgm({ ...base, enabled: false })).toBe('none')
  })

  it('動いていない（最初のタップの前・裏に回った）なら始めない', () => {
    expect(planBgm({ ...base, running: false })).toBe('none')
    expect(planBgm({ ...base, running: false, current: 'map' })).toBe('stop')
  })

  it('無音を望めば止める', () => {
    expect(planBgm({ ...base, desired: null, current: 'forest' })).toBe('stop')
  })
})

describe('shouldRender', () => {
  it('オンで、まだ書き出していない曲だけ', () => {
    expect(shouldRender(true, 'map', false)).toBe(true)
    expect(shouldRender(true, 'map', true)).toBe(false)
    expect(shouldRender(false, 'map', false)).toBe(false)
    expect(shouldRender(true, null, false)).toBe(false)
  })
})
