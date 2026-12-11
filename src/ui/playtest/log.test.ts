// プレイテストの記録と集計（M3 の 2.9・C3・C12）

import { describe, expect, it } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import { fixtureContent } from '../../../tests/fixtures/content.ts'
import { FIRST_COMPANION } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { ActionBody } from '../../game/run.ts'
import type { GenreId, Stars } from '../../game/types.ts'
import { DEFAULT_DEVICE } from '../device/deviceSettings.ts'
import { appReducer } from '../state/appReducer.ts'
import { type AppState, currentSave, playKey, type Via } from '../state/appState.ts'
import { genreStarTable, type LogEntry, type PlayerLog, summarizeLog } from './log.ts'

let clock = 0

function saveOf(state: AppState): Save {
  const save = currentSave(state)
  if (save === null) throw new Error('プレイヤーがいません')
  return save
}

function game(state: AppState, bodies: ActionBody[], via: Via = 'button', seconds = 1): AppState {
  clock += seconds * 1000
  const next = appReducer(state, {
    type: 'game',
    seq: saveOf(state).eventSeq,
    bodies,
    via,
    now: clock,
  })
  return finishPlayback(next)
}

/** 演出を最後まで再生したことにする（自動で次の戦闘へ進んだら、その演出も） */
function finishPlayback(state: AppState): AppState {
  let current = state
  for (let i = 0; i < 10; i++) {
    const save = currentSave(current)
    if (save === null || current.playedKey === playKey(save)) return current
    current = appReducer(current, { type: 'playbackDone', key: playKey(save), now: clock })
  }
  throw new Error('再生が終わりません')
}

/** 森のステージ1に入る（顔ぶれは前回のまま。仲間がいなければ知恵比べ） */
function enterStage(state: AppState, seed: number): AppState {
  const party = saveOf(state).progress.party
  return game(state, [{ type: 'startStage', areaId: 'forest', stageIndex: 0, seed, party }])
}

/** 知恵比べ（最初の戦闘）から始めるプレイヤー */
function start(): AppState {
  clock = 0
  const loaded = readyState()
  const created = appReducer(loaded, {
    type: 'createPlayer',
    id: 'p1',
    now: 0,
    name: 'たろう',
    difficulty: 'relaxed',
    display: 'furigana',
  })
  return enterStage(created, 3)
}

function playerLog(state: AppState): PlayerLog {
  const log = state.playtestLog.players.p1
  if (log === undefined) throw new Error('記録がありません')
  return log
}

function entries<T extends LogEntry['type']>(state: AppState, type: T) {
  return playerLog(state).entries.filter(
    (e): e is Extract<LogEntry, { type: T }> => e.type === type,
  )
}

function battle(state: AppState) {
  const b = saveOf(state).run?.battle
  if (b === null || b === undefined) throw new Error('戦闘中ではありません')
  return b
}

