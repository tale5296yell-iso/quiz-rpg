import { expect, it } from 'vitest'
import { readyState } from '../../tests/fixtures/appState.ts'
import {
  act,
  choose,
  enter,
  fightUntilEnd,
  toBossGate,
  veteran,
} from '../../tests/fixtures/play.ts'
import { parseFurigana, toPlainText } from '../data/furigana.ts'
import { loadContent } from '../data/load.ts'
import type { Save } from '../data/saveSchema.ts'
import { decodeSave } from '../db/decode.ts'
import { BALANCE } from '../game/balance.ts'
import { createGameContext } from '../game/context.ts'
import { markTipSeen } from '../game/save.ts'
import data from '../text/castleStory.ts'
import { appReducer } from '../ui/state/appReducer.ts'
import { currentSave } from '../ui/state/appState.ts'
import { mapSpots } from '../ui/view/mapView.ts'
import {
  battleScene,
  endingScene,
  entryScene,
  receivedLetters,
  roadAfter,
} from '../ui/view/storyView.ts'
import { images, sounds } from './castleImages.ts'
import {
  castleActor,
  castleGuardMs,
  castleLetter,
  castlePages,
  castleTalker,
  departureMs,
  finaleMusic,
  gardenBirds,
  HAND_FADE_MS,
  interludeMs,
  questions,
} from './castleScript.ts'
import { victoryStage } from './castleVictory.ts'
import { canSkip, sceneBgm, sceneSteps } from './sceneSteps.ts'

const areaId = 'castle'
const finale = castlePages({ kind: 'won', areaId })
it('城の道中は城の曲、初対面は対面の曲、再戦は戦闘画面の曲、結末では背後の画面の曲を止める', () => {
  expect(sceneBgm({ kind: 'road', areaId, stageIndex: 1 }, undefined)).toBe('castle')
  expect(sceneBgm({ kind: 'boss', areaId, first: true }, undefined)).toBe('meet')
  for (const cleared of [false, true]) {
    expect(sceneBgm({ kind: 'boss', areaId, first: false, cleared }, undefined)).toBeUndefined()
  }
  expect(sceneBgm({ kind: 'won', areaId }, undefined)).toBeNull()
  expect(sceneBgm({ kind: 'ending', areaId }, undefined)).toBeNull()
})

