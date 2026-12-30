// 画面の操作の列で、作成 → チュートリアル → ボスに負けて再挑戦 → クリア まで通す（M3 の C2・C3・C4・C10）。

import { describe, expect, it } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import { fixtureContent, fixtureContext } from '../../../tests/fixtures/content.ts'
import { FIRST_COMPANION } from '../../../tests/fixtures/play.ts'
import { shuffleSaves } from '../../../tests/fixtures/shuffleSave.ts'
import { normalizePlayerName } from '../../data/playerName.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import type { ActionBody } from '../../game/run.ts'
import { spellsLearnedOnWin } from '../../game/save.ts'
import { visiblePanels } from '../../game/shufflePanel.ts'
import { DEFAULT_DEVICE } from '../device/deviceSettings.ts'
import { WIN_INPUT_GUARD_MS } from '../effects/playback.ts'
import { UI_TIP } from '../view/battleView.ts'
import { appReducer } from './appReducer.ts'
import { type AppAction, type AppState, currentSave, isPlaying, playKey } from './appState.ts'
import { planWrites } from './persist.ts'
import { inputGuardMs, type Screen, sceneKey, screenOf } from './screen.ts'

let clock = 1_000_000

function dispatch(state: AppState, action: AppAction): AppState {
  return appReducer(state, action)
}

function saveOf(state: AppState): Save {
  const save = currentSave(state)
  if (save === null) throw new Error('プレイヤーがいません')
  return save
}

/** ゲームの行動（画面が見ている eventSeq で）。演出は最後まで再生したことにする */
function game(state: AppState, bodies: ActionBody[], via: 'button' | 'menu' = 'button'): AppState {
  clock += 1000
  const next = dispatch(state, {
    type: 'game',
    seq: saveOf(state).eventSeq,
    bodies,
    via,
    now: clock,
  })
  if (next === state) throw new Error(`無効な操作です: ${JSON.stringify(bodies)}`)
  return finishPlayback(next)
}

/** 演出を最後まで再生したことにする（自動で次の戦闘へ進んだら、その演出も） */
function finishPlayback(state: AppState): AppState {
  let current = state
  for (let i = 0; i < 10; i++) {
    const save = currentSave(current)
    if (save === null || current.playedKey === playKey(save)) return current
    clock += 1000
    current = dispatch(current, { type: 'playbackDone', key: playKey(save), now: clock })
  }
  throw new Error('再生が終わりません')
}

function screen(state: AppState): Screen {
  return screenOf(state, isPlaying(state))
}

function battle(state: AppState) {
  const b = saveOf(state).run?.battle
  if (b === null || b === undefined) throw new Error('戦闘中ではありません')
  return b
}

function answer(state: AppState, correct: boolean): AppState {
  const current = battle(state).current
  if (current === null) throw new Error('出題中ではありません')
  const choice = correct
    ? current.question.correct
    : current.choiceOrder.find(
        (c) => c !== current.question.correct && !current.removed.includes(c),
      )
  if (choice === undefined) throw new Error('選択肢がありません')
  return game(state, [{ type: 'answer', choice }])
}

function chooseVisible(state: AppState, genre?: string) {
  const options = visiblePanels(battle(state))
  const pick = options.find((o) => o.genre === genre) ?? options.find((o) => o.genre !== null)
  if (!pick?.genre) throw new Error('候補がありません')
  return game(state, [{ type: 'chooseGenre', genre: pick.genre }])
}

/** 1ターン（ジャンルを選び、答えて、つぎへ） */
function turn(state: AppState, correct: boolean, genre?: string): AppState {
  const asked = chooseVisible(state, genre)
  return game(answer(asked, correct), [{ type: 'next' }])
}

function fight(state: AppState, correct: boolean): AppState {
  let s = state
  for (let i = 0; i < 200; i += 1) {
    const phase = battle(s).phase
    if (phase === 'won' || phase === 'lost') return s
    s = turn(s, correct)
  }
  throw new Error('決着しません')
}

