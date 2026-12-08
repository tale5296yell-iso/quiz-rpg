// step を操作するテスト用の道具（M2 の run.test・simulate.test などで使う）。

import type { BattleState, RunState, SaveV1 } from '../../src/data/saveSchema.ts'
import type { GameContext } from '../../src/game/context.ts'
import { type ActionBody, step } from '../../src/game/run.ts'
import { newSave } from '../../src/game/save.ts'
import type { GenreId } from '../../src/game/types.ts'

/** seq を除いた行動 */
export type Act = ActionBody

/** 新しいプレイヤー（チュートリアル未了、のんびり） */
export function fresh(overrides: Partial<Pick<SaveV1, 'profile'>> = {}): SaveV1 {
  const save = newSave({
    id: 'test',
    now: 0,
    name: 'テスト',
    difficulty: 'relaxed',
    display: 'kanji',
  })
  return { ...save, ...overrides }
}

/** 行動する。無効な行動（save が変わらない）なら例外（テストの書き間違いに気づけるように） */
export function act(save: SaveV1, action: Act, ctx: GameContext): SaveV1 {
  const next = step(save, { ...action, seq: save.eventSeq }, ctx)
  if (next === save) throw new Error(`無効な行動です: ${JSON.stringify(action)}`)
  return next
}

/** 行動する（無効でも例外にしない） */
export function tryAct(save: SaveV1, action: Act, ctx: GameContext): SaveV1 {
  return step(save, { ...action, seq: save.eventSeq }, ctx)
}

export function runOf(save: SaveV1): RunState {
  if (save.run === null) throw new Error('run がありません')
  return save.run
}

export function battleOf(save: SaveV1): BattleState {
  const battle = runOf(save).battle
  if (battle === null) throw new Error('戦闘中ではありません')
  return battle
}

/** ジャンルを選ぶ（指定がなければ候補の先頭） */
export function choose(save: SaveV1, ctx: GameContext, genre?: GenreId): SaveV1 {
  const options = battleOf(save).genreOptions
  const pick = genre ?? options[0]?.genre
  if (pick === undefined) throw new Error('ジャンルの候補がありません')
  return act(save, { type: 'chooseGenre', genre: pick }, ctx)
}

export function answerRight(save: SaveV1, ctx: GameContext): SaveV1 {
  const current = battleOf(save).current
  if (current === null) throw new Error('出題中ではありません')
  return act(save, { type: 'answer', choice: current.question.correct }, ctx)
}

export function answerWrong(save: SaveV1, ctx: GameContext): SaveV1 {
  const current = battleOf(save).current
  if (current === null) throw new Error('出題中ではありません')
  const wrong = current.choiceOrder.find(
    (c) => c !== current.question.correct && !current.removed.includes(c),
  )
  if (wrong === undefined) throw new Error('まちがいの選択肢がありません')
  return act(save, { type: 'answer', choice: wrong }, ctx)
}

/** 1ターン：ジャンルを選び、答えて、次へ */
export function turn(save: SaveV1, ctx: GameContext, correct: boolean, genre?: GenreId): SaveV1 {
  const asked = choose(save, ctx, genre)
  const answered = correct ? answerRight(asked, ctx) : answerWrong(asked, ctx)
  return act(answered, { type: 'next' }, ctx)
}

/** 決着（won か lost）まで、いつも正解（または不正解）で戦う */
export function fightUntilEnd(save: SaveV1, ctx: GameContext, correct: boolean): SaveV1 {
  let current = save
  for (let i = 0; i < 1000; i++) {
    const phase = battleOf(current).phase
    if (phase === 'won' || phase === 'lost') return current
    current = turn(current, ctx, correct)
  }
  throw new Error('決着がつきません')
}

/** チュートリアル戦を終えたプレイヤー（森に入る前の状態。経験値を足せる） */
export function veteran(exp = 0): SaveV1 {
  const save = fresh()
  return {
    ...save,
    progress: { ...save.progress, exp },
    tutorial: { ...save.tutorial, firstBattleDone: true },
  }
}

/** ザコ4体をいつも正解で倒し、ボス戦の直前（戦闘の間）まで進める */
export function toBossGate(save: SaveV1, ctx: GameContext, seed = 1): SaveV1 {
  let current = act(save, { type: 'startArea', areaId: 'forest', seed }, ctx)
  for (;;) {
    current = fightUntilEnd(current, ctx, true)
    current = act(current, { type: 'next' }, ctx)
    const run = runOf(current)
    const area = ctx.index.areaById.get(run.areaId)
    if (area !== undefined && run.defeatedCount >= area.stageCount) return current
    current = act(current, { type: 'advance' }, ctx)
  }
}