it('城の入口から星空までの全348行を順に一度ずつ読み、手紙と三問を挟む', () => {
  const pages = [
    ...castlePages({ kind: 'entry', areaId }),
    ...Array.from({ length: 8 }, (_, stageIndex) =>
      castlePages({ kind: 'road', areaId, stageIndex }),
    ).flat(),
    ...castlePages({ kind: 'boss', areaId, first: true }),
    ...finale,
  ]
  const spoken = pages.filter((p) => p.kind === 'line')
  expect([...new Set(spoken.map((p) => p.id))]).toEqual(
    // 既存の再開位置と効果音の番号を保ち、削った行だけ欠番にする。
    Array.from({ length: 372 }, (_, i) => i + 1).filter(
      (id) =>
        ![2, 4, 5, 7, 287].includes(id) && !(id >= 264 && id <= 277) && !(id >= 290 && id <= 294),
    ),
  )
  for (const l of data.lines) {
    expect(
      spoken
        .filter((p) => p.id === l.id)
        .map((p) => p.text)
        .join(''),
    ).toBe((l.intro ?? '') + l.text + (l.outro ?? ''))
    if (l.outro) expect(parseFurigana(l.outro).ok).toBe(true)
    if (l.intro) expect(parseFurigana(l.intro).ok).toBe(true)
    expect(parseFurigana(l.text).ok).toBe(true)
  }
  for (const page of pages) {
    if (!['letter', 'black'].includes(page.art)) expect(images[page.art], page.art).toBeTruthy()
    if (page.sound) expect(sounds[page.sound]).toBeTruthy()
  }
  for (const reduced of [false, true]) {
    for (const page of pages) {
      const ms = interludeMs(page, reduced)
      if (
        page.text ||
        page.question !== undefined ||
        page.kind === 'address' ||
        page.kind === 'letter' ||
        page.kind === 'end'
      )
        expect(ms, String(page.id)).toBeNull()
      else expect(ms, String(page.id)).toBeGreaterThan(0)
    }
  }
  expect(pages.filter((p) => p.kind === 'letter')).toHaveLength(1)
  expect(castleLetter.stage).toBe('strong')
  expect(pages.flatMap((p) => (p.question === undefined ? [] : [p.question]))).toEqual([0, 1, 2])
  expect(questions.map((q) => q.art[q.answer])).toEqual(['kumagon', 'mother', 'star'])
  for (const text of [...questions.map((q) => q.hint), ...castleLetter.lines]) {
    expect(parseFurigana(text).ok, text).toBe(true)
  }
  expect(finale.at(-1)?.kind).toBe('end')
  expect(finale.at(-3)?.who).toBe('-')
  expect(toPlainText(finale.at(-3)?.text ?? '')).toBe(
    '夜空に、星がふたつ。\n寄り添うように、\nやさしくまたたいていた。',
  )
  expect(toPlainText(finale.at(-2)?.text ?? '')).toBe('おやすみ、お父さん。')
})
it('森の出口から城の灯りを見る場面は、同じ景色のまま父に返事をする', () => {
  const opening = castlePages({ kind: 'entry', areaId }).filter((p) => p.kind === 'line')
  expect(opening.map((p) => p.art)).toEqual(['b1', 'b1', 'b1', 'b1'])
  expect(opening.map((p) => toPlainText(p.text))).toEqual([
    '闇の森を抜けると、東の空が、細く桃色に染まっていた。',
    '雲の向こうに、お城の灯りが見えた。',
    '……見えるよ、お父さん。ここから、ちゃんと見えるよ。',
    '……よし。行こう。',
  ])
})
it('番人や白い竜は、出会いの地の文の間に姿を見せ、次の窓で話し始める', () => {
  for (const [stage, id] of [
    [3, 21],
    [5, 42],
    [6, 48],
    [7, 63],
    [8, 70],
    [0, 295],
  ] as const) {
    const pages = stage ? castlePages({ kind: 'road', areaId, stageIndex: stage - 1 }) : finale
    const start = pages.findIndex((p) => p.id === id)
    const intro = pages[start]
    const speech = pages[start + 1]
    expect(intro?.who).toBe('-')
    expect(intro?.text).toBeTruthy()
    expect(castleActor(id)).toBeTruthy()
    expect(speech?.id).toBe(id)
    expect(speech?.who).not.toBe('-')
    expect(speech?.art).toBe(intro?.art)
    if (id === 63) {
      expect(toPlainText(pages[start - 1]?.text ?? '')).toContain('うちだ！')
      expect(toPlainText(intro?.text ?? '')).toContain('足音')
      expect(speech?.who).toBe('シロゾウ')
    }
  }
  expect(finale.find((p) => p.id === 285)?.art).toBe('b2')
})
it('墓の前と帰宅は無言の間を置き、小箱は最後の板をはめてから光る', () => {
  for (const id of [155, 168, 247, 340, 372]) expect(finale.find((p) => p.id === id)?.text).toBe('')
  expect(finale.find((p) => p.id === 158)?.art).toBe('garden')
  expect(finale.find((p) => p.id === 159)?.art).toBe('k8')
  expect(finale.filter((p) => p.id === 338).map((p) => toPlainText(p.text))).toEqual([
    '……話してあげられなくて、\nごめんね、いそ。',
  ])
  expect(finale.filter((p) => p.id >= 328 && p.id <= 343).every((p) => p.art === 'homeHug')).toBe(
    true,
  )
  expect(finale.find((p) => p.kind === 'light')?.id).toBe(247)
})
it('初勝利でも途中再開でも棒に触れたところから始め、ひねる瞬間にこまを見せる', () => {
  for (const pages of [finale, castlePages({ kind: 'ending', areaId })]) {
    const start = pages.findIndex((p) => p.scene === 'top')
    expect(pages[start]?.id).toBe(202)
    expect(pages.slice(start, start + 3).map((p) => p.art)).toEqual(['pouch', 'pouch', 'top'])
    expect(toPlainText(pages[start + 2]?.text ?? '')).toContain('ひねった')
  }
})
it('星の話を聞いた魔王が片膝をつくときは、鎧の音を鳴らさない', () => {
  const knee = finale.find((page) => page.id === 139)
  expect(knee?.art).toBe('k6')
  expect(knee?.sound).toBeUndefined()
  expect(finaleMusic(139)).toBe(finaleMusic(138))
})
it('庭で小鳥の声をつなぎ、葉ずれや隣に座る音は入れない', () => {
  const birds = finale.filter(gardenBirds)
  expect(birds[0]?.art).toBe('garden')
  expect(birds.at(-1)?.id).toBe(220)
  expect(birds.some((p) => p.art === 'black')).toBe(false)
  expect(birds.some((p) => p.id === 178)).toBe(true)
  const garden = finale.filter((p) => p.id >= 146 && p.id <= 204 && p.art !== 'black' && p.sound)
  expect(garden).toHaveLength(0)
  expect(birds.find((p) => p.id === 174)).toMatchObject({ art: 'garden', delay: 780 })
  const hat = finale.filter((p) => p.art === 'k12')
  expect(hat.every((p) => !gardenBirds(p) && !p.sound && finaleMusic(p.id) === 'garden')).toBe(true)
})