function ready(): AppState {
  return dispatch(readyState(), {
    type: 'createPlayer',
    id: 'p1',
    now: clock,
    name: '  はなこ ',
    difficulty: 'relaxed',
    display: 'furigana',
  })
}

/** 森のステージ1に入る（顔ぶれは前回のまま。仲間がいなければ知恵比べ） */
function enterForest(state: AppState, seed = 7): AppState {
  const party = saveOf(state).progress.party
  return game(state, [{ type: 'startStage', areaId: 'forest', stageIndex: 0, seed, party }])
}

/** 知恵比べを終えて キノコン（経験値 exp）を つれている、プレイヤーを作った直後の状態 */
function veteranReady(exp = 0): AppState {
  return dispatch(ready(), {
    type: 'debug',
    apply: (save) => ({
      ...save,
      progress: {
        ...save.progress,
        companions: [{ id: FIRST_COMPANION, exp, visits: 1 }],
        party: [FIRST_COMPANION],
      },
      tutorial: { ...save.tutorial, firstBattleDone: true },
    }),
  })
}

/** 仲間の HP をみな hp にする */
function withHp(state: AppState, hp: number, seenTips?: string[]): AppState {
  return dispatch(state, {
    type: 'debug',
    apply: (save) => ({
      ...save,
      run:
        save.run === null
          ? null
          : { ...save.run, members: save.run.members.map((m) => ({ ...m, hp })) },
      tutorial: seenTips === undefined ? save.tutorial : { ...save.tutorial, seenTips },
    }),
  })
}

/** 最後のステージのザコを倒しきったフィールドへ進め、ボスを（HP 1 にして）倒した画面まで */
function winBoss(state: AppState): AppState {
  const area = fixtureContent('full').areas[0]
  const stage = area?.stages.at(-1)
  if (area === undefined || stage === undefined) throw new Error('森がありません')
  const last = area.stages.length - 1
  let s = dispatch(state, {
    type: 'debug',
    apply: (save) =>
      save.run === null
        ? save
        : {
            ...save,
            run: {
              ...save.run,
              stageIndex: last,
              zakoIds: Array.from({ length: stage.zakoCount }, () => stage.monsterIds[0] ?? ''),
              defeatedCount: stage.zakoCount,
              battle: null,
            },
          },
  })
  s = game(s, [{ type: 'advance' }])
  expect(battle(s).isBoss).toBe(true)
  s = dispatch(s, {
    type: 'debug',
    apply: (save) => {
      const run = save.run
      const b = run?.battle
      if (run === null || b === null || b === undefined) return save
      return { ...save, run: { ...run, battle: { ...b, enemyHp: 1 } } }
    },
  })
  s = turn(s, true)
  expect(battle(s).phase).toBe('won')
  return s
}

