// 効果音（M9 の D7。V8：Web Audio で合成し、ファイルを使わない）。純粋。
// 音のレシピ（音を重ねる：波形・周波数の始まりと終わり・始まる時刻・長さ・音量）と、
// cue と行動の結果から、何を鳴らすかを決める。数値は画面の定数で、ゲームのバランスではないので BALANCE に入れない。

import type { Save } from '../../data/saveSchema.ts'
import type { Cue } from '../effects/timeline.ts'

export type SfxId =
  | 'select'
  | 'correct'
  | 'wrong'
  | 'attack'
  | 'power'
  | 'weakness'
  | 'spell'
  | 'hit'
  | 'levelUp'
  | 'victory'
  | 'bossVictory'
  | 'defeat'
  | 'boss'
  | 'encounter'
  | 'rare'
  | 'whistle'
  | 'whistleJoin'

export type Wave = 'sine' | 'square' | 'triangle' | 'sawtooth' | 'noise'

export type Tone = {
  readonly wave: Wave
  /** 周波数（Hz。noise では使わない） */
  readonly from: number
  /** 終わりの周波数（なければ from のまま） */
  readonly to?: number
  /** 始まる時刻（秒） */
  readonly at: number
  /** 長さ（秒） */
  readonly dur: number
  /** 音量（0〜1。全体の音量 SFX_VOLUME をさらにかける） */
  readonly gain: number
}

/** 全体の音量（家族の居間で鳴っても大きすぎないように控えめ。ユーザーが聞いて決める。M9 の 7.2 J3） */
export const SFX_VOLUME = 0.3

const note = (wave: Wave, from: number, at: number, dur: number, gain: number, to?: number) =>
  to === undefined ? { wave, from, at, dur, gain } : { wave, from, to, at, dur, gain }

export const SFX: Readonly<Record<SfxId, readonly Tone[]>> = {
  // 決定：短い高い音
  select: [note('square', 880, 0, 0.05, 0.18), note('square', 1320, 0.04, 0.05, 0.14)],
  // 正解：上がる音
  correct: [
    note('triangle', 660, 0, 0.09, 0.5),
    note('triangle', 880, 0.08, 0.09, 0.5),
    note('triangle', 1320, 0.16, 0.2, 0.5),
  ],
  // 不正解：下がる2音
  wrong: [note('square', 330, 0, 0.13, 0.2), note('square', 247, 0.12, 0.24, 0.2)],
  // 攻撃：シュッ（ノイズ）と低い音
  attack: [note('noise', 0, 0, 0.12, 0.45), note('triangle', 240, 0.04, 0.12, 0.5, 110)],
  // スキル・ため の攻撃・仲間に なった：ためて上がる音 → 強い斬撃
  power: [
    note('sawtooth', 220, 0, 0.3, 0.18, 880),
    note('noise', 0, 0.28, 0.18, 0.6),
    note('square', 110, 0.28, 0.2, 0.25, 55),
  ],
  // こうかばつぐん：金属の高い音
  weakness: [
    note('square', 1568, 0, 0.06, 0.16),
    note('square', 2093, 0.05, 0.22, 0.16),
    note('triangle', 3136, 0.05, 0.3, 0.2),
  ],
  // 呪文：きらめく上昇音
  spell: [note('sine', 880, 0, 0.26, 0.4, 1760), note('sine', 1320, 0.08, 0.26, 0.3, 2640)],
  // 被弾：低い「ドン」
  hit: [note('sine', 160, 0, 0.22, 0.9, 55), note('noise', 0, 0, 0.08, 0.35)],
  // レベルアップ：短いファンファーレ
  levelUp: [
    note('triangle', 523, 0, 0.1, 0.45),
    note('triangle', 659, 0.1, 0.1, 0.45),
    note('triangle', 784, 0.2, 0.1, 0.45),
    note('triangle', 1047, 0.3, 0.35, 0.5),
  ],
  // ザコの勝利：短い
  victory: [
    note('square', 784, 0, 0.09, 0.16),
    note('square', 784, 0.11, 0.09, 0.16),
    note('square', 1047, 0.22, 0.32, 0.18),
  ],
  // ボスの勝利（クリア）：長め
  bossVictory: [
    note('square', 523, 0, 0.13, 0.16),
    note('square', 659, 0.15, 0.13, 0.16),
    note('square', 784, 0.3, 0.13, 0.16),
    note('square', 1047, 0.45, 0.6, 0.18),
    note('triangle', 784, 0.45, 0.6, 0.3),
    note('triangle', 523, 0.45, 0.6, 0.3),
  ],
  // 敗北：下がる3音
  defeat: [
    note('triangle', 440, 0, 0.25, 0.5),
    note('triangle', 370, 0.25, 0.25, 0.5),
    note('triangle', 294, 0.5, 0.55, 0.5),
  ],
  // 出会い（「！」。M10 の D2）：短く2回、上がる
  encounter: [note('square', 784, 0, 0.07, 0.14), note('square', 1175, 0.09, 0.16, 0.16)],
  // レアモンスターの登場（M16 の D3）：明るく きらきら上がる4音
  rare: [
    note('triangle', 1047, 0, 0.08, 0.4),
    note('triangle', 1319, 0.07, 0.08, 0.4),
    note('triangle', 1568, 0.14, 0.08, 0.4),
    note('triangle', 2093, 0.21, 0.3, 0.35),
    note('sine', 3136, 0.25, 0.25, 0.12),
  ],
  // 呼び笛（M20 の D9）：ピロロ…と上がって震える笛の音
  whistle: [
    note('sine', 1568, 0, 0.18, 0.35, 1760),
    note('sine', 1760, 0.16, 0.14, 0.35, 1568),
    note('sine', 1568, 0.28, 0.14, 0.35, 1760),
    note('sine', 1760, 0.4, 0.45, 0.4, 2093),
    note('triangle', 784, 0, 0.85, 0.12),
  ],
  // 笛で仲間が来た（M20 の D9）：明るい和音のファンファーレ
  whistleJoin: [
    note('triangle', 784, 0, 0.12, 0.4),
    note('triangle', 988, 0.1, 0.12, 0.4),
    note('triangle', 1175, 0.2, 0.12, 0.4),
    note('triangle', 1568, 0.3, 0.45, 0.45),
    note('sine', 2349, 0.34, 0.4, 0.12),
  ],
  // ボスの登場：低いうなり
  boss: [
    note('sawtooth', 110, 0, 0.7, 0.16, 98),
    note('sawtooth', 116, 0, 0.7, 0.12, 104),
    note('square', 220, 0.1, 0.08, 0.12),
    note('square', 220, 0.4, 0.08, 0.12),
  ],
}