it('こまは回転音を入れずに庭の曲を続ける', () => {
  const top = finale.filter((p) => p.id >= 205 && p.id <= 219)
  expect(top.every((p) => !p.sound && finaleMusic(p.id) === 'garden')).toBe(true)
})
it('帽子をしまった直後は夕暮れの握手。森ではモリホウと再会し、鳴き交わさず次の土地へ進む', () => {
  const farewell = finale.filter((p) => p.id >= 263 && p.id < 279)
  expect(farewell.map((p) => p.id)).toEqual([263, 263, 278])
  expect(farewell.at(-1)).toMatchObject({ art: 'reply', who: '-', delay: 940 })
  const forest = finale.filter((p) => p.id >= 286 && p.id < 295)
  expect(forest.map((p) => toPlainText(p.text))).toEqual([
    '闇の森に着くと、モリホウが大樹の扉の前で待っていた。',
    'おかえり、いそ。',
    'ただいま、モリホウさん。',
  ])
  expect([...farewell, ...forest].every((p) => !p.sound)).toBe(true)
  expect(forest.every((p) => castleActor(p.id) === 'shizumori')).toBe(true)
})
it('帰り道では景色を送ってから次の土地を見せる。台詞や同じ絵では止めない', () => {
  const stops = finale.filter((to, i) => departureMs(finale[i - 1], to, false))
  expect(stops.map((p) => p.id)).toEqual([279, 285, 286, 295, 303, 311, 313, 319])
  expect(stops.every((p) => (p.delay ?? 0) >= 600)).toBe(true)
  expect(finale.every((to, i) => !departureMs(finale[i - 1], to, true))).toBe(true)
})
const game = createGameContext(await loadContent(), BALANCE)
it('城と帰り道で話す10体は台詞の名前と立ち絵が一致する', () => {
  const speakers = new Set<string>()
  for (const { id, who } of data.lines) {
    const name = toPlainText(who)
    if (['-', 'いそ', 'お母さん', '魔王', 'いそと魔王'].includes(name)) continue
    const actor = game.content.monsters.find((m) => m.baseId === castleActor(id))
    expect(actor?.name, String(id)).toBe(name)
    speakers.add(name)
  }
  expect(speakers.size).toBe(10)
})
it('返事や見送りで姿を残し、風景や親子の絵を見せる間は立ち絵を外す', () => {
  expect(castleActor(19)).toBe(castleTalker(1))
  for (const id of [279, 284]) expect(castleActor(id)).toBe(castleTalker(7))
  for (const id of [8, 32, 33, 40, 41, 46, 47, 58, 62, 69, 79, 278, 285, 303, 311, 312, 319]) {
    expect(castleActor(id), String(id)).toBeNull()
  }
  expect(finale.find((p) => p.id === 312)?.art).toBe('drawing')
  expect(finale.find((p) => p.id === 313)?.art).toBe('island')
})
function firstVictory() {
  const vet = veteran(999999, ['kinokon-forest', 'shizumori-darkforest', 'amatsubasa-skytemple'])
  const ready = {
    ...vet,
    progress: { ...vet.progress, clearedAreaIds: game.content.areas.slice(0, 15).map((a) => a.id) },
  }
  const gate = toBossGate(ready, game, 42, areaId)
  return fightUntilEnd(act(gate, { type: 'advance' }, game), game, true)
}
function stateFor(save: Save, route: 'play' | 'map') {
  return {
    ...readyState([save]),
    content: { status: 'ready' as const, ctx: game, content: game.content, baseBalance: BALANCE },
    currentId: save.id,
    route,
  }
}
it('魔王初勝利を中断しても三問に戻れ、帰宅は一度だけ。手紙・仲間・クリアを残して森の地図へ', () => {
  const won = markTipSeen(firstVictory(), 'story:castle:boss')
  expect(battleScene(won, '1', null, () => true)?.kind).toBe('won')
  expect(endingScene(won, () => true)).toEqual({ kind: 'ending', areaId })
  const state = stateFor(won, 'play')
  const result = appReducer(state, { type: 'castleHome', now: 100 })
  const home = currentSave(result)
  if (!home) throw Error('帰宅後の記録がありません')
  expect(result.route).toBe('map')
  expect(home.run).toBeNull()
  expect(home.progress.companions).toEqual(won.progress.companions)
  expect(home.tutorial.seenTips).toContain('story:castle:letter')
  expect(endingScene(home, () => true)).toBeNull()
  expect(
    mapSpots(game.content.areas, game.content.art, home, {}).find((s) => s.marks.here)?.id,
  ).toBe('forest')
  expect(appReducer(result, { type: 'castleHome', now: 101 })).toBe(result)
})

