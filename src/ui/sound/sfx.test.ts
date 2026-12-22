// 効果音（M9 の D7・C4）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter as enterArea,
  fresh,
  runOf,
  veteran,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { ATTACK_STYLES } from '../../game/types.ts'
import { nextTickMs, startPlayback, turnDurationMs } from '../effects/playback.ts'
import { buildTimeline } from '../effects/timeline.ts'
import { cueSfx, SFX, type SfxId, transitionReady, transitionSfx, volleySfx } from './sfx.ts'

const ctx = fixtureContext('full')
// 種 7 は、森の1体目（モコモコ）の弱点 ikimono が最初の候補に出る
const enter = (save: Save = veteran()) => enterArea(save, ctx, 7)

/** とどめの結果表示まで正解で進めた save（「次へ」の前） */
function finishingBlow(save: Save): Save {
  let s = save
  for (let i = 0; i < 100; i++) {
    s = answerRight(choose(s, ctx), ctx)
    if (battleOf(s).enemyHp === 0) return s
    s = act(s, { type: 'next' }, ctx)
  }
  throw new Error('倒せません')
}

describe('音のレシピ', () => {
  it('攻撃の音を含む全種類がそろい、音量と時刻が正しい範囲', () => {
    const ids: SfxId[] = [
      'select',
      'correct',
      'wrong',
      ...ATTACK_STYLES,
      'howl',
      'power',
      'weakness',
      'spell',
      'hit',
      'levelUp',
      'victory',
      'bossVictory',
      'encounter',
      'rare',
      'defeat',
      'boss',
      'whistle',
      'whistleJoin',
    ]
    expect(Object.keys(SFX).sort()).toEqual([...ids].sort())
    for (const id of ids) {
      const tones = SFX[id]
      expect(tones.length, id).toBeGreaterThan(0)
      for (const tone of tones) {
        expect(tone.gain, id).toBeGreaterThan(0)
        expect(tone.gain, id).toBeLessThanOrEqual(1)
        expect(tone.at, id).toBeGreaterThanOrEqual(0)
        expect(tone.dur, id).toBeGreaterThan(0)
        // 1つの音は2秒以内
        expect(tone.at + tone.dur, id).toBeLessThan(2)
      }
    }
  })
})

describe('cueSfx', () => {
  it('正解 → 正解・攻撃・こうかばつぐん・被弾（被弾は敵が前に出るまで遅らせる）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const cues = buildTimeline(asked, answerRight(asked, ctx), ctx)
    const plays = cues.flatMap((c) => (c.attack ? volleySfx(c.attack) : [cueSfx(c)]))
    expect(plays.map((p) => p?.id ?? null)).toEqual(['correct', 'weakness', 'strike', null, 'hit'])
    expect(plays[2]?.delayMs).toBe(456)
    expect(plays[4]?.delayMs).toBe(300)
  })

  it.each([
    ['enemyAttack', 1200],
    ['enemyStrong', 1440],
    ['sweep', 1440],
    ['shieldBlock', 1200],
  ] as const)('%s の絵・音・再生時間をそろえ、たての演出は変えない', (kind, duration) => {
    const asked = choose(enter(), ctx)
    const result = answerWrong(asked, ctx)
    const events = result.events.map((e) =>
      e.type === 'enemyAttack'
        ? {
            ...e,
            charged: kind === 'enemyStrong',
            sweep: kind === 'sweep',
            shielded: kind === 'shieldBlock',
          }
        : e,
    )
    for (const fast of [false, true]) {
      const cues = buildTimeline(asked, { ...result, events }, ctx, fast)
      const hit = cues.find((c) => c.kind === kind)
      if (!hit) throw new Error('敵の攻撃がありません')
      const guard = kind === 'shieldBlock'
      const rate = !guard && fast ? 0.5 : 1
      expect(hit.enemyScale).toBe(guard ? undefined : 1.2 * rate)
      expect(cueSfx(hit)?.delayMs).toBe(guard ? 250 : 300 * rate)
      expect(nextTickMs(startPlayback('k', 0), hit, false)).toBe(duration * rate)
      expect(turnDurationMs([hit], { reduced: false, skip: false })).toBe(duration * rate)
      expect(cues.find((c) => c.kind === 'wrong')?.enemyScale).toBeUndefined()
    }
  })

  it('先頭も後続も見た目に対応する短い音を1つだけ鳴らし、ヒノキバの炎は遠吠えにする', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const cue = buildTimeline(asked, answerRight(asked, ctx), ctx).find((c) => c.kind === 'attack')
    if (cue === undefined) throw new Error('攻撃がありません')
    for (const kind of ['attack', 'attackNext'] as const) {
      for (const attackStyle of ATTACK_STYLES) {
        expect(cueSfx({ ...cue, kind, attackStyle })).toEqual({ id: attackStyle, delayMs: 0 })
      }
      expect(cueSfx({ ...cue, kind, attackStyle: 'fire', attacker: 'hinokiba-volcano' })).toEqual({
        id: 'howl',
        delayMs: 0,
      })
    }
    for (const style of [...ATTACK_STYLES, 'howl'] as const) {
      expect(SFX[style].length).toBeLessThanOrEqual(6)
      for (const tone of SFX[style]) {
        expect(tone.at + tone.dur).toBeLessThanOrEqual(0.7)
        expect(tone.from).toBeGreaterThan(0)
        expect(tone.to ?? tone.from).toBeGreaterThan(0)
      }
    }
  })

  it('不正解 → 不正解・被弾', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const cues = buildTimeline(asked, answerWrong(asked, ctx), ctx)
    expect(cues.map((c) => cueSfx(c)?.id ?? null)).toEqual(['wrong', 'hit'])
  })
})

