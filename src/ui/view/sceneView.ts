// 戦闘の舞台と演出の判断（M9 の D5・D6）。純粋関数。
// 敵の構え（登場・被弾・攻撃・倒れる）とボスのやられた顔、正解の結果表示を自動で進めるか（?autonext の試し）。

import type { Cue } from '../effects/timeline.ts'
import type { MonsterPose } from './artView.ts'
import type { BattleView } from './battleView.ts'

export type EnemyLook = {
  readonly pose: MonsterPose
  readonly face: 'normal' | 'defeated'
  /** 待機の動きを止める */
  readonly still: boolean
  /** 構えを動き直させる key（cue ごとに変わる動きだけ cue の番号を含める） */
  readonly key: string
  /**
   * 知恵比べで仲間に なる動き（M19 の D9）。joining：跳ねてから、下の なかまの帯へ小さくなって入る。
   * gone：もう帯に入った（舞台に出さない）。それ以外は null
   */
  readonly join: 'joining' | 'gone' | null
}

/**
 * 敵の見た目。cue の再生中は cue で決め、再生していなければ HP で決める。
 * ザコはとどめの結果表示で倒れて消える。ボスはとどめの結果表示でやられた顔になり（腕・まばたきを止める）、
 * 「倒した」の cue で倒れて消える（M9 の D5）。知恵比べの敵は倒れない：「まいった！」でひるみ、
 * 「なかまに なった！」で下の なかまの帯へ入る（M19 の D9）
 */
export function enemyLook(
  cue: Cue | null,
  cueIndex: number,
  enemyHp: number,
  isBoss: boolean,
  tutorial = false,
  /** 知恵比べに勝ちが決まった（仲間に なった後。舞台に出さない） */
  joined = false,
): EnemyLook {
  const beaten = enemyHp === 0
  const face = isBoss && beaten ? 'defeated' : 'normal'
  if (tutorial) {
    if (cue?.kind === 'tutorialGiveUp')
      return { pose: 'hit', face: 'normal', still: true, key: `giveup-${cueIndex}`, join: null }
    if (cue?.kind === 'joined')
      return {
        pose: 'idle',
        face: 'normal',
        still: false,
        key: `join-${cueIndex}`,
        join: 'joining',
      }
    // 「まいった！」の後、［次へ］で仲間に なるまでは舞台に残る
    if (beaten && joined && cue === null)
      return { pose: 'idle', face: 'normal', still: true, key: 'gone', join: 'gone' }
    if (beaten) return { pose: 'idle', face: 'normal', still: false, key: 'stay', join: null }
  }
  const look = baseLook(cue, cueIndex, beaten, face, isBoss)
  return { ...look, join: null }
}

function baseLook(
  cue: Cue | null,
  cueIndex: number,
  beaten: boolean,
  face: 'normal' | 'defeated',
  isBoss: boolean,
): Omit<EnemyLook, 'join'> {
  if (cue !== null) {
    if (cue.kind === 'appear' || cue.kind === 'bossAppear') {
      return { pose: 'appear', face: 'normal', still: false, key: `appear-${cueIndex}` }
    }
    if (cue.effect === 'enemyHit') {
      return { pose: 'hit', face: 'normal', still: true, key: `hit-${cueIndex}` }
    }
    if (cue.kind === 'enemyAttack' || cue.kind === 'enemyStrong' || cue.kind === 'shieldBlock') {
      return { pose: 'lunge', face: 'normal', still: false, key: `lunge-${cueIndex}` }
    }
    if (cue.kind === 'defeated') return { pose: 'down', face, still: true, key: 'down' }
  }
  if (beaten) {
    return isBoss
      ? { pose: 'idle', face, still: true, key: 'beaten' }
      : { pose: 'down', face, still: true, key: 'down' }
  }
  return { pose: 'idle', face: 'normal', still: false, key: 'idle' }
}

/**
 * 正解の結果表示を自動で［次へ］にしてよいか（M9 の D6。開発用の ?autonext の試し）。
 * 不正解・とどめ・吹き出しが出ているとき・再生中は進めない
 */
export function canAutoNext(view: BattleView, playing: boolean): boolean {
  if (playing) return false
  const result = view.result
  if (view.battle.phase !== 'result' || result === null) return false
  if (!result.correct || result.defeated) return false
  return view.bubble === null
}