it('物語を読み込めず魔王に勝ったら、復旧後に初戦の会話印なしで結末を一度だけ出す', () => {
  const cleared = act(firstVictory(), { type: 'next' }, game)
  expect(endingScene(cleared, () => false)).toBeNull()
  const loaded = decodeSave(cleared, game)
  if (!loaded.ok) throw Error(loaded.reason)
  const save = loaded.save
  expect(save.tutorial.seenTips).not.toContain('story:castle:boss')
  expect(endingScene(save, () => true)).toEqual({ kind: 'ending', areaId })
  const letters = (s: Save) => receivedLetters(s, game, (id) => id === areaId)
  expect(letters(save)).toEqual([])
  const home = currentSave(appReducer(stateFor(save, 'map'), { type: 'castleHome', now: 100 }))
  if (!home) throw Error('帰宅後の記録がありません')
  expect(endingScene(home, () => true)).toBeNull()
  expect(letters(home)).toEqual([{ areaId, unread: false }])
  expect(home.records).toEqual(save.records)
  expect(home.progress.shards).toBe(save.progress.shards)
})

it('結末の復旧時に別の面の解答を中断していても、読了してそのまま再開できる', () => {
  const cleared = act(markTipSeen(firstVictory(), 'story:castle:boss'), { type: 'next' }, game)
  const paused = choose(enter(cleared, game, 27, 'ice'), game)
  const loaded = decodeSave(paused, game)
  if (!loaded.ok) throw Error(loaded.reason)
  expect(endingScene(loaded.save, () => true)).toEqual({ kind: 'ending', areaId })
  const result = appReducer(stateFor(loaded.save, 'map'), { type: 'castleHome', now: 100 })
  const home = currentSave(result)
  if (!home) throw Error('帰宅後の記録がありません')
  expect(endingScene(home, () => true)).toBeNull()
  expect(home.progress).toEqual(paused.progress)
  expect(home.events).toEqual(paused.events)
  expect(home.run).toEqual(paused.run)
  const resumed = appReducer(result, { type: 'navigate', route: 'play', now: 101 })
  expect(resumed.route).toBe('play')
  expect(currentSave(resumed)?.run?.battle?.phase).toBe('question')
})
it('いそは魔王だと確かめ、うなずきを待ってから父のことを尋ねる', () => {
  const greeting = castlePages({ kind: 'boss', areaId, first: true }).filter(
    (p) => p.id >= 81 && p.id <= 83,
  )
  expect(greeting.map((p) => p.who)).toEqual(['いそ', '-', 'いそ', 'いそ'])
  expect(toPlainText(greeting[0]?.text ?? '')).toBe('はい。魔王さん……ですか。')
  expect(greeting[1]?.delay).toBeGreaterThanOrEqual(800)
  expect(greeting[1]?.text).toContain('うなずく')
  expect(toPlainText(greeting[2]?.text ?? '')).toBe('……あの、お父さんは？')
})
it('魔王の視線、いそのつぶやき、手のひらの順で見せ、再戦や三問の操作は待たせない', () => {
  const duel = castlePages({ kind: 'boss', areaId, first: true })
  const first = duel.filter((p) => p.id === 79)
  expect(first.map((p) => p.art)).toEqual(['b9', 'k0'])
  expect(first[1]?.delay).toBeGreaterThan(1700)
  const reach = duel.filter((p) => p.id >= 86 && p.id <= 88)
  expect(toPlainText(reach[0]?.text ?? '')).toBe('待っていた……')
  expect(reach[1]?.delay).toBeGreaterThan(1000)
  expect(reach.map((p) => [p.art, toPlainText(p.who)])).toEqual([
    ['k0', 'いそ'],
    ['k0', '-'],
    ['k1', '-'],
    ['k1', '魔王'],
  ])
  expect(reach[2]?.delay).toBeGreaterThan(1000)
  expect(reach.filter((p) => p.id === 88).map((p) => p.sound)).toEqual([undefined, undefined])
  // 仲間を見渡して手を握る間は、鎧の音を鳴らさない。
  const fist = duel.filter((p) => p.id === 103)
  expect(fist.map((p) => [p.art, p.delay, p.sound])).toEqual([['k2', 1050, undefined]])
  const retry = { kind: 'boss', areaId, first: false } as const
  expect(castlePages(retry)).toEqual([])
  expect(sceneSteps(retry)).toHaveLength(2)
  expect(finale.filter((p) => p.question !== undefined).every((p) => !p.delay)).toBe(true)
})
it('旅の仲間の一枚絵は開戦前の一度だけ。階段での再会は文章で見せる', () => {
  const duel = castlePages({ kind: 'boss', areaId, first: true })
  expect([...duel, ...finale].filter((p) => p.art === 'companions').map((p) => p.id)).toEqual([
    99, 100, 101, 101, 102,
  ])
  expect(finale.filter((p) => p.id === 263).map((p) => p.art)).toEqual(['black', 'black'])
})
it('父への報告、帽子と白紙を見つける順、見送りの握手を再開後にも残す', () => {
  const lines = finale.filter((p) => p.kind === 'line')
  expect(lines.filter((p) => p.id === 219).map((p) => p.who)).toEqual(['いそ', '-', '-'])
  expect(lines.find((p) => p.art === 'k12')?.id).toBe(221)
  expect(lines.filter((p) => p.id === 226).map((p) => [p.art, p.sound])).toEqual([
    ['k12', undefined],
    ['map', undefined],
  ])
  expect(lines.find((p) => p.art === 'blank')?.id).toBe(257)
  expect(toPlainText(lines.filter((p) => p.id === 278).at(-1)?.text ?? '')).toContain('握り返して')
})