describe('プレイテストの記録', () => {
  it('ジャンル選択・出題・回答（秒数）を記録する', () => {
    let s = start()
    s = game(s, [{ type: 'chooseGenre', genre: 'ikimono' }])
    const current = battle(s).current
    if (current === null) throw new Error('出題中ではありません')
    const wrong = current.choiceOrder.find((c) => c !== current.question.correct) ?? ''
    s = game(s, [{ type: 'answer', choice: wrong }], 'button', 25)
    expect(entries(s, 'genre')[0]).toMatchObject({
      genre: 'ikimono',
      battle: 'tutorial',
      isWeakness: true,
    })
    expect(entries(s, 'answer')[0]).toMatchObject({
      questionId: current.question.id,
      correct: false,
      seconds: 25,
    })
    const summary = summarizeLog(playerLog(s), () => 'T')
    expect(summary).toContain(`不正解だった問題：${current.question.id} ★1 ikimono 25秒`)
    expect(summary).toContain(`20秒以上かかった問題：${current.question.id}`)
    expect(summary).toContain('1問目に弱点を選んだ：はい')
  })

  it('結果表示を見ていた秒数（演出の終わりから次へまで）を、正解・不正解に分けて記録する（D33）', () => {
    let s = start()
    s = game(s, [{ type: 'chooseGenre', genre: 'ikimono' }])
    const current = battle(s).current
    if (current === null) throw new Error('出題中ではありません')
    const wrong = current.choiceOrder.find((c) => c !== current.question.correct) ?? ''
    s = game(s, [{ type: 'answer', choice: wrong }], 'button', 3)
    s = game(s, [{ type: 'next' }], 'button', 4)
    expect(entries(s, 'resultRead')).toEqual([
      expect.objectContaining({ correct: false, seconds: 4 }),
    ])
    expect(summarizeLog(playerLog(s), () => 'T')).toContain(
      '不正解の結果表示を見ていた秒数：中央値 4秒',
    )
  })

  it('結果表示の演出が終わらないまま次へ進んだら、前の問題の結果表示と結び付けない', () => {
    let s = start()
    s = game(s, [{ type: 'chooseGenre', genre: 'ikimono' }])
    s = answerBy(s, true)
    s = game(s, [{ type: 'next' }])
    expect(entries(s, 'resultRead')).toHaveLength(1)
    s = game(s, [{ type: 'chooseGenre', genre: 'ikimono' }])
    // 2問目は演出を終えずに（playbackDone なしで）次へ
    const current = battle(s).current
    if (current === null) throw new Error('出題中ではありません')
    clock += 1000
    s = appReducer(s, {
      type: 'game',
      seq: saveOf(s).eventSeq,
      bodies: [{ type: 'answer', choice: current.question.correct }],
      via: 'button',
      now: clock,
    })
    s = game(s, [{ type: 'next' }], 'button', 30)
    expect(entries(s, 'resultRead')).toHaveLength(1)
  })

  it('戦闘中の撤退を、場面と何体目かとともに記録する（D33）', () => {
    let s = start()
    s = game(s, [{ type: 'chooseGenre', genre: 'ikimono' }])
    s = game(s, [{ type: 'exit' }])
    expect(entries(s, 'retreat')).toEqual([
      expect.objectContaining({ phase: 'question', battle: 'tutorial', defeatedCount: 0 }),
    ])
    expect(summarizeLog(playerLog(s), () => 'T')).toContain(
      'エリアを出た：チュートリアル戦の出題中（0体を倒した後）',
    )
  })

  it('いその スキル：使った場面と、危険時の案内が出ていたか', () => {
    let s = startWith(withCompanion)
    s = game(s, [{ type: 'chooseGenre', genre: battle(s).genreOptions[0]?.genre ?? 'ikimono' }])
    s = debug(s, withHp(1))
    s = game(s, [{ type: 'castSpell', spell: 'iyashi' }], 'menu')
    expect(entries(s, 'spell')[0]).toMatchObject({
      spell: 'iyashi',
      via: 'menu',
      danger: true,
      phase: 'question',
      battle: 'zako',
      hp: 1,
    })
    expect(summarizeLog(playerLog(s), () => 'T')).toContain(
      'いやし：1回（フィールド 0）、危険時に唱えた 1回',
    )
  })

  it('無効な操作は記録しない', () => {
    const s = start()
    const invalid = appReducer(s, {
      type: 'game',
      seq: saveOf(s).eventSeq - 1,
      bodies: [{ type: 'chooseGenre', genre: 'ikimono' }],
      via: 'button',
      now: 99,
    })
    expect(invalid).toBe(s)
  })

  it('じゅもんメニューを開いて、唱えずに閉じた回数', () => {
    let s = start()
    s = appReducer(s, { type: 'spellMenu', open: true, now: 1 })
    s = appReducer(s, { type: 'spellMenu', open: false, now: 2 })
    expect(entries(s, 'spellMenuClosed')).toHaveLength(1)
  })

  it('演出を飛ばした cue を記録する', () => {
    const s = appReducer(start(), { type: 'cueSkipped', cue: 'attack', now: 5 })
    expect(entries(s, 'skip')[0]).toMatchObject({ cue: 'attack' })
  })

  it('記録ごとに★の先出しの状態を持つ', () => {
    const on = appReducer(start(), {
      type: 'setDevice',
      device: { ...DEFAULT_DEVICE, starPreview: true },
    })
    const s = game(on, [
      { type: 'chooseGenre', genre: battle(on).genreOptions[0]?.genre ?? 'ikimono' },
    ])
    expect(entries(s, 'genre')[0]?.starPreview).toBe(true)
  })

  it('記録はプレイヤーの名前・作った時刻とともに持つ', () => {
    const log = playerLog(start())
    expect(log).toMatchObject({ id: 'p1', name: 'たろう', createdAt: 0 })
    expect(log.last?.screen).toBe('selectGenre')
    expect(entries(start(), 'areaStart')).toHaveLength(1)
  })
})