export type SfxPlay = { readonly id: SfxId; readonly delayMs: number }

/** 相手の攻撃の音を、敵が前に出るまで遅らせる（演出の 0.25 秒の間。M9 の D6） */
export const ENEMY_ATTACK_SFX_DELAY_MS = 250
/** レベルアップの音を、勝利の音の後に鳴らす */
export const LEVEL_UP_SFX_DELAY_MS = 650
/** ぬしに勝ったファンファーレ：白い光が引いて「勝った！」の字が出るのに合わせる（theme/bossWin.css） */
export const BOSS_VICTORY_SFX_DELAY_MS = 450

/** cue を出し始めたときに鳴らす音（なければ null） */
export function cueSfx(cue: Cue): SfxPlay | null {
  const play = (id: SfxId, delayMs = 0): SfxPlay => ({ id, delayMs })
  switch (cue.kind) {
    case 'bossAppear':
      return play('boss')
    case 'correct':
      return play('correct')
    case 'wrong':
      return play('wrong')
    case 'skill':
    case 'preparedHit':
    case 'joined':
      return play('power')
    case 'heal':
    case 'miyaburu':
    case 'futatsukeshi':
    case 'betsunomichi':
    case 'soup':
    case 'saabisu':
    case 'koutai':
    case 'erabiboshi':
    case 'mitooshi':
    case 'wakeai':
    case 'revived':
    case 'shieldCast':
    case 'yobinaoshi':
      return play('spell')
    case 'enemyCharge':
    case 'sweepWarning':
      return play('boss')
    case 'enemyStrong':
      return play('hit', ENEMY_ATTACK_SFX_DELAY_MS)
    case 'shieldBlock':
      return play('weakness', ENEMY_ATTACK_SFX_DELAY_MS)
    case 'attack':
    case 'attackNext':
      return play('attack')
    case 'weaknessHit':
    case 'endured':
      return play('weakness')
    case 'enemyAttack':
    case 'sweep':
      return play('hit', ENEMY_ATTACK_SFX_DELAY_MS)
    case 'tutorialGiveUp':
      return play('weakness')
    case 'encounter':
      return play('encounter')
    case 'appear':
      return cue.rare ? play('rare') : null
    case 'walkIn':
    case 'walk':
    case 'walkBoss':
    case 'lair':
    case 'preparedLost':
    case 'resisted':
    case 'favoriteRevealed':
    case 'tutorialPoint':
    case 'covered':
    case 'fainted':
    case 'weaknessRevealed':
    case 'playerDefeated':
      return null
  }
}

/**
 * 行動の結果の音（勝利・レベルアップ・敗北）。演出の cue がない勝利（ザコ）でも鳴るよう、
 * 行動のとき（state.transition が付いたとき）に1回だけ決める（エンジニア役の必須1）。
 * from が null（再開・プレイヤーの切り替え）なら鳴らさない
 */
/**
 * 結果の音を今 鳴らすか（実装レビューの必須）。行動の演出が終わってから（playedKey が transition の key に
 * 追いついてから）鳴らす。cue のないザコの勝利は reducer がその場で再生済みにするので、すぐ鳴る。
 * 再開では transition が null なので鳴らさない
 */
export function transitionReady(
  transitionKey: string | null,
  playedKey: string | null,
  currentKey: string | null,
): boolean {
  return transitionKey !== null && transitionKey === currentKey && playedKey === transitionKey
}

export function transitionSfx(from: Save | null, next: Save): SfxPlay[] {
  if (from === null) return []
  const plays: SfxPlay[] = []
  const wasBoss = from.run?.battle?.isBoss === true
  // ぬしは、とどめの答えの演出が終わって「勝った！」が出るとき（BossWin）に鳴らす。その後の［次へ］では鳴らさず、
  // レベルアップの音は、もらった物の画面（BossClearScreen）に任せる
  if (wasBoss) {
    const battle = next.run?.battle ?? null
    const won = battle !== null && battle.phase === 'result' && battle.enemyHp === 0
    if (won) return [{ id: 'bossVictory', delayMs: BOSS_VICTORY_SFX_DELAY_MS }]
  }
  for (const event of next.events) {
    if (event.type === 'enemyDefeated') {
      if (wasBoss) return []
      plays.push({ id: 'victory', delayMs: 0 })
    } else if (event.type === 'playerDefeated') {
      plays.push({ id: 'defeat', delayMs: 0 })
    }
  }
  if (next.events.some((e) => e.type === 'levelUp')) {
    plays.push({ id: 'levelUp', delayMs: plays.length > 0 ? LEVEL_UP_SFX_DELAY_MS : 0 })
  }
  return plays
}