it('庭と手紙の間を守り、家の曲はおやすみからスタッフロール後の「おしまい」まで続ける', () => {
  for (const kind of ['won', 'ending'] as const) {
    const pages = castlePages({ kind, areaId })
    expect(
      pages
        .filter((p, i) => i === 0 || finaleMusic(p.id) !== finaleMusic(pages[i - 1]?.id ?? 0))
        .map((p) => [p.id, finaleMusic(p.id)]),
    ).toEqual([
      [106, null],
      [109, 'bond'],
      [146, null],
      [184, 'garden'],
      [245, null],
      [257, 'starlight'],
      [278, 'journey'],
      [307, null],
      [311, 'garden'],
      [325, null],
      [342, 'home'],
    ])
    expect(pages.filter((p) => p.id >= 217 && p.id <= 220).every((p) => p.art === 'k11')).toBe(true)
    expect(pages.at(-1)).toMatchObject({ kind: 'end', id: 372, art: 'stars' })
    expect(pages.filter((p) => p.id === 372).map((p) => p.art)).toEqual([
      'stars',
      'stars',
      'stars',
      'stars',
    ])
    expect(pages.filter((p) => p.id === 263).map((p) => p.who)).toEqual(['-', '-'])
    expect(pages.find((p) => p.id === 263)?.delay).toBeGreaterThan(1000)
  }
})