describe('appReducer：通しの流れ', () => {
  it('作成 → チュートリアル → ザコ → ボスに負けて再挑戦 → クリア → クリア後', () => {
    let s = ready()
    expect(screen(s)).toBe('map')
    expect(saveOf(s).profile.name).toBe('はなこ')

    s = enterForest(s)
    expect(screen(s)).toBe('battle')
    expect(battle(s).isTutorial).toBe(true)

    // 知恵比べ：弱点（いきもの）を選んで勝つ
    s = turn(s, true, 'ikimono')
    s = fight(s, true)
    expect(battle(s).phase).toBe('won')
    // 呪文を覚えていなければ、戦闘画面に結果をまとめて出す（D31・10.10）
    expect(screen(s)).toBe('battle')
    expect(saveOf(s).tutorial.firstBattleDone).toBe(true)
    // 知恵比べに勝つと キノコンが仲間になり、つれていく（M19 の D9）
    expect(saveOf(s).progress.companions.map((c) => c.id)).toEqual([FIRST_COMPANION])
    expect(saveOf(s).progress.party).toEqual([FIRST_COMPANION])
    expect(saveOf(s).run?.members.map((m) => m.id)).toEqual([FIRST_COMPANION])

    // 残りのザコ（つぎへ = next。フィールドでは止まらずに、そのまま次の戦闘。M9 で改めた）。
    // ステージの最後のザコに勝つとステージクリアの画面、［次の ステージへ］（nextStage。M13）。
    // 最後のステージの手前のフィールドでも止まらずに、ボスへ（M9 で改めた）
    let stageClears = 0
    for (let i = 0; i < 20; i += 1) {
      if (screen(s) === 'stageClear') {
        stageClears += 1
        s = game(s, [{ type: 'nextStage' }])
        if (saveOf(s).run?.battle === null) s = game(s, [{ type: 'advance' }])
      } else {
        s = game(s, [{ type: 'next' }])
      }
      if (battle(s).isBoss) break
      expect(screen(s)).toBe('battle')
      s = fight(s, true)
    }
    expect(stageClears).toBe(2)
    expect(battle(s).isBoss).toBe(true)

    // ボスに負ける（仲間が全員 気絶）
    s = fight(s, false)
    expect(screen(s)).toBe('defeat')
    expect(saveOf(s).run?.members.every((m) => m.hp === 0)).toBe(true)
    s = game(s, [{ type: 'retryBoss' }])
    expect(battle(s).isBoss).toBe(true)
    expect(battle(s).phase).toBe('selectGenre')

    // キノコン1匹で挑むため、「いやし」と「2ばい」を使い、ぬしの弱点かつ本人の得意を優先する。
    const retryHp = saveOf(s).run?.members[0]?.hp ?? 0
    for (let i = 0; i < 50 && battle(s).phase === 'selectGenre'; i++) {
      if (
        (saveOf(s).run?.members[0]?.hp ?? 0) < retryHp * 0.6 &&
        !saveOf(s).run?.spellCooldowns.iyashi
      )
        s = game(s, [{ type: 'castSpell', spell: 'iyashi' }])
      if (saveOf(s).run?.members[0]?.cooldown === 0 && !battle(s).prepared)
        s = game(s, [{ type: 'useSkill', companionId: FIRST_COMPANION }])
      s = turn(s, true, 'tabemono')
    }
    expect(screen(s)).toBe('victory')
    s = game(s, [{ type: 'next' }])
    expect(saveOf(s).run).toBeNull()
    expect(screen(s)).toBe('afterClear')
    expect(saveOf(s).progress.clearedAreaIds).toEqual(['forest'])
    // 地図のクリアの窓は、勝ったエリアを指す（clearedAreaIds の最後ではない。M16 の実装レビューの必須）
    expect(s.stageAreaId).toBe('forest')

    // もういちど もりへ
    s = enterForest(s, 8)
    expect(screen(s)).toBe('battle')
    expect(battle(s).isTutorial).toBe(false)
  })

  it('ザコに勝って［エリアを でる］（next と exit）でステージ一覧へ。つづきからはない', () => {
    let s = enterForest(ready())
    s = fight(s, true)
    s = game(s, [{ type: 'next' }, { type: 'exit' }])
    expect(saveOf(s).run).toBeNull()
    expect(screen(s)).toBe('stages')
    expect(s.stageAreaId).toBe('forest')
  })
})

