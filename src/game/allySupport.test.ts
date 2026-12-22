import { describe, expect, it } from 'vitest'
import {
  act,
  battleOf,
  choose,
  enter,
  runOf,
  tryAct,
  turn,
  veteran,
} from '../../tests/fixtures/play.ts'
import { loadContent } from '../data/load.ts'
import type { GenreOption, Save } from '../data/saveSchema.ts'
import { at } from './array.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import { skillPreview } from './skills.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const evolved = at(BALANCE.expTable, BALANCE.party.evolveLevel - 1)
const drops = 'kasakurage-cave'
const ear = 'nagamimi-ruins'
const cheer = 'hoshikujaku-observatory'
const steam = 'yuzaru-snow'
const push = 'torokkapi-factory'
const book = 'shokan-library'
const door = 'watapaka-festival'
const guide = 'nejichu-factory'
const tide = 'oodakon-cave'

function setup(ids: string[], cooldowns: number[] = [], hp: number[] = [], exp = 0): Save {
  const base = veteran(exp, ids)
  const save = enter(
    {
      ...base,
      progress: { ...base.progress, clearedAreaIds: ['forest', 'fruit', 'cave', 'ruins'] },
    },
    ctx,
  )
  const run = runOf(save)
  const members = run.members.map((m, i) => ({
    ...m,
    cooldown: cooldowns[i] ?? 0,
    hp: hp[i] ?? m.hp,
  }))
  return { ...save, run: { ...run, members } }
}

function use(save: Save, companionId: string) {
  return act(save, { type: 'useSkill', companionId }, ctx)
}

function blocked(save: Save, companionId: string) {
  expect(skillPreview(save, companionId, ctx)).toBeNull()
  expect(tryAct(save, { type: 'useSkill', companionId }, ctx)).toBe(save)
}

function waits(save: Save) {
  return runOf(save).members.map((m) => m.cooldown)
}

describe('いその技の待ちと回復', () => {
  it('傘のしずくは盾を短縮した時だけ、生きている中でHPの割合が最低の1匹を回復する', () => {
    const full = setup([drops, door, book])
    const max = at(runOf(full).members, 2).hp
    const hurt = setup([drops, door, book], [], [6, 0, 7])
    const run = { ...runOf(hurt), spellCooldowns: { mamorinotate: 2, iyashi: 6 } }
    const healed = runOf(use({ ...hurt, run }, drops))
    expect(healed.members.map((m) => m.hp)).toEqual([6, 0, 7 + Math.ceil(max / 10)])
    expect(healed.spellCooldowns).toEqual({ iyashi: 4 })
    expect(healed.spellCuts).toEqual({ mamorinotate: 2, iyashi: 2 })
    const capped = runOf(use({ ...hurt, run: { ...run, spellCuts: { mamorinotate: 4 } } }, drops))
    expect(capped.members.map((m) => m.hp)).toEqual([6, 0, 7])
    expect(capped.spellCooldowns).toEqual({ mamorinotate: 2, iyashi: 4 })
  })

  it.each([
    [0, 2],
    [evolved, 1],
  ])(
    '聞き耳は経験値%iで別の道を残り%i問にする。二つ消しは同じ問題では再使用できない',
    (exp, left) => {
      const save = choose(setup([ear, drops], [], [], exp), ctx)
      const spell = { type: 'castSpell', spell: 'futatsukeshi' } as const
      const cast = act(save, spell, ctx)
      const run = {
        ...runOf(cast),
        spellCooldowns: { ...runOf(cast).spellCooldowns, betsunomichi: 6, mamorinotate: 6 },
      }
      const used = use({ ...cast, run }, ear)
      expect(runOf(used).spellCooldowns).toEqual({
        futatsukeshi: 1,
        betsunomichi: left,
        mamorinotate: 4,
      })
      blocked(used, drops)
      const ready = { ...used, run: { ...runOf(used), spellCooldowns: {} } }
      expect(tryAct(ready, spell, ctx)).toBe(ready)
    },
  )
})