// ── 集計の中心の数字（エンジニアのレビューの推奨3。C10・C12） ──

/** プレイヤーを作り、save を整えてからエリアに入る */
function startWith(apply: (save: Save) => Save): AppState {
  clock = 0
  const loaded = readyState()
  const created = appReducer(loaded, {
    type: 'createPlayer',
    id: 'p1',
    now: 0,
    name: 'たろう',
    difficulty: 'relaxed',
    display: 'furigana',
  })
  const prepared = appReducer(created, { type: 'debug', apply })
  return enterStage(prepared, 3)
}

/** 知恵比べを終えて キノコン（経験値 exp）を つれているプレイヤー */
function withCompanion(save: Save, exp = 0): Save {
  return {
    ...save,
    progress: {
      ...save.progress,
      companions: [{ id: FIRST_COMPANION, exp, visits: 1 }],
      party: [FIRST_COMPANION],
    },
    tutorial: { ...save.tutorial, firstBattleDone: true },
  }
}

/** ぬしを2回 倒した（みやぶる・ふたつけしを覚えている）、仲間のいるプレイヤー */
function twoClears(save: Save): Save {
  const up = withCompanion(save)
  return { ...up, progress: { ...up.progress, clearedAreaIds: ['forest', 'cave'] } }
}

function debug(state: AppState, apply: (save: Save) => Save): AppState {
  return appReducer(state, { type: 'debug', apply })
}

/** つれている仲間の HP をみな hp にする */
function withHp(hp: number) {
  return (save: Save): Save =>
    save.run === null
      ? save
      : { ...save, run: { ...save.run, members: save.run.members.map((m) => ({ ...m, hp })) } }
}

function withEnemyHp(hp: number) {
  return (save: Save): Save => {
    const run = save.run
    const b = run?.battle
    if (run === null || b === null || b === undefined) return save
    return { ...save, run: { ...run, battle: { ...b, enemyHp: hp } } }
  }
}

function answerBy(state: AppState, correct: boolean): AppState {
  const current = battle(state).current
  if (current === null) throw new Error('出題中ではありません')
  const choice = correct
    ? current.question.correct
    : (current.choiceOrder.find((c) => c !== current.question.correct) ?? '')
  return game(state, [{ type: 'answer', choice }])
}