describe('appReducer：ステージの切り替え', () => {
  it('選び直しただけでは続きは消えず、入れない行き先なら撤退もしない', () => {
    const playing = enterForest(veteranReady())
    const selecting = dispatch(playing, {
      type: 'navigate',
      route: 'stages',
      areaId: 'forest',
      now: clock,
    })
    const save = saveOf(playing)
    expect(saveOf(selecting)).toBe(save)
    const rejected = dispatch(selecting, {
      type: 'game',
      seq: save.eventSeq,
      via: 'button',
      now: clock,
      bodies: [
        { type: 'exit' },
        {
          type: 'startStage',
          areaId: 'forest',
          stageIndex: 2,
          seed: 1,
          party: save.progress.party,
        },
      ],
    })
    expect(rejected).toBe(selecting)
  })

  it('確定で進行中の挑戦だけを入れ替え、クリアの記録と仲間は残す', () => {
    const cleared = dispatch(veteranReady(15), {
      type: 'debug',
      apply: (s) => ({ ...s, progress: { ...s.progress, clearedAreaIds: ['forest'] } }),
    })
    const playing = enterForest(cleared)
    const selecting = dispatch(playing, {
      type: 'navigate',
      route: 'stages',
      areaId: 'forest',
      now: clock,
    })
    const save = saveOf(selecting)
    const switched = game(selecting, [
      { type: 'exit' },
      { type: 'startStage', areaId: 'forest', stageIndex: 2, seed: 1, party: save.progress.party },
    ])
    expect(switched.route).toBe('play')
    expect(saveOf(switched).run).toMatchObject({ areaId: 'forest', stageIndex: 2 })
    expect(saveOf(switched).progress.clearedAreaIds).toEqual(['forest'])
    expect(saveOf(switched).progress.companions).toEqual(save.progress.companions)
  })
})

describe('appReducer：つづきから（D20）', () => {
  it('タイトルへ戻ってプレイヤーを選ぶと、run があってもマップ。つづきからで戦闘に戻る', () => {
    let s = enterForest(ready())
    s = dispatch(s, { type: 'navigate', route: 'title', now: clock })
    expect(screen(s)).toBe('title')
    s = dispatch(s, { type: 'selectPlayer', id: 'p1', now: clock })
    expect(screen(s)).toBe('map')
    expect(saveOf(s).run).not.toBeNull()
    s = dispatch(s, { type: 'navigate', route: 'play', now: clock })
    expect(screen(s)).toBe('battle')
    // 直前のイベントを再生し直さない（D23）
    expect(isPlaying(s)).toBe(false)
  })

  it('run がないときは、つづきから（play）にできない', () => {
    const s = ready()
    expect(dispatch(s, { type: 'navigate', route: 'play', now: clock })).toBe(s)
  })
})

describe('appReducer：二重の操作（C3）', () => {
  it('同じ seq の回答を2回送っても、1回しか数えない', () => {
    let s = enterForest(ready())
    s = game(s, [{ type: 'chooseGenre', genre: 'ikimono' }])
    const seq = saveOf(s).eventSeq
    const current = battle(s).current
    if (current === null) throw new Error('出題中ではありません')
    const action: AppAction = {
      type: 'game',
      seq,
      bodies: [{ type: 'answer', choice: current.question.correct }],
      via: 'button',
      now: clock,
    }
    const once = dispatch(s, action)
    const twice = dispatch(once, action)
    expect(twice).toBe(once)
    expect(saveOf(twice).run?.questionsAnswered).toBe(1)
    expect(saveOf(twice).questions.stats[current.question.id]).toEqual({ shown: 1, correct: 1 })
    // 無効な操作は記録にも残らない
    const answers = twice.playtestLog.players.p1?.entries.filter((e) => e.type === 'answer') ?? []
    expect(answers).toHaveLength(1)
  })

  it('シャッフルを連打しても実ジャンルで1問だけ記録する', () => {
    const state = enterForest(veteranReady())
    const index = battle(state).shuffleIndex
    if (index === undefined) throw new Error('シャッフル札がありません')
    const action: AppAction = {
      type: 'game',
      seq: saveOf(state).eventSeq,
      bodies: [{ type: 'chooseShuffle', index }],
      via: 'button',
      now: clock,
    }
    const once = dispatch(state, action)
    expect(dispatch(once, action)).toBe(once)
    const q = battle(once).current?.question
    if (!q) throw new Error('出題されていません')
    expect(saveOf(once).questions.stats[q.id]?.shown).toBe(1)
    const genres = once.playtestLog.players.p1?.entries.filter((e) => e.type === 'genre')
    expect(genres).toMatchObject([{ genre: q.genre, stars: q.stars }])
  })

  it('いやしを同じ seq で2回押しても、1回しか唱えない', () => {
    let s = enterForest(veteranReady())
    s = chooseVisible(s)
    s = withHp(game(answer(s, false), [{ type: 'next' }]), 2)
    const action: AppAction = {
      type: 'game',
      seq: saveOf(s).eventSeq,
      bodies: [{ type: 'castSpell', spell: 'iyashi' }],
      via: 'menu',
      now: clock,
    }
    const once = dispatch(s, action)
    const twice = dispatch(once, action)
    expect(twice).toBe(once)
    expect(saveOf(once).eventSeq).toBe(saveOf(s).eventSeq + 1)
    // 唱えると待ちに入る（M19 の D6）
    expect(saveOf(twice).run?.spellCooldowns.iyashi).toBe(BALANCE.spells.iyashi.cooldown)
  })
})

