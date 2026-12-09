// ステージのミッションの判定（M13 の 7.2）。純粋関数。
// テーマは9つ（間違えずに・○問 以内・コンボ・弱点で攻撃・★○以上に正解・ジャンルに正解・いろいろな ジャンル・
// ひっさつ・HP を半分 残す）。ステージごとにコンテンツ（areas.json の missions）で3つを当てはめる。
// 判定はクリアした瞬間の run（このステージで答えた問題の記録 stageAnswers・答えた数・最大コンボ・HP）で行う。

import type { RunState } from '../data/saveSchema.ts'
import type { Mission } from '../data/schema.ts'

/** クリアした run で、ミッションを果たしたか */
export function missionDone(mission: Mission, run: RunState, maxHp: number): boolean {
  const corrects = run.stageAnswers.filter((a) => a.correct)
  switch (mission.kind) {
    case 'noMiss':
      return run.stageAnswers.every((a) => a.correct)
    case 'quick':
      return run.questionsAnswered <= mission.questions
    case 'combo':
      return run.bestComboInRun >= mission.combo
    case 'weakness':
      return corrects.filter((a) => a.weakness).length >= mission.count
    case 'stars':
      return corrects.filter((a) => a.stars >= mission.stars).length >= mission.count
    case 'genre':
      return corrects.filter((a) => a.genre === mission.genre).length >= mission.count
    case 'variety':
      return new Set(corrects.map((a) => a.genre)).size >= mission.count
    case 'special':
      return corrects.filter((a) => a.special).length >= mission.count
    case 'keepHp':
      return run.hp * 2 >= maxHp
  }
}

/**
 * クリアしたときの王冠の更新。previous は保存した王冠（短ければ まだ）。
 * 一度 取った王冠は消えない。newMissions は今回 新しく取った番号
 */
export function updateMissions(
  previous: readonly boolean[],
  missions: readonly Mission[],
  run: RunState,
  maxHp: number,
): { readonly done: boolean[]; readonly newMissions: number[] } {
  const done: boolean[] = []
  const newMissions: number[] = []
  missions.forEach((mission, i) => {
    const before = previous[i] ?? false
    const now = missionDone(mission, run, maxHp)
    if (now && !before) newMissions.push(i)
    done.push(before || now)
  })
  return { done, newMissions }
}
