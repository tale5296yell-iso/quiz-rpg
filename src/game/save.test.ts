import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../tests/fixtures/content.ts'
import { enter, fresh, runOf, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { BALANCE as REAL_BALANCE } from './balance.ts'
import {
  bestiarySummary,
  isHpDanger,
  isWeaknessKnown,
  lossAdvice,
  markTipSeen,
  newSave,
  resetTutorial,
  setDifficulty,
  setDisplay,
} from './save.ts'

// 経験値の数を前提にしたテストなので、必要経験値の表を固定する（本番の表は sim で調整する）
const BALANCE = { ...REAL_BALANCE, expTable: [0, 10, 22, 45, 70, 100, 140, 190, 250, 320] }
const ctx = fixtureContext('full', BALANCE)

describe('newSave', () => {
  it('ID と時刻を引数で受け取り、仲間なし・run なし・チュートリアル未了で作る', () => {
    const save = newSave({
      id: 'x',
      now: 123,
      name: 'はなこ',
      difficulty: 'relaxed',
      display: 'furigana',
    })
    expect(save).toMatchObject({
      id: 'x',
      updatedAt: 123,
      profile: { name: 'はなこ', difficulty: 'relaxed', display: 'furigana', createdAt: 123 },
      schemaVersion: 10,
      progress: {
        companions: [],
        party: [],
        clearedAreaIds: [],
        lossStreaks: {},
        shards: 0,
        whistle: { given: false, pity: {} },
      },
      run: null,
      tutorial: { firstBattleDone: false, seenTips: [] },
      eventSeq: 0,
    })
  })
})

describe('戦闘の外の更新', () => {
  it('同じ値なら同じ参照を返す。違えば新しい save', () => {
    const save = fresh()
    expect(setDifficulty(save, 'relaxed')).toBe(save)
    expect(setDifficulty(save, 'normal').profile.difficulty).toBe('normal')
    expect(setDisplay(save, 'kanji')).toBe(save)
    expect(setDisplay(save, 'furigana').profile.display).toBe('furigana')
    const seen = markTipSeen(save, 'healIntro')
    expect(seen.tutorial.seenTips).toEqual(['healIntro'])
    expect(markTipSeen(seen, 'healIntro')).toBe(seen)
  })
})

describe('画面向けの読み出し', () => {
  it('lossAdvice：エリアの連敗でのんびりを提案（のんびりなら出さない）、ボスの連敗で「もういちど」を強調', () => {
    const base = setDifficulty(fresh(), 'normal')
    const withStreak = (area: number, boss: number): Save => ({
      ...base,
      progress: { ...base.progress, lossStreaks: { forest: { area, boss } } },
    })
    expect(lossAdvice(withStreak(1, 1), 'forest', BALANCE)).toEqual({
      suggestRelaxed: false,
      recommendRetry: false,
    })
    expect(lossAdvice(withStreak(2, 1), 'forest', BALANCE)).toEqual({
      suggestRelaxed: true,
      recommendRetry: false,
    })
    expect(lossAdvice(withStreak(2, 2), 'forest', BALANCE)).toEqual({
      suggestRelaxed: true,
      recommendRetry: true,
    })
    expect(
      lossAdvice(setDifficulty(withStreak(3, 0), 'relaxed'), 'forest', BALANCE).suggestRelaxed,
    ).toBe(false)
    expect(lossAdvice(base, 'forest', BALANCE)).toEqual({
      suggestRelaxed: false,
      recommendRetry: false,
    })
  })

  it('bestiarySummary と isWeaknessKnown', () => {
    const save: Save = {
      ...fresh(),
      bestiary: {
        'kinokon-forest': { status: 'weaknessKnown', defeated: 2, favoriteKnown: false },
        'mokomoko-forest': { status: 'met', defeated: 0, favoriteKnown: false },
        'removed-monster': { status: 'met', defeated: 1, favoriteKnown: false },
      },
    }
    expect(bestiarySummary(save, fixtureContent('full'))).toEqual({
      met: 2,
      total: 10,
      weaknessKnown: 1,
      rare: { met: 0, total: 0 },
    })
    expect(isWeaknessKnown(save, 'kinokon-forest')).toBe(true)
    expect(isWeaknessKnown(save, 'mokomoko-forest')).toBe(false)
  })

  it('isHpDanger：気絶していない誰かの HP が敵の攻撃力以下', () => {
    const save = enter(veteran(), ctx, 1)
    const monster = ctx.index.monsterById.get(runOf(save).battle?.monsterId ?? '')
    const attack = monster?.attack ?? 0
    const at = (hp: number) => ({
      ...save,
      run: { ...runOf(save), members: runOf(save).members.map((m) => ({ ...m, hp })) },
    })
    expect(isHpDanger(at(attack), ctx)).toBe(true)
    expect(isHpDanger(at(attack + 1), ctx)).toBe(false)
    expect(isHpDanger(at(0), ctx)).toBe(false)
    expect(isHpDanger(fresh(), ctx)).toBe(false)
  })
})

describe('resetTutorial', () => {
  it('チュートリアルと説明を見た記録を最初に戻す', () => {
    const save: Save = {
      ...fresh(),
      tutorial: { firstBattleDone: true, seenTips: ['healIntro', 'ui:healIntroShown'] },
    }
    expect(resetTutorial(save).tutorial).toEqual({ firstBattleDone: false, seenTips: [] })
  })

  it('物語を見た印は残す（受け取った手紙が消えないように）。残すものだけなら同じ参照（M22 の D9）', () => {
    const tips = ['story:prologue', 'story:forest:boss']
    const save: Save = {
      ...fresh(),
      tutorial: { firstBattleDone: true, seenTips: ['healIntro', ...tips] },
    }
    const reset = resetTutorial(save)
    expect(reset.tutorial).toEqual({ firstBattleDone: false, seenTips: tips })
    expect(resetTutorial(reset)).toBe(reset)
  })

  it('エリアの途中では何もしない（同じ参照を返す）', () => {
    const inRun = enter(
      { ...veteran(), tutorial: { firstBattleDone: true, seenTips: ['healIntro'] } },
      ctx,
      1,
    )
    expect(resetTutorial(inRun)).toBe(inRun)
  })

  it('戻すものがなければ同じ参照を返す', () => {
    const save = fresh()
    expect(resetTutorial(save)).toBe(save)
  })
})