describe('appReducer：説明の記録（D24・C10）', () => {
  /** 仲間（キノコン）のいる戦闘で、不正解の結果表示まで */
  function afterWrong(): AppState {
    let s = enterForest(veteranReady())
    s = chooseVisible(s)
    return answer(s, false)
  }

  it('いやしの説明は、次のジャンル選択で出て、その画面で操作すると seenTips に記録される', () => {
    let s = afterWrong()
    // 少し減っただけでは、いやしがむだなく効かないので出ない。HP を 10（最大 24、回復 9）に減らしてから確かめる
    const lowered = withHp(s, 10, ['healIntro'])
    s = game(lowered, [{ type: 'next' }])
    expect(saveOf(s).tutorial.seenTips).not.toContain(UI_TIP.healIntroShown)
    s = chooseVisible(s)
    expect(saveOf(s).tutorial.seenTips).toContain(UI_TIP.healIntroShown)
    const tips = s.playtestLog.players.p1?.entries.filter((e) => e.type === 'tip') ?? []
    expect(tips.map((e) => (e.type === 'tip' ? e.tip : ''))).toContain(UI_TIP.healIntroShown)
  })

  it('説明が出たまま、操作せずにタイトルへ戻ったら記録しない（次にまた出る）', () => {
    const s = dispatch(game(withHp(afterWrong(), 10, ['healIntro']), [{ type: 'next' }]), {
      type: 'navigate',
      route: 'title',
      now: clock,
    })
    expect(s.players[0]?.tutorial.seenTips).not.toContain(UI_TIP.healIntroShown)
  })
})

describe('appReducer：開発用の操作（D21・C4）', () => {
  it('debug は関数を当て、events を空に、eventSeq を進める', () => {
    const s = enterForest(ready())
    const before = saveOf(s)
    const next = dispatch(s, {
      type: 'debug',
      apply: (save) => ({ ...save, progress: { ...save.progress, lastAreaId: 'cave' } }),
    })
    expect(saveOf(next).progress.lastAreaId).toBe('cave')
    expect(saveOf(next).events).toEqual([])
    expect(saveOf(next).eventSeq).toBe(before.eventSeq + 1)
    expect(isPlaying(next)).toBe(false)
  })

  it('debug の関数が同じ save を返したら、何もしない', () => {
    const s = ready()
    expect(dispatch(s, { type: 'debug', apply: (save) => save })).toBe(s)
  })
})