describe('プレイテストの記録：集計の中心の数字', () => {
  it('いその スキルの機会：みやぶるは戦闘の始まり、ふたつけしは出題ごとに数える', () => {
    let s = startWith(twoClears)
    expect(entries(s, 'opportunity').map((e) => e.spell)).toEqual(['miyaburu'])
    s = game(s, [{ type: 'chooseGenre', genre: battle(s).genreOptions[0]?.genre ?? 'ikimono' }])
    expect(entries(s, 'opportunity').map((e) => e.spell)).toEqual(['miyaburu', 'futatsukeshi'])
    expect(summarizeLog(playerLog(s), () => 'T')).toContain('みやぶる：0回 / 機会 1')
  })

  it('危険時の案内：危ない HP でジャンル選択に入ったターンを数える', () => {
    let s = startWith(withCompanion)
    s = game(s, [{ type: 'chooseGenre', genre: battle(s).genreOptions[0]?.genre ?? 'ikimono' }])
    s = answerBy(s, false)
    s = debug(s, withHp(1))
    s = game(s, [{ type: 'next' }])
    expect(entries(s, 'danger')).toEqual([expect.objectContaining({ healReady: true })])
  })

  it('敗北の後の選択と、そのときのおすすめ・のんびりの提案の有無', () => {
    let s = startWith(withCompanion)
    s = game(s, [{ type: 'chooseGenre', genre: battle(s).genreOptions[0]?.genre ?? 'ikimono' }])
    s = debug(s, withHp(1))
    s = answerBy(s, false)
    s = game(s, [{ type: 'next' }])
    expect(battle(s).phase).toBe('lost')
    s = game(s, [{ type: 'restartStage' }])
    expect(entries(s, 'loss')).toEqual([
      expect.objectContaining({
        isBoss: false,
        choice: 'restartArea',
        recommendRetry: false,
        suggestRelaxed: false,
      }),
    ])
  })

  it('エリアのクリアと、クリア後の選択（もういちど）', () => {
    let s = winBoss(startWith(withCompanion))
    expect(entries(s, 'areaClear')).toEqual([expect.objectContaining({ areaId: 'forest' })])
    s = game(s, [{ type: 'next' }])
    expect(s.route).toBe('afterClear')
    s = enterStage(s, 4)
    expect(entries(s, 'afterClear')).toEqual([expect.objectContaining({ choice: 'again' })])
  })
})

/** 最後のステージのザコを全部倒したフィールドへ進め（開発用の skipToBoss と同じ形）、ボスに勝った画面まで */
function winBoss(state: AppState): AppState {
  let s = state
  const area = fixtureContent('full').areas[0]
  if (area === undefined) throw new Error('エリアがありません')
  const last = area.stages.length - 1
  const stage = area.stages[last]
  if (stage === undefined) throw new Error('ステージがありません')
  const zakoIds = Array.from({ length: stage.zakoCount }, () => stage.monsterIds[0] ?? '')
  s = debug(s, (save) =>
    save.run === null
      ? save
      : {
          ...save,
          run: {
            ...save.run,
            stageIndex: last,
            zakoIds,
            defeatedCount: stage.zakoCount,
            battle: null,
          },
        },
  )
  s = game(s, [{ type: 'advance' }])
  expect(battle(s).isBoss).toBe(true)
  s = game(s, [{ type: 'chooseGenre', genre: battle(s).genreOptions[0]?.genre ?? 'ikimono' }])
  s = debug(s, withEnemyHp(1))
  s = answerBy(s, true)
  s = game(s, [{ type: 'next' }])
  expect(battle(s).phase).toBe('won')
  return s
}

describe('説明の記録（D24・D26）', () => {
  it('いその スキルを覚えた勝利の画面（ぬしに勝った）で次の操作をすると、覚えた スキルの説明を見たことにする', () => {
    let s = winBoss(startWith(withCompanion))
    expect(saveOf(s).events.some((e) => e.type === 'spellLearned')).toBe(true)
    s = game(s, [{ type: 'next' }])
    expect(saveOf(s).tutorial.seenTips).toContain('ui:spell:mamorinotate')
  })

  it('新しい呪文の案内（みやぶる・ふたつけし）は1回だけで、出た場面で操作すると記録する', () => {
    // ★の意味（T4。M9 の D9）は先に見たことにする（案内は1度に1つで、T4 が先に出るため）
    let s = startWith((save) => {
      const up = twoClears(save)
      return {
        ...up,
        tutorial: { ...up.tutorial, seenTips: [...up.tutorial.seenTips, 'ui:starMeaning'] },
      }
    })
    s = game(s, [{ type: 'chooseGenre', genre: battle(s).genreOptions[0]?.genre ?? 'ikimono' }])
    expect(saveOf(s).tutorial.seenTips).toContain('ui:spellHint:miyaburu')
    s = answerBy(s, true)
    expect(saveOf(s).tutorial.seenTips).toContain('ui:spellHint:futatsukeshi')
    const hints = entries(s, 'tip').map((e) => e.tip)
    expect(hints).toEqual(
      expect.arrayContaining(['ui:spellHint:miyaburu', 'ui:spellHint:futatsukeshi']),
    )
  })
})