it('開戦の一コマは帯を読む時間を残し、再戦では短く、動きを減らすときは静止して見せる', async () => {
  const { duelTiming } = await import('./CastleChallenge.tsx')
  const full = duelTiming(true, false)
  const short = duelTiming(false, false)
  const reduced = duelTiming(true, true)
  expect(full.cue).toBeGreaterThan(1000)
  expect(short.duration).toBeLessThan(full.duration)
  expect(reduced.cue).toBe(0)
  for (const { duration, cue } of [full, short, reduced])
    expect(duration - cue).toBeGreaterThanOrEqual(1800)
})

it('魔王初勝利は「見事だ」まで戦闘画面を残し、手を見つめる地の文で絵に移る', () => {
  const [pause, line, hand, next] = finale
  if (!pause || !line || !hand || !next) throw new Error('決着の場面がない')
  expect(pause).toMatchObject({ id: 106, kind: 'pause', art: 'b9', text: '' })
  expect(line).toMatchObject({ id: 106, kind: 'line', art: pause.art })
  expect(toPlainText(line.text)).toBe('……見事だ。')
  expect(hand).toMatchObject({ id: 107, kind: 'line', art: 'k4' })
  expect(toPlainText(hand.text)).toMatch(/^魔王は自分の手を見つめた。/)
  expect(victoryStage(pause, true, null)).toBe('battle')
  expect(victoryStage(line, true, null)).toBe('battle')
  expect(victoryStage(hand, true, null)).toBe('waiting')
  expect(victoryStage(hand, true, true)).toBe('hand')
  expect(victoryStage(next, true, true)).toBeUndefined()
  expect(castleGuardMs(hand, false, true)).toBe(HAND_FADE_MS)
  expect(castleGuardMs(hand, true, true)).toBeLessThan(HAND_FADE_MS)
  for (const reduced of [true, false]) {
    expect(interludeMs(pause, reduced)).toBeGreaterThan(0)
    expect(interludeMs(line, reduced)).toBeNull()
    expect(interludeMs(hand, reduced)).toBeNull()
    expect(castleGuardMs(line, reduced, false)).toBeGreaterThan(600)
  }
})

it('一覧や途中再開でも魔王を出し、実戦で手元の絵が届かないときは次の絵まで戦闘画面を保つ', () => {
  const replay = castlePages({ kind: 'ending', areaId })
  expect(replay.slice(0, 3).map((p) => [p.art, castleActor(p.id)])).toEqual([
    ['b9', 'maou'],
    ['b9', 'maou'],
    ['k4', null],
  ])
  for (const page of replay.slice(0, 3)) expect(victoryStage(page, false, null)).toBeUndefined()
  for (const page of finale.filter((p) => p.art === 'k4')) {
    expect(victoryStage(page, true, false)).toBe('battle')
  }
  expect(
    victoryStage(
      finale.find((p) => p.id === 111),
      true,
      false,
    ),
  ).toBeUndefined()
})

it('小箱は最後の一枚をはめてから光る。ふたが開く間は自動で待ち、宛名と手紙は自分で送る', () => {
  const cuts = finale.filter((p) => p.id >= 245 && p.id <= 252)
  const openingSounds = finale.filter((p) => p.id >= 245 && p.id <= 258 && p.sound)
  expect(openingSounds.map((p) => [p.id, p.sound])).toEqual([
    [247, 'click'],
    [248, 'click'],
  ])
  expect(cuts.map((p) => [p.id, p.kind, p.art])).toEqual([
    [245, 'line', 'map'],
    [246, 'line', 'map'],
    [247, 'light', 'box'],
    [247, 'line', 'box'],
    [248, 'line', 'box'],
    [249, 'pause', 'seal'],
    [249, 'line', 'seal'],
    [250, 'line', 'seal'],
    [251, 'address', 'seal'],
    [251, 'line', 'seal'],
    [252, 'letter', 'letter'],
    [252, 'line', 'seal'],
  ])
  for (const p of cuts) {
    if (p.kind === 'pause' || p.kind === 'light') {
      expect(interludeMs(p, false)).toBeGreaterThan(2500)
      expect(interludeMs(p, true)).toBeGreaterThan(0)
    } else {
      expect(interludeMs(p, false)).toBeNull()
      expect(interludeMs(p, true)).toBeNull()
    }
  }
})

