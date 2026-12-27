import { expect, it } from 'vitest'
import {
  act,
  battleOf,
  enter,
  fightUntilEnd,
  runOf,
  toBossGate,
  veteran,
} from '../../../tests/fixtures/play.ts'
import { loadContent } from '../../data/load.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { seedRng } from '../../game/random.ts'
import { spellCooldownOf, spellWaitAfterCast } from '../../game/spells.ts'
import { rollWhistle } from '../../game/whistle.ts'
import { MAP_UPCOMING } from '../../text/screens.ts'
import { battleView, memberChip } from './battleView.ts'
import { clearPages } from './bossClearView.ts'
import { koutaiPickerView } from './koutaiView.ts'
import { mapSpots } from './mapView.ts'
import { outcomeView } from './outcomeView.ts'
import { partyPickView, stageSelectView } from './stageView.ts'
import { statusView } from './statusView.ts'

const game = createGameContext(await loadContent(), BALANCE)

it('闇の森を抜け、地図から魔王の城の全8面を経て、魔王に勝つと呼び笛で仲間にできる', () => {
  const vet = veteran(999999, ['kinokon-forest', 'shizumori-darkforest', 'amatsubasa-skytemple'])
  const ready = {
    ...vet,
    progress: {
      ...vet.progress,
      clearedAreaIds: game.content.areas.filter((a) => a.order < 16).map((a) => a.id),
    },
  }
  expect(MAP_UPCOMING).not.toHaveProperty('castle')
  const castle = (save: Save) =>
    mapSpots(game.content.areas, game.content.art, save, {}).find((s) => s.id === 'castle')
  expect(castle(vet)?.playable).toBe(false)
  expect(castle(ready)?.playable).toBe(true)
  const gate = toBossGate(ready, game, 42, 'castle')
  const boss = act(gate, { type: 'advance' }, game)
  expect(battleOf(boss).isBoss).toBe(true)
  const won = fightUntilEnd(boss, game, true)
  expect(castle(won)?.marks.flag).toBe(true)
  expect(castle(won)?.marks.soon).toBe(false)
  const area = game.index.areaById.get('castle')
  if (!area) throw new Error('castle')
  const readyToCall = {
    ...won,
    progress: {
      ...won.progress,
      whistle: { ...won.progress.whistle, pity: { castle: BALANCE.whistle.pityLimit } },
    },
  }
  expect(rollWhistle(seedRng(1), readyToCall, area, game, false)?.id).toBe('maou-castle')
})

it.each([
  ['skytemple', 'erabiboshi', 6, 5],
  ['ice', 'mitooshi', 5, 4],
  ['darkforest', 'betsunomichi', 6, 5],
] as const)(
  '%s で初めてぬしに勝つと %s の次の発動から待ちが短くなる',
  (id, spell, before, after) => {
    const area = game.index.areaById.get(id)
    const last = area?.stages.at(-1)
    if (!area || !last) throw new Error(id)
    const vet = veteran(5000)
    let save: Save = {
      ...vet,
      progress: {
        ...vet.progress,
        clearedAreaIds: game.content.areas.slice(0, area.order - 1).map((a) => a.id),
        reachedStage: { [id]: area.stages.length - 1 },
      },
    }
    for (const first of [true, false]) {
      const entered = enter(save, game, 1, id, area.stages.length - 1)
      const boss = act(
        { ...entered, run: { ...runOf(entered), defeatedCount: last.zakoCount, battle: null } },
        { type: 'advance' },
        game,
      )
      const wait = first ? before : after
      expect(spellWaitAfterCast(boss, spell, BALANCE)).toBe(wait)
      const won = fightUntilEnd(
        {
          ...boss,
          run: {
            ...runOf(boss),
            spellCooldowns: { [spell]: wait },
            battle: { ...battleOf(boss), genreOptions: [{ genre: 'sansu', stars: 3 }], enemyHp: 1 },
          },
        },
        game,
        true,
      )
      const view = outcomeView(won, game)
      if (!view) throw new Error('クリア画面がありません')
      expect(clearPages(view)).toEqual(first ? ['gains', 'spell'] : ['again'])
      expect(view.spellUpgrade?.spell).toBe(first ? spell : undefined)
      expect(spellCooldownOf(won, spell)).toBe(wait - 1)
      save = act(won, { type: 'next' }, game)
      expect(statusView(save, game).spells.find((s) => s.id === spell)?.cooldown).toBe(after)
    }
  },
)

it('闇隠れ中は残数を表示し、効果が切れてから強い攻撃の予告を戻す', () => {
  const by = 'shizumori-darkforest'
  const start = enter(veteran(5000, [by]), game)
  const battle = { ...battleOf(start), charging: true }
  const view = (left: number) =>
    battleView(
      {
        ...start,
        run: { ...runOf(start), battle: { ...battle, shadowHide: left ? { by, left } : null } },
      },
      game,
    )
  for (const left of [2, 1]) {
    const hidden = view(left)
    expect(hidden?.charging).toBe(false)
    expect(hidden?.battle.charging).toBe(true)
    expect(hidden?.glowSpell).not.toBe('mamorinotate')
    const m = hidden?.members[0]
    if (!m) throw new Error(by)
    expect(memberChip(m, 0, false)).toContain(String(left))
  }
  expect(view(0)?.charging).toBe(true)
})

it('空の神殿では一覧・仲間選び・交代で同じ弱点のジャンルを勧める', () => {
  const area = game.index.areaById.get('skytemple')
  if (!area) throw new Error('空の神殿')
  const standby = 'nikoperi-toyland'
  const vet = veteran(5000, ['kinokon-forest', standby])
  const save = {
    ...vet,
    progress: {
      ...vet.progress,
      party: ['kinokon-forest'],
      clearedAreaIds: game.content.areas.slice(0, 12).map((a) => a.id),
    },
  }
  expect(stageSelectView(save, area, game).theme).toEqual(['geijutsu', 'nazonazo', 'sports'])
  expect(
    partyPickView(save, area, 0, null, game).list.find((m) => m.id === standby)?.recommended,
  ).toBe(true)
  const start = enter(save, game, 1, area.id)
  expect(
    koutaiPickerView(start, 'kinokon-forest', game)?.list.find((m) => m.id === standby)
      ?.recommended,
  ).toBe(true)
})