describe('プレイテストの記録：2回目のプレイテストのための集計（M6 の D11）', () => {
  function answer(
    genre: GenreId,
    stars: Stars,
    correct: boolean,
  ): Extract<LogEntry, { type: 'answer' }> {
    return {
      at: 0,
      starPreview: false,
      type: 'answer',
      questionId: `${genre}-x`,
      genre,
      stars,
      correct,
      seconds: 3,
      battle: 'zako',
    }
  }

  it('ジャンル×★の正解数/出題数を、出題の多い順の表にする（出題のない★は —）', () => {
    const table = genreStarTable([
      answer('nazonazo', 3, true),
      answer('nazonazo', 3, false),
      answer('nazonazo', 1, true),
      answer('ikimono', 2, true),
    ])
    expect(table).toContain('| ジャンル | ★1 | ★2 | ★3 | ★4 | ★5 |')
    expect(table).toContain('| nazonazo | 1/1 | — | 1/2 | — | — |')
    expect(table).toContain('| ikimono | — | 1/1 | — | — | — |')
    expect(table.indexOf('| nazonazo | 1/1 | — | 1/2 | — | — |')).toBeLessThan(
      table.indexOf('| ikimono | — | 1/1 | — | — | — |'),
    )
    expect(table[0]).toContain('ふたつけしを使った 0問')
    expect(genreStarTable([])).toEqual(['- ジャンル×★の正解数/出題数：回答なし'])
  })

  it('ふたつけしを使った問題は表に入れず、数だけを添える（その問題の出題中に使ったものだけ）', () => {
    const question = (genre: GenreId, stars: Stars): LogEntry => ({
      at: 0,
      starPreview: false,
      type: 'question',
      questionId: `${genre}-x`,
      genre,
      stars,
    })
    const futatsukeshi = (phase: 'selectGenre' | 'question'): LogEntry => ({
      at: 0,
      starPreview: false,
      type: 'spell',
      spell: 'futatsukeshi',
      via: 'menu',
      battle: 'zako',
      phase,
      hp: 10,
      maxHp: 10,
      danger: false,
    })
    const table = genreStarTable([
      question('nazonazo', 3),
      futatsukeshi('question'),
      answer('nazonazo', 3, true),
      // 次の問題には持ち越さない
      question('nazonazo', 3),
      answer('nazonazo', 3, false),
    ])
    expect(table[0]).toContain('ふたつけしを使った 1問')
    expect(table).toContain('| nazonazo | — | — | 0/1 | — | — |')
  })

  it('記録を始めたときの難易度・表示モードと、最後の戦闘の後の Lv を出す', () => {
    let s = start()
    expect(playerLog(s).start).toEqual({ difficulty: 'relaxed', display: 'furigana' })
    expect(summarizeLog(playerLog(s), () => 'T')).toContain(
      '記録を始めたとき：のんびり・ふりがな、最後の戦闘の後の Lv：—',
    )
    s = game(s, [{ type: 'chooseGenre', genre: 'ikimono' }])
    s = debug(s, withEnemyHp(1))
    s = answerBy(s, true)
    s = game(s, [{ type: 'next' }])
    expect(battle(s).phase).toBe('won')
    const summary = summarizeLog(playerLog(s), () => 'T')
    expect(summary).toMatch(/最後の戦闘の後の Lv：\d+/)
    expect(summary).toContain('| ikimono |')
  })
})