describe('設定から名前を変える', () => {
  function edit(state: AppState) {
    const settings = dispatch(state, { type: 'settings', open: true, now: clock })
    return dispatch(settings, { type: 'editName', open: true })
  }

  it('冒険の途中でも選択中の人だけを同じ ID で保存し、重複操作は捨てる', () => {
    const battleState = enterForest(ready())
    const before = saveOf(battleState)
    const other = { ...before, id: 'p2' }
    const editing = edit({ ...battleState, players: [before, other] })
    const change = {
      type: 'renamePlayer',
      playerId: before.id,
      name: '  あいうえおかき🌸 ',
      now: clock + 100,
    } as const
    expect(dispatch(editing, { ...change, playerId: other.id })).toBe(editing)
    const changed = dispatch(editing, change)
    const after = saveOf(changed)
    expect(after).toEqual({
      ...before,
      profile: { ...before.profile, name: 'あいうえおかき🌸' },
      updatedAt: change.now,
    })
    expect(after.run).toBe(before.run)
    expect(changed.players[1]).toBe(other)
    expect(changed.playtestLog.players.p1?.name).toBe(after.profile.name)
    expect(planWrites(editing.players, changed.players, changed.storage, []).writes).toEqual([
      after,
    ])
    expect(changed.settingsOpen).toBe(true)
    expect(changed.renameOpen).toBe(false)
    expect(sceneKey(editing, 'battle', false)).not.toBe(sceneKey(changed, 'battle', false))
    expect(dispatch(changed, change)).toBe(changed)
  })

  it('使えない名前・変更なし・取り消した後の確定は保存しない', () => {
    const editing = edit(ready())
    const change = { type: 'renamePlayer', playerId: 'p1', now: clock, name: 'たろう' } as const
    for (const name of ['  ', ' はなこ ', 'あいうえおかきくけ', '{名|な}', 'a|b']) {
      expect(dispatch(editing, { ...change, name })).toBe(editing)
    }
    const cancelled = dispatch(editing, { type: 'editName', open: false })
    expect(cancelled.players).toBe(editing.players)
    expect(dispatch(cancelled, change)).toBe(cancelled)
    const closed = dispatch(editing, { type: 'settings', open: false, now: clock })
    expect(closed.renameOpen).toBe(false)
    expect(dispatch(closed, change)).toBe(closed)
  })

  it('プレイヤー選択前は前の人の ID が残っていても開かない', () => {
    for (const route of ['title', 'select', 'create'] as const) {
      const state = dispatch(ready(), { type: 'navigate', route, now: clock })
      expect(edit(state).renameOpen).toBe(false)
    }
  })
})