describe('transitionSfx', () => {
  it('ザコの勝利（cue が0件）でも、勝利とレベルアップの音を鳴らす（エンジニア役の必須1）', () => {
    const before = finishingBlow(enter(veteran((ctx.balance.expTable[1] ?? 0) - 1)))
    const won = act(before, { type: 'next' }, ctx)
    expect(buildTimeline(before, won, ctx)).toEqual([])
    expect(transitionSfx(before, won).map((p) => p.id)).toEqual(['victory', 'levelUp'])
  })

  it('ボスの勝利の音は、とどめの答えの後（「勝った！」が出るとき）に1回だけ。次へ進むときは鳴らさない', () => {
    const start = enter()
    const asBoss: Save = {
      ...start,
      run:
        start.run === null ? null : { ...start.run, battle: { ...battleOf(start), isBoss: true } },
    }
    const before = finishingBlow(asBoss)
    const won = act(before, { type: 'next' }, ctx)
    expect(transitionSfx(asBoss, before).map((p) => p.id)).toEqual(['bossVictory'])
    expect(transitionSfx(before, won)).toEqual([])
  })

  it('敗北の音', () => {
    let s = choose(enter(), ctx)
    for (let i = 0; i < 100; i++) {
      s = answerWrong(s, ctx)
      if (runOf(s).members.every((m) => m.hp === 0)) break
      s = choose(act(s, { type: 'next' }, ctx), ctx)
    }
    const lost = act(s, { type: 'next' }, ctx)
    expect(transitionSfx(s, lost).map((p) => p.id)).toEqual(['defeat'])
  })

  it('知恵比べの勝ち（仲間に なった）でも勝利の音', () => {
    const before = finishingBlow(enter(fresh()))
    const won = act(before, { type: 'next' }, ctx)
    expect(won.events.some((e) => e.type === 'companionJoined')).toBe(true)
    expect(transitionSfx(before, won).map((p) => p.id)).toContain('victory')
  })

  it('再開（transition の from が null）なら鳴らさない', () => {
    const before = finishingBlow(enter())
    const won = act(before, { type: 'next' }, ctx)
    expect(transitionSfx(null, won)).toEqual([])
  })
})

describe('transitionReady（結果の音は演出の後。実装レビューの必須）', () => {
  it('演出が終わって playedKey が追いついたら鳴らす', () => {
    expect(transitionReady('p:5', 'p:5', 'p:5')).toBe(true)
  })

  it('演出の再生中（ボスの勝利・敗北など cue のある行動）は、まだ鳴らさない', () => {
    expect(transitionReady('p:5', 'p:4', 'p:5')).toBe(false)
  })

  it('再開（transition なし）や、別の行動に進んだ後は鳴らさない', () => {
    expect(transitionReady(null, 'p:5', 'p:5')).toBe(false)
    expect(transitionReady('p:5', 'p:6', 'p:6')).toBe(false)
  })
})