describe('仲間の技の待ちと回復', () => {
  it('応援は全員の待ちを短縮し、気絶・待ちなし・短縮役だけなら使えない', () => {
    expect(waits(use(setup([cheer, book, tide], [0, 5, 1]), cheer))).toEqual([4, 3, 0])
    blocked(setup([cheer, book, tide], [0, 5, 0], [10, 0, 10]), cheer)
    blocked(setup([cheer, ear, steam], [0, 3, 4]), cheer)
  })
  it('応援後の同じ問題ではもう一押しを使えず、次の問題で使える', () => {
    const used = use(setup([cheer, push, book], [0, 0, 5]), cheer)
    blocked(choose(used, ctx), push)
    expect(waits(use(turn(used, ctx, false), push))).toEqual([4, 4, 0])
  })
  it.each([
    [0, 20],
    [evolved, 30],
  ])(
    '湯けむりは経験値%iで対象のうちHPの割合が最低の1匹を%i％回復し、待ちを2減らす',
    (exp, rate) => {
      const ids = [steam, door, book]
      const max = at(runOf(setup(ids, [], [], exp)).members, 2).hp
      const used = use(setup(ids, [0, 2, 4], [1, 6, 7], exp), steam)
      expect(waits(used)).toEqual([4, 2, 2])
      expect(runOf(used).members.map((m) => m.hp)).toEqual([
        1,
        6,
        7 + Math.ceil((max * rate) / 100),
      ])
    },
  )
  it('もう一押しは待ちが最長の1匹だけを準備済みにし、同じなら編成順', () => {
    const ids = [push, tide, book]
    expect(waits(use(setup(ids, [0, 1, 4]), push))).toEqual([4, 1, 0])
    expect(waits(use(setup(ids, [0, 4, 4]), push))).toEqual([4, 0, 4])
  })
})

function changed(ids: string[], genreOptions: GenreOption[], known = true) {
  const save = setup(ids, [], [], evolved)
  const monsterId = 'kinokon-forest' // 弱点は生き物
  const before: Save = {
    ...save,
    bestiary: known
      ? { [monsterId]: { status: 'weaknessKnown', defeated: 0, favoriteKnown: false } }
      : {},
    run: { ...runOf(save), battle: { ...battleOf(save), monsterId, genreOptions } },
  }
  const id = at(ids, 0)
  const preview = skillPreview(before, id, ctx)
  const after = use(before, id)
  const options = battleOf(after).genreOptions
  expect(options).toEqual(preview?.options)
  expect(runOf(after).rngState).toBe(preview?.rngState)
  for (const option of options) {
    const asked = choose(after, ctx, option.genre)
    expect(battleOf(asked).current?.question).toMatchObject(option)
  }
  return options
}

describe('出題の予告と実際の問題', () => {
  const weak = { genre: 'ikimono', stars: 3 } as const
  const math = { genre: 'sansu', stars: 1 } as const
  const sport = { genre: 'sports', stars: 2 } as const
  it('小さな扉は進化後に既存と新しい得意を合わせて2枠まで★2にする', () => {
    expect(changed([door, book], [weak, { genre: 'chiri', stars: 4 }, math])).toEqual([
      weak,
      { genre: 'chiri', stars: 2 },
      { genre: 'rekishi', stars: 2 },
    ])
  })
  it('道しるべは判明した弱点を優先し、未判明や既にある場合は得意を呼ぶ', () => {
    expect(changed([guide], [math])).toMatchObject([{ genre: 'ikimono' }])
    expect(changed([guide], [math], false)).toMatchObject([{ genre: 'tabemono' }])
    expect(changed([guide], [weak, math])).toMatchObject([weak, { genre: 'tabemono' }])
  })
  it('満ち潮は進化後に新しい得意2枠と既存の得意1枠の★を増やす', () => {
    const options = changed([tide, book, door], [weak, { genre: 'eigo', stars: 2 }, math, sport])
    expect(options).toMatchObject([
      weak,
      { genre: 'eigo', stars: 3 },
      { genre: 'rekishi' },
      { genre: 'chiri' },
    ])
    for (const o of options.slice(2)) expect(o.stars).toBeGreaterThan(1)
  })
  it('開く本は判明した弱点を残し、残りを得意に替えて★を増やす', () => {
    const options = changed([book, tide], [weak, math, sport])
    expect(options[0]).toEqual(weak)
    expect(
      options
        .slice(1)
        .map((o) => o.genre)
        .sort(),
    ).toEqual(['eigo', 'rekishi'])
    for (const o of options.slice(1)) expect(o.stars).toBeGreaterThan(1)
  })
})