it('秋の父が待ち望むのは十三歳の誕生日で、到着を待つのは出発後の願い', () => {
  const autumn = finale
    .filter((p) => p.id === 172)
    .map((p) => toPlainText(p.text))
    .join('')
  expect(autumn.replaceAll(' ', '')).toContain('いそが十三になるのが、待ち遠しい')
  const letter = castleLetter.lines.map(toPlainText).join('')
  expect(letter).toMatch(
    /三つ目のカップ.*半年ほど前の秋.*あの山を登れない.*歩けるうちに.*十三になって、うちを出たら、.*いそは、まだかな/,
  )
})

it('小箱の手紙は、父が一緒に歩きたかった気持ちと、手紙に託した約束を残す', () => {
  const letter = castleLetter.lines.map(toPlainText).join('')
  expect(letter).toMatch(/一枚ずつ預けてくるよ。.*おまえの隣を歩いて.*おれの息子だ/)
  expect(letter).toMatch(/十六枚の地図をぜんぶはめると開く小箱.*うちの地図.*二人で、はめたい/)
  expect(letter).toMatch(
    /もしものこと.*そっと隠す.*おれの代わりに、この手紙が、ずっとここで待ってたんだよ。/,
  )
})

it('父が最初にかける言葉は前後に二行ずつ間を空け、結びの二行と分ける', () => {
  const lines = castleLetter.lines.map(toPlainText)
  const i = lines.indexOf('よく来たな、いそ。')
  expect(lines[i - 3]).toContain('最初になんて声をかけようかって。')
  expect(lines.slice(i - 2, i + 3)).toEqual(['', '', 'よく来たな、いそ。', '', ''])
  expect(lines[i + 3]).toBe('おれの地図は、ここまでだ。')
})

it('手紙の結びといその朗読は同じ二行で、白紙の意味は問いかけのままにする', () => {
  const last = castleLetter.lines.filter(Boolean).slice(-3, -1).map(toPlainText)
  expect(last).toEqual(['おれの地図は、ここまでだ。', 'ここからは、お前の地図を描くんだ。'])
  expect(
    finale.filter((p) => p.id === 255 || p.id === 256).map((p) => toPlainText(p.text)),
  ).toEqual(last.map((text) => `「${text}」`))
  expect(toPlainText(finale.find((p) => p.id === 258)?.text ?? '')).toBe(
    '……ここに、僕の地図を描くのかな。',
  )
})

it('父の願いを魔王が伝え、黙って見送る約束と迷いは帰宅後に母が明かす', () => {
  const line = (id: number) => {
    const row = data.lines.find((l) => l.id === id)
    return toPlainText((row?.intro ?? '') + (row?.text ?? '')).replace(/\s/g, '')
  }
  expect(line(197)).toContain('会わせたいやつら')
  expect(line(199)).toContain('帰ったら聞いてみるといい')
  expect(finale.filter((p) => p.id < 334).some((p) => line(p.id).includes('黙っていてくれ'))).toBe(
    false,
  )
  expect(line(329)).toContain('僕、てっぺんまで行けたよ。ちゃんと、自分の足で。')
  expect(
    finale
      .filter((p) => p.id === 330)
      .slice(0, 3)
      .map((p) => toPlainText(p.text).replace(/\s/g, '')),
  ).toEqual([
    '……うん。よく歩いたね、いそ。',
    'てっぺんには、お父さんの……お墓があったよ。',
    '……お母さん。お父さんのお墓に、うちの木の実があったよ。',
  ])
  expect(line(331)).toMatch(/亡くなったこと。……ええ。$/)
  expect(line(331)).toContain('僕が旅に出た朝も、もう知ってたんだね。お父さんが亡くなったこと。')
  expect(line(334)).toContain(
    'もし、おれが死んでも、いそが十三歳になって旅に出るまでは、黙っていてくれ',
  )
  expect(line(335)).toContain('旅に出るのをやめるかもしれない')
  expect(line(336)).toMatch(/てっぺんまで.*広い世界.*靴ひも.*言いかけた/)
  expect(line(337)).toContain('知らないで、ずっと待ってたよ')
  expect(
    finale.filter((p) => p.id === 343).map((p) => [toPlainText(p.who), toPlainText(p.text)]),
  ).toEqual([
    ['-', 'お母さんは、いそをもう一度、\nぎゅっと抱きしめた。'],
    ['お母さん', '……うん。\n会えたんだね、いそ。'],
  ])
})

