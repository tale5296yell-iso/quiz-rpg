// 画面の操作の列で、作成 → チュートリアル → ボスに負けて再挑戦 → クリア まで通す（M3 の C2・C3・C4・C10）。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../../tests/fixtures/content.ts'
import type { SaveV1 } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import type { ActionBody } from '../../game/run.ts'
import { spellsLearnedOnWin } from '../../game/save.ts'
import { DEFAULT_DEVICE } from '../device/deviceSettings.ts'
import { INPUT_GUARD_MS, LONG_INPUT_GUARD_MS } from '../effects/playback.ts'
import { emptyLog } from '../playtest/log.ts'
import { UI_TIP } from '../view/battleView.ts'
import { appReducer, initialState } from './appReducer.ts'
import { type AppAction, type AppState, currentSave, isPlaying, playKey } from './appState.ts'
import { normalizePlayerName } from './playerName.ts'
import { autoAdvanceOf, inputGuardMs, type Screen, screenOf } from './screen.ts'

let clock = 1_000_000

function dispatch(state: AppState, action: AppAction): AppState {
  return appReducer(state, action)
}

function saveOf(state: AppState): SaveV1 {
  const save = currentSave(state)
  if (save === null) throw new Error('プレイヤーがいません')
  return save
}

/** ゲームの行動（画面が見ている eventSeq で）。演出は最後まで再生したことにする */
function game(
  state: AppState,
  bodies: ActionBody[],
  via: 'button' | 'shortcut' | 'menu' = 'button',
): AppState {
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

/** 1ターン（ジャンルを選び、答えて、つぎへ） */
function turn(state: AppState, correct: boolean, genre?: string): AppState {
  const options = battle(state).genreOptions
  const pick = options.find((o) => o.genre === genre) ?? options[0]
  if (pick === undefined) throw new Error('候補がありません')
  const asked = game(state, [{ type: 'chooseGenre', genre: pick.genre }])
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
  const loaded = dispatch(initialState(DEFAULT_DEVICE, emptyLog()), {
    type: 'contentLoaded',
    content: fixtureContent('full'),
    balance: BALANCE,
  })
  return dispatch(loaded, {
    type: 'createPlayer',
    id: 'p1',
    now: clock,
    name: '  はなこ ',
    difficulty: 'relaxed',
    display: 'furigana',
  })
}

function enterForest(state: AppState): AppState {
  return game(state, [{ type: 'startArea', areaId: 'forest', seed: 7 }])
}

describe('appReducer：通しの流れ', () => {
  it('作成 → チュートリアル → ザコ → ボスに負けて再挑戦 → クリア → クリア後', () => {
    let s = ready()
    expect(screen(s)).toBe('map')
    expect(saveOf(s).profile.name).toBe('はなこ')

    s = enterForest(s)
    expect(screen(s)).toBe('battle')
    expect(battle(s).isTutorial).toBe(true)

    // チュートリアル戦：弱点（いきもの）を選んで勝つ
    s = turn(s, true, 'ikimono')
    s = fight(s, true)
    expect(battle(s).phase).toBe('won')
    expect(screen(s)).toBe('victory')
    expect(saveOf(s).tutorial.firstBattleDone).toBe(true)

    // 残りのザコ（つぎへ すすむ = next と advance。D2）
    while (saveOf(s).run?.defeatedCount !== 4) {
      s = game(s, [{ type: 'next' }, { type: 'advance' }])
      expect(screen(s)).toBe('battle')
      s = fight(s, true)
    }
    // ボスへ
    s = game(s, [{ type: 'next' }, { type: 'advance' }])
    expect(battle(s).isBoss).toBe(true)

    // ボスに負ける
    s = fight(s, false)
    expect(screen(s)).toBe('defeat')
    s = game(s, [{ type: 'retryBoss' }])
    expect(battle(s).isBoss).toBe(true)
    expect(battle(s).phase).toBe('selectGenre')

    // 勝ってクリア
    s = fight(s, true)
    expect(screen(s)).toBe('victory')
    s = game(s, [{ type: 'next' }])
    expect(saveOf(s).run).toBeNull()
    expect(screen(s)).toBe('afterClear')
    expect(saveOf(s).progress.clearedAreaIds).toEqual(['forest'])

    // もういちど もりへ
    s = game(s, [{ type: 'startArea', areaId: 'forest', seed: 8 }])
    expect(screen(s)).toBe('battle')
    expect(battle(s).isTutorial).toBe(false)
  })

  it('ザコに勝って［エリアを でる］（next と exit）でマップへ。つづきからはない', () => {
    let s = enterForest(ready())
    s = fight(s, true)
    s = game(s, [{ type: 'next' }, { type: 'exit' }])
    expect(saveOf(s).run).toBeNull()
    expect(screen(s)).toBe('map')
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

  it('いやしを同じ seq で2回押しても、1回しか唱えない', () => {
    let s = enterForest(ready())
    s = game(s, [{ type: 'chooseGenre', genre: battle(s).genreOptions[0]?.genre ?? 'ikimono' }])
    s = game(answer(s, false), [{ type: 'next' }])
    const mpBefore = saveOf(s).run?.mp ?? 0
    const action: AppAction = {
      type: 'game',
      seq: saveOf(s).eventSeq,
      bodies: [{ type: 'castSpell', spell: 'iyashi' }],
      via: 'shortcut',
      now: clock,
    }
    const once = dispatch(s, action)
    const twice = dispatch(once, action)
    expect(twice).toBe(once)
    expect(saveOf(twice).run?.mp).toBe(mpBefore - BALANCE.spells.iyashi.mpCost)
  })
})

describe('appReducer：説明の記録（D24・C10）', () => {
  /** HP を、いやしの説明が出る値まで減らした戦闘（不正解1回でキノコンの攻撃1） */
  function afterWrong(): AppState {
    let s = enterForest(ready())
    s = game(s, [{ type: 'chooseGenre', genre: 'ikimono' }])
    s = answer(s, false)
    return s
  }

  it('いやしの説明は、次のジャンル選択で出て、その画面で操作すると seenTips に記録される', () => {
    let s = afterWrong()
    // HP 10 → 9 では、いやし（回復5）がむだなく効かないので出ない。HP を減らしてから確かめる
    const lowered = dispatch(s, {
      type: 'debug',
      apply: (save) => ({
        ...save,
        run: save.run === null ? null : { ...save.run, hp: 4 },
        tutorial: { ...save.tutorial, seenTips: ['healIntro'] },
      }),
    })
    s = game(lowered, [{ type: 'next' }])
    expect(saveOf(s).tutorial.seenTips).not.toContain(UI_TIP.healIntroShown)
    s = game(s, [{ type: 'chooseGenre', genre: battle(s).genreOptions[0]?.genre ?? 'ikimono' }])
    expect(saveOf(s).tutorial.seenTips).toContain(UI_TIP.healIntroShown)
    const tips = s.playtestLog.players.p1?.entries.filter((e) => e.type === 'tip') ?? []
    expect(tips.map((e) => (e.type === 'tip' ? e.tip : ''))).toContain(UI_TIP.healIntroShown)
  })

  it('説明が出たまま、操作せずにタイトルへ戻ったら記録しない（次にまた出る）', () => {
    const s = dispatch(
      game(
        dispatch(afterWrong(), {
          type: 'debug',
          apply: (save) => ({
            ...save,
            run: save.run === null ? null : { ...save.run, hp: 4 },
            tutorial: { ...save.tutorial, seenTips: ['healIntro'] },
          }),
        }),
        [{ type: 'next' }],
      ),
      { type: 'navigate', route: 'title', now: clock },
    )
    expect(s.players[0]?.tutorial.seenTips).not.toContain(UI_TIP.healIntroShown)
  })
})

describe('appReducer：開発用の操作（D21・C4）', () => {
  it('debug は関数を当て、events を空に、eventSeq を進める', () => {
    const s = enterForest(ready())
    const before = saveOf(s)
    const next = dispatch(s, {
      type: 'debug',
      apply: (save) => ({ ...save, progress: { ...save.progress, exp: save.progress.exp + 10 } }),
    })
    expect(saveOf(next).progress.exp).toBe(before.progress.exp + 10)
    expect(saveOf(next).events).toEqual([])
    expect(saveOf(next).eventSeq).toBe(before.eventSeq + 1)
    expect(isPlaying(next)).toBe(false)
  })

  it('debug の関数が同じ save を返したら、何もしない', () => {
    const s = ready()
    expect(dispatch(s, { type: 'debug', apply: (save) => save })).toBe(s)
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
    let s = enterForest(ready())
    s = dispatch(s, {
      type: 'debug',
      apply: (save) => ({ ...save, progress: { ...save.progress, exp } }),
    })
    while (battle(s).phase !== 'result' || battle(s).enemyHp > 0) {
      s = answer(game(s, [{ type: 'chooseGenre', genre: 'ikimono' }]), true)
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

  it('演出があれば、再生が終わるまで再生中。ザコに勝ったら、再生の後に自動で次の戦闘へ（D31）', () => {
    const won = wonWith(0)
    expect(battle(won).phase).toBe('won')
    expect(spellsLearnedOnWin(saveOf(won))).toEqual([])
    expect(isPlaying(won)).toBe(true)
    expect(screen(won)).toBe('battle')
    const key = playKey(saveOf(won))
    clock += 1000
    const done = dispatch(won, { type: 'playbackDone', key, now: clock })
    // 次の戦闘が始まり、その演出を再生している
    expect(battle(done).phase).toBe('selectGenre')
    expect(saveOf(done).eventSeq).toBe(saveOf(won).eventSeq + 2)
    expect(isPlaying(done)).toBe(true)
    expect(screen(done)).toBe('battle')
    // 同じ playbackDone をもう一度送っても、1回分しか進まない
    expect(dispatch(done, { type: 'playbackDone', key, now: clock })).toBe(done)
  })

  it('ザコの勝利で呪文を覚えたら、戦闘の間で止まり、入力止めが長い（T4）', () => {
    const won = wonWith((BALANCE.expTable[1] ?? 0) - 1)
    expect(spellsLearnedOnWin(saveOf(won))).toEqual(['miyaburu'])
    expect(screen(won)).toBe('battle')
    clock += 1000
    const done = dispatch(won, { type: 'playbackDone', key: playKey(saveOf(won)), now: clock })
    expect(battle(done).phase).toBe('won')
    expect(screen(done)).toBe('victory')
    expect(autoAdvanceOf(done)).toBeNull()
    expect(inputGuardMs(done, 'victory')).toBe(LONG_INPUT_GUARD_MS)
    expect(inputGuardMs(won, 'battle')).toBe(INPUT_GUARD_MS)
  })

  it('設定を開いている間は自動で進まず、閉じたら進む', () => {
    const won = wonWith(0)
    const opened = dispatch(won, { type: 'settings', open: true, now: clock })
    const done = dispatch(opened, { type: 'playbackDone', key: playKey(saveOf(won)), now: clock })
    expect(battle(done).phase).toBe('won')
    const closed = dispatch(done, { type: 'settings', open: false, now: clock })
    expect(battle(closed).phase).toBe('selectGenre')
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
})