describe('appReducer：その他', () => {
  it('名前は前後の空白を除いて1〜8文字', () => {
    expect(normalizePlayerName('  たろう ')).toBe('たろう')
    expect(normalizePlayerName('   ')).toBeNull()
    expect(normalizePlayerName('あいうえおかきくけ')).toBeNull()
    expect(normalizePlayerName('あいうえおかきく')).toBe('あいうえおかきく')
    // ふりがな記法の記号は、メッセージに差し込むと記法が壊れるので使わせない
    expect(normalizePlayerName('た{ろ|う}')).toBeNull()
  })

  /** 経験値を exp にしてからエリアに入り、とどめの一撃の結果表示まで進める。最後の「次へ」の演出は止めたまま返す */
  function wonWith(exp: number): AppState {
    let s = enterForest(veteranReady(exp))
    while (battle(s).phase !== 'result' || battle(s).enemyHp > 0) {
      s = answer(chooseVisible(s), true)
      if (battle(s).enemyHp > 0) s = game(s, [{ type: 'next' }])
    }
    clock += 1000
    return dispatch(s, {
      type: 'game',
      seq: saveOf(s).eventSeq,
      bodies: [{ type: 'next' }],
      via: 'button',
      now: clock,
    })
  }

  it('ザコに勝ったら演出なしで戦闘画面に結果を出し、［次へ 進む］で次の戦闘へ（D31・10.10）', () => {
    const won = wonWith(0)
    expect(battle(won).phase).toBe('won')
    expect(spellsLearnedOnWin(saveOf(won))).toEqual([])
    expect(screen(won)).toBe('battle')
    expect(inputGuardMs(won, 'battle')).toBe(WIN_INPUT_GUARD_MS)
    // 再生済みになっても、自分では進まない
    clock += 1000
    const done = dispatch(won, { type: 'playbackDone', key: playKey(saveOf(won)), now: clock })
    expect(battle(done).phase).toBe('won')
    expect(screen(done)).toBe('battle')
    const next = game(done, [{ type: 'next' }, { type: 'advance' }])
    expect(battle(next).phase).toBe('selectGenre')
    expect(saveOf(next).eventSeq).toBe(saveOf(won).eventSeq + 2)
  })

  it('ぬしに勝って いその スキルを覚えたら、勝利の画面で止まる（T4・M19 の N7）', () => {
    const won = winBoss(enterForest(veteranReady()))
    expect(spellsLearnedOnWin(saveOf(won))).toEqual(['mamorinotate'])
    expect(battle(won).phase).toBe('won')
    expect(screen(won)).toBe('victory')
    // 入力止めの長さ（LONG_INPUT_GUARD_MS）は確かめない：inputGuardMs はボスの勝ちを先に短い方へ回すので、
    // ぬしの勝ちでしか スキルを覚えなくなった M19 では長い方にならない（本番の課題として報告した）
  })

  it('撤退の確かめは設定を開いているときだけ。撤退するとマップへ', () => {
    const s = enterForest(ready())
    expect(dispatch(s, { type: 'confirmExit', open: true })).toBe(s)
    const opened = dispatch(s, { type: 'settings', open: true, now: clock })
    const confirming = dispatch(opened, { type: 'confirmExit', open: true })
    expect(confirming.confirmExit).toBe(true)
    const exited = dispatch(confirming, {
      type: 'game',
      seq: saveOf(confirming).eventSeq,
      bodies: [{ type: 'exit' }],
      via: 'button',
      now: clock,
    })
    expect(saveOf(exited).run).toBeNull()
    expect(exited.route).toBe('map')
    expect(exited.settingsOpen).toBe(false)
    expect(exited.confirmExit).toBe(false)
  })

  it('★の先出しを切り替えると、ctx の balance に反映される', () => {
    const s = ready()
    const on = dispatch(s, { type: 'setDevice', device: { ...DEFAULT_DEVICE, starPreview: true } })
    expect(on.content.status === 'ready' && on.content.ctx.balance.starPreview).toBe(true)
  })

  it('戦闘中の速さの変更は端末だけに反映し、冒険や出題はそのまま', () => {
    const s = enterForest(veteranReady())
    const fast = dispatch(s, { type: 'setDevice', device: { ...s.device, fastBattle: true } })
    expect(fast.device.fastBattle).toBe(true)
    expect(fast.players).toBe(s.players)
    expect(fast.content).toBe(s.content)
    const asked = chooseVisible(fast)
    const current = battle(asked).current
    if (!current) throw new Error('出題中ではありません')
    const hit = dispatch(asked, {
      type: 'game',
      seq: saveOf(asked).eventSeq,
      bodies: [{ type: 'answer', choice: current.question.correct }],
      via: 'button',
      now: clock,
    })
    expect(hit.transition?.fastBattle).toBe(true)
    // 再生中に設定を戻しても、今の一撃はそのまま最後まで高速。
    const standard = dispatch(hit, { type: 'setDevice', device: s.device })
    expect(standard.device.fastBattle).toBe(false)
    expect(standard.transition).toBe(hit.transition)
    expect(standard.players).toBe(hit.players)
  })

  it('効果音の ON/OFF だけを切り替えても、捨てずに反映する（M9 の D7）', () => {
    const s = ready()
    const off = dispatch(s, { type: 'setDevice', device: { ...s.device, sound: false } })
    expect(off.device.sound).toBe(false)
  })
})

it('★非表示で再開・切り替え時はシャッフルだけを通常枠に戻し、選択済みの印は保つ', () => {
  const { before, after } = shuffleSaves(fixtureContext())
  const off = { ...DEFAULT_DEVICE, starPreview: false }
  const switched = dispatch(readyState([before, after]), { type: 'setDevice', device: off })
  expect(switched.players[0]?.run?.battle?.shuffleIndex).toBeUndefined()
  expect(switched.players[1]).toBe(after)
  const loading = dispatch(
    { ...readyState(), storage: 'loading' },
    { type: 'setDevice', device: off },
  )
  const resumed = dispatch(loading, {
    type: 'savesLoaded',
    players: [before, after],
    storage: 'ready',
    skippedIds: [],
    droppedRunIds: [],
  })
  expect(resumed.players).toEqual(switched.players)
})
