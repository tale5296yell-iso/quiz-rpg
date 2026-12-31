// step を操作するテスト用の道具（M2 の run.test・simulate.test などで使う）。

import type { BattleState, RunState, Save } from '../../src/data/saveSchema.ts'
import type { GameContext } from '../../src/game/context.ts'
import { type ActionBody, step } from '../../src/game/run.ts'
import { newSave } from '../../src/game/save.ts'
import { isStageClearScene, runHasBoss, runZakoDone } from '../../src/game/stages.ts'
import type { GenreId } from '../../src/game/types.ts'

/** seq を除いた行動 */
export type Act = ActionBody

/** 最初の仲間（知恵比べで来る子） */
export const FIRST_COMPANION = 'kinokon-forest'

/** 新しいプレイヤー（チュートリアル未了、仲間なし、のんびり） */
export function fresh(overrides: Partial<Pick<Save, 'profile'>> = {}): Save {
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
export function act(save: Save, action: Act, ctx: GameContext): Save {
  const next = step(save, { ...action, seq: save.eventSeq }, ctx)
  if (next === save) throw new Error(`無効な行動です: ${JSON.stringify(action)}`)
  return next
}

/** ステージに入る行動（顔ぶれは前回のまま。仲間がいなければ空＝知恵比べ） */
export function startAction(
  save: Save,
  seed = 1,
  areaId = 'forest',
  stageIndex = 0,
): Extract<Act, { type: 'startStage' }> {
  return { type: 'startStage', areaId, stageIndex, seed, party: save.progress.party }
}

/**
 * ステージに入り、フィールドから1体目の戦闘まで進める（M7 の D5。ステージに入るとフィールドから始まる）
 */
export function enter(
  save: Save,
  ctx: GameContext,
  seed = 1,
  areaId = 'forest',
  stageIndex = 0,
): Save {
  return act(act(save, startAction(save, seed, areaId, stageIndex), ctx), { type: 'advance' }, ctx)
}

/** 行動する（無効でも例外にしない） */
export function tryAct(save: Save, action: Act, ctx: GameContext): Save {
  return step(save, { ...action, seq: save.eventSeq }, ctx)
}

export function runOf(save: Save): RunState {
  if (save.run === null) throw new Error('run がありません')
  return save.run
}

export function battleOf(save: Save): BattleState {
  const battle = runOf(save).battle
  if (battle === null) throw new Error('戦闘中ではありません')
  return battle
}

/** ジャンルを選ぶ（指定がなければ候補の先頭） */
export function choose(save: Save, ctx: GameContext, genre?: GenreId): Save {
  const options = battleOf(save).genreOptions
  const pick = genre ?? options.find((_, i) => i !== battleOf(save).shuffleIndex)?.genre
  if (pick === undefined) throw new Error('ジャンルの候補がありません')
  return act(save, { type: 'chooseGenre', genre: pick }, ctx)
}

export function answerRight(save: Save, ctx: GameContext): Save {
  const current = battleOf(save).current
  if (current === null) throw new Error('出題中ではありません')
  return act(save, { type: 'answer', choice: current.question.correct }, ctx)
}

export function answerWrong(save: Save, ctx: GameContext): Save {
  const current = battleOf(save).current
  if (current === null) throw new Error('出題中ではありません')
  const wrong = current.choiceOrder.find(
    (c) => c !== current.question.correct && !current.removed.includes(c),
  )
  if (wrong === undefined) throw new Error('まちがいの選択肢がありません')
  return act(save, { type: 'answer', choice: wrong }, ctx)
}

/** 1ターン：ジャンルを選び、答えて、次へ */
export function turn(save: Save, ctx: GameContext, correct: boolean, genre?: GenreId): Save {
  const asked = choose(save, ctx, genre)
  const answered = correct ? answerRight(asked, ctx) : answerWrong(asked, ctx)
  return act(answered, { type: 'next' }, ctx)
}

/** 決着（won か lost）まで、いつも正解（または不正解）で戦う */
export function fightUntilEnd(save: Save, ctx: GameContext, correct: boolean): Save {
  let current = save
  for (let i = 0; i < 1000; i++) {
    const phase = battleOf(current).phase
    if (phase === 'won' || phase === 'lost') return current
    current = turn(current, ctx, correct)
  }
  throw new Error('決着がつきません')
}

/**
 * 知恵比べを終えたプレイヤー（森に入る前の状態）。仲間は キノコン（経験値 exp）だけで、顔ぶれも キノコン。
 * party を渡すと、その子たちを同じ経験値で仲間にして つれていく
 */
export function veteran(exp = 0, party: readonly string[] = [FIRST_COMPANION]): Save {
  const save = fresh()
  return {
    ...save,
    progress: {
      ...save.progress,
      companions: party.map((id) => ({ id, exp, visits: 1 })),
      party: [...party],
    },
    tutorial: { ...save.tutorial, firstBattleDone: true },
  }
}

/**
 * ステージ1からザコをいつも正解で倒して［次の ステージへ］で進み、ボス戦の直前（最後のステージの、
 * ボスの手前のフィールド）まで進める
 */
export function toBossGate(save: Save, ctx: GameContext, seed = 1, areaId = 'forest'): Save {
  let current = enter(save, ctx, seed, areaId)
  for (let i = 0; i < 1000; i++) {
    current = fightUntilEnd(current, ctx, true)
    const run = runOf(current)
    const area = ctx.index.areaById.get(run.areaId)
    if (area === undefined) throw new Error('エリアがありません')
    if (isStageClearScene(current, area)) {
      current = act(act(current, { type: 'nextStage' }, ctx), { type: 'advance' }, ctx)
      continue
    }
    current = act(current, { type: 'next' }, ctx)
    const after = runOf(current)
    if (runHasBoss(area, after) && runZakoDone(after)) {
      return current
    }
    current = act(current, { type: 'advance' }, ctx)
  }
  throw new Error('ボスの手前に着きません')
}

/** 今のステージのザコをいつも正解で倒し、ステージクリアの場面（battle が won）まで進める */
export function toStageClear(save: Save, ctx: GameContext): Save {
  let current = save
  for (let i = 0; i < 100; i++) {
    current = fightUntilEnd(current, ctx, true)
    const run = runOf(current)
    const area = ctx.index.areaById.get(run.areaId)
    if (area === undefined) throw new Error('エリアがありません')
    if (isStageClearScene(current, area)) return current
    current = act(act(current, { type: 'next' }, ctx), { type: 'advance' }, ctx)
  }
  throw new Error('ステージクリアに着きません')
}
