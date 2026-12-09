import { describe, expect, it } from 'vitest'
import { coverKind, transitionFor } from './transitionView.ts'

describe('transitionFor', () => {
  it('地図からエリアへは enter、エリアから地図へは exit', () => {
    expect(transitionFor('map', 'interlude')).toBe('enter')
    expect(transitionFor('map', 'battle')).toBe('enter')
    expect(transitionFor('battle', 'map')).toBe('exit')
    expect(transitionFor('defeat', 'map')).toBe('exit')
    expect(transitionFor('victory', 'afterClear')).toBe('exit')
  })

  it('タイトルから地図は depart、図鑑・ステータスは open と close', () => {
    expect(transitionFor('title', 'map')).toBe('depart')
    expect(transitionFor('select', 'map')).toBe('depart')
    expect(transitionFor('map', 'zukan')).toBe('open')
    expect(transitionFor('afterClear', 'status')).toBe('open')
    expect(transitionFor('zukan', 'map')).toBe('close')
    expect(transitionFor('map', 'title')).toBe('fade')
    expect(transitionFor('title', 'select')).toBe('fade')
  })

  it('道中と戦闘の切り替えは、演出の再生に任せる（null）。勝ち・負けの画面へは明ける', () => {
    expect(transitionFor('interlude', 'battle')).toBeNull()
    expect(transitionFor('battle', 'interlude')).toBeNull()
    expect(transitionFor('battle', 'victory')).toBe('flash')
    expect(transitionFor('battle', 'defeat')).toBe('fade')
    expect(transitionFor('victory', 'interlude')).toBe('fade')
    expect(transitionFor('defeat', 'interlude')).toBe('fade')
  })

  it('同じ画面と、地図どうしは null', () => {
    expect(transitionFor('map', 'map')).toBeNull()
    expect(transitionFor('afterClear', 'map')).toBeNull()
  })
})

describe('coverKind', () => {
  it('ボタンで画面の外へ出るときだけ覆う', () => {
    expect(coverKind('map', 'interlude')).toBe('enter')
    expect(coverKind('battle', 'map')).toBe('exit')
    expect(coverKind('map', 'zukan')).toBe('open')
  })

  it('ゲームの中の画面どうしと、白い光（覆う長さが 0）は覆わない', () => {
    expect(coverKind('battle', 'victory')).toBeNull()
    expect(coverKind('victory', 'interlude')).toBeNull()
    expect(coverKind('battle', 'defeat')).toBeNull()
    expect(coverKind('map', 'map')).toBeNull()
  })
})
