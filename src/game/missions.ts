// ステージのミッションの判定（M13 の 7.2）。純粋関数。
// テーマは9つ（間違えずに・○問 以内・コンボ・弱点で攻撃・★○以上に正解・ジャンルに正解・いろいろな ジャンル・
// 仲間の スキル・HP を半分 残す）。ステージごとにコンテンツ（areas.json の missions）で3つを当てはめる。
// 判定はクリアした瞬間の run（このステージで答えた問題の記録 stageAnswers・答えた数・最大コンボ・スキルを使った回数）と、
// 顔ぶれの HP の合計で行う（M19 の D14）。

import type { RunState } from '../data/saveSchema.ts'
import type { Mission } from '../data/schema.ts'

/** 顔ぶれの HP の合計と、最大HP の合計（keepHp の判定） */
export type PartyHp = { readonly hp: number; readonly maxHp: number }

/** クリアした run で、ミッションを果たしたか */
export function missionDone(mission: Mission, run: RunState, party: PartyHp): boolean {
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
    case 'skill':
      return run.skillUses >= mission.count
    case 'keepHp':
      return party.hp * 2 >= party.maxHp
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
  party: PartyHp,
): { readonly done: boolean[]; readonly newMissions: number[] } {
  const done: boolean[] = []
  const newMissions: number[] = []
  missions.forEach((mission, i) => {
    const before = previous[i] ?? false
    const now = missionDone(mission, run, party)
    if (now && !before) newMissions.push(i)
    done.push(before || now)
  })
  return { done, newMissions }
}

/**
 * ステージの途中の進み具合（道中のミッションの札。M13 の 7.2）。王冠はクリアしたときに確定する。
 * - count：回数を数えるもの（いま now、要る need）
 * - left：「○問 以内」の残り（0 以下は、もう取れない）
 * - noMiss：まだ間違えていないか
 * - hp：顔ぶれの HP の合計が 半分 以上か（いやし で戻せる）
 */
export type MissionProgress =
  | { readonly kind: 'count'; readonly now: number; readonly need: number }
  | { readonly kind: 'left'; readonly left: number }
  | { readonly kind: 'noMiss'; readonly ok: boolean }
  | { readonly kind: 'hp'; readonly ok: boolean }

export function missionProgress(mission: Mission, run: RunState, party: PartyHp): MissionProgress {
  const corrects = run.stageAnswers.filter((a) => a.correct)
  const count = (now: number, need: number): MissionProgress => ({ kind: 'count', now, need })
  switch (mission.kind) {
    case 'noMiss':
      return { kind: 'noMiss', ok: run.stageAnswers.every((a) => a.correct) }
    case 'quick':
      return { kind: 'left', left: mission.questions - run.questionsAnswered }
    case 'combo':
      return count(run.bestComboInRun, mission.combo)
    case 'weakness':
      return count(corrects.filter((a) => a.weakness).length, mission.count)
    case 'stars':
      return count(corrects.filter((a) => a.stars >= mission.stars).length, mission.count)
    case 'genre':
      return count(corrects.filter((a) => a.genre === mission.genre).length, mission.count)
    case 'variety':
      return count(new Set(corrects.map((a) => a.genre)).size, mission.count)
    case 'skill':
      return count(run.skillUses, mission.count)
    case 'keepHp':
      return { kind: 'hp', ok: party.hp * 2 >= party.maxHp }
  }
}

/** 回数を数えるミッションを、このステージで もう満たした（「ミッション たっせい！」の知らせに使う） */
export function countMet(progress: MissionProgress): boolean {
  return progress.kind === 'count' && progress.now >= progress.need
}