it('おやすみのあとと手紙の宛名は待ち、母の出題と結果の間だけに間を置く', () => {
  const timing = (id: number) =>
    finale.filter((p) => p.id === id).map((p) => [p.kind, interludeMs(p, false)])
  expect(timing(358)).toEqual([
    ['line', null],
    ['pause', 1450],
    ['line', null],
  ])
  expect(timing(359)).toEqual([['line', null]])
  expect(timing(372)).toEqual([
    ['pause', 1920],
    ['line', null],
    ['line', null],
    ['end', null],
  ])
  expect(timing(251)).toEqual([
    ['address', null],
    ['line', null],
  ])
})

it('帰宅後は魔王から再戦を申し込む。再勝利でも三問・手紙・エピローグは繰り返さない', () => {
  const home = currentSave(
    appReducer(stateFor(firstVictory(), 'play'), { type: 'castleHome', now: 100 }),
  )
  if (!home) throw Error('帰宅できません')
  const has = () => true
  const old = { ...home, records: {} }
  expect(entryScene(old, areaId, has)).toBeNull()
  expect(
    roadAfter(
      old,
      [{ type: 'startStage', areaId, stageIndex: 7, seed: 1, party: old.progress.party }],
      game,
      has,
      (_, index) => castleTalker(index),
    ),
  ).toBeNull()
  const start = act(toBossGate(home, game, 42, areaId), { type: 'advance' }, game)
  const scene = battleScene(start, 'again', null, has)
  if (scene?.kind !== 'boss' || !scene.cleared || scene.first)
    throw Error('魔王との再戦になっていません')
  expect(battleScene(start, 'again', 'again', has)).toBeNull()
  expect(scene.clears).toBe(1)
  const script = (clears: number) => {
    const replay = { ...scene, clears }
    expect(castlePages(replay)).toEqual([])
    expect(canSkip(replay)).toBe(true)
    return sceneSteps(replay)
      .map((p) => {
        if (p.kind !== 'talk') throw Error('再戦は会話のみ')
        expect(p.art).toBeNull()
        expect(p.noFace).toBe(true)
        expect(parseFurigana(p.line.text).ok).toBe(true)
        expect(['maou', 'iso']).toContain(p.line.who)
        return toPlainText(p.line.text)
      })
      .join('')
  }
  const rounds = [1, 2, 3].map(script)
  expect(new Set(rounds).size).toBe(3)
  expect(rounds[0]).toContain('もう一回！')
  expect(rounds.join('')).not.toMatch(/お母さん|お父さん|お墓/)
  expect(script(4)).toEqual(rounds[0])
  expect(script(0)).toEqual(rounds[0])
  const won = fightUntilEnd(start, game, true)
  expect(won.events).toContainEqual(
    expect.objectContaining({ type: 'areaCleared', firstClear: false }),
  )
  expect(battleScene(won, 'won', null, has)).toBeNull()
  const loaded = decodeSave(act(won, { type: 'next' }, game), game)
  if (!loaded.ok) throw Error(loaded.reason)
  expect(endingScene(loaded.save, has)).toBeNull()
  expect(loaded.save.tutorial.seenTips).toContain('story:castle:letter')
  const third = act(toBossGate(loaded.save, game, 47, areaId), { type: 'advance' }, game)
  expect(battleScene(third, 'third', null, has)).toMatchObject({
    kind: 'boss',
    first: false,
    cleared: true,
    clears: 2,
  })
})
