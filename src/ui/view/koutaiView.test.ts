// こうたい の選ぶ窓（M26 の D3）：2段の中身と、閉じる場面。

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, battleOf, choose, enter, runOf, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { say } from '../../text/entry.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'
import { battleView } from './battleView.ts'
import { koutaiPickerView } from './koutaiView.ts'

const ctx = fixtureContext('full')
const KINOKON = 'kinokon-forest'
const MOKOMOKO = 'mokomoko-forest'
const DONGURI = 'donguri-forest'
const HANAPYON = 'hanapyon-forest'
const KUMAGON = 'kumagon-forest'
const PARTY = [KINOKON, MOKOMOKO, DONGURI]

function ready(owned: readonly string[] = [...PARTY, HANAPYON, KUMAGON], clears = 7): Save {
  const v = veteran(0, PARTY)
  const save: Save = {
    ...v,
    progress: {
      ...v.progress,
      companions: owned.map((id) => ({ id, exp: 0, visits: 1 })),
      clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g'].slice(0, clears),
    },
  }
  return enter(save, ctx, 4)
}

describe('koutaiPickerView', () => {
  it('1段目は顔ぶれ（並びのまま）。気絶した子には印が付く', () => {
    const save = ready()
    const run = runOf(save)
    const fainted: Save = {
      ...save,
      run: { ...run, members: run.members.map((m) => (m.id === DONGURI ? { ...m, hp: 0 } : m)) },
    }
    const view = koutaiPickerView(fainted, null, ctx)
    expect(view?.stage).toBe('out')
    expect(view?.list.map((m) => m.id)).toEqual(PARTY)
    expect(view?.list.map((m) => m.fainted)).toEqual([false, false, true])
    // 1段目の札に今の HP（ケガをした子を比べて選べるように）
    expect(view?.list.map((m) => m.hp)).toEqual(runOf(fainted).members.map((m) => m.hp))
    expect(view?.list.every((m) => m.maxHp > 0)).toBe(true)
  })

  it('2段目は 選んだ子と、連れていない仲間（来られる子だけ）', () => {
    const view = koutaiPickerView(ready(), MOKOMOKO, ctx)
    if (view?.stage !== 'in') throw new Error('2段目ではありません')
    expect(view.out.id).toBe(MOKOMOKO)
    expect(view.list.map((m) => m.id)).toEqual([HANAPYON, KUMAGON])
  })

  it('顔ぶれにいない子を渡したら1段目', () => {
    expect(koutaiPickerView(ready(), HANAPYON, ctx)?.stage).toBe('out')
  })

  it('使えない場面では null（出題中・覚えていない・来られる子がいない）', () => {
    expect(koutaiPickerView(choose(ready(), ctx), null, ctx)).toBeNull()
    expect(koutaiPickerView(ready(undefined, 6), null, ctx)).toBeNull()
    expect(koutaiPickerView(ready(PARTY), null, ctx)).toBeNull()
    expect(battleOf(ready()).phase).toBe('selectGenre')
  })
})

describe('1ステージに1回の こうたい の、スキルのボタン', () => {
  it('使った後は「この ステージでは もう 使ったよ」。perStage の印が付く', () => {
    const save = ready()
    const used = act(save, { type: 'castSpell', spell: 'koutai', out: MOKOMOKO, in: HANAPYON }, ctx)
    const button = battleView(used, ctx)?.spells.find((s) => s.spell === 'koutai')
    expect(button?.perStage).toBe(true)
    expect(button?.castable).toBe(false)
    expect(button?.reason).toBe(say(SKILL_BATTLE.reasonUsedThisStage))
    expect(koutaiPickerView(used, null, ctx)).toBeNull()
  })
})
