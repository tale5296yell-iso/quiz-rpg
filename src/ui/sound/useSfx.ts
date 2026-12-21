// 効果音を鳴らすフック（M9 の D7）。App.tsx で1回だけ使う。
// cue の音は cue を出し始めたとき、結果の音は state.transition が新しく付いたとき（行動のときだけ。再開では付かない）。
// 何を鳴らすかは sfx.ts の純粋関数。

import { useEffect, useRef } from 'react'
import type { Cue } from '../effects/timeline.ts'
import { type AppState, currentSave, playKey } from '../state/appState.ts'
import { duckBgm, isAudioRunning, playSfx, setSoundEnabled, unlockAudio } from './player.ts'
import { cueSfx, transitionReady, transitionSfx, volleySfx } from './sfx.ts'

const UNLOCK_EVENTS = ['pointerup', 'click', 'keydown'] as const
/** 結果の音の間、BGM を下げておく時間（ミリ秒。レベルアップの音の終わりまで。M11 の D5） */
const DUCK_MS = 1500

export function useSfx(state: AppState, cue: Cue | null, cueIndex: number): void {
  const on = state.device.sound
  const anyOn = on || state.device.bgm

  useEffect(() => {
    setSoundEnabled(on)
  }, [on])

  // ユーザーの操作での鳴らし始めと再開。効果音か BGM がオンの間は待ち受けを外さない
  // （iOS で裏から戻ったときや電話の着信の後に止まったままになったら、次のタップで再開するため。M11 の D6）
  useEffect(() => {
    if (!anyOn) return
    const unlock = () => {
      if (!isAudioRunning()) unlockAudio()
    }
    for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlock, true)
    return () => {
      for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlock, true)
    }
  }, [anyOn])

  // cue の音（同じ cue で2回鳴らさない）
  const save = currentSave(state)
  const key = save === null ? null : playKey(save)
  const lastCue = useRef<string | null>(null)
  useEffect(() => {
    if (cue === null || key === null || cue.attack) return
    const id = `${key}:${cueIndex}`
    if (lastCue.current === id) return
    lastCue.current = id
    const play = cueSfx(cue)
    if (play !== null) playSfx(play.id, play.delayMs)
  }, [cue, cueIndex, key])

  // 着弾ごとのHP更新では予約を作り直さない。タップで飛ばした残りの音を止める。
  const attack = cue?.attack
  useEffect(() => {
    if (!attack || !on) return
    const timers = volleySfx(attack).map((play) =>
      window.setTimeout(() => playSfx(play.id), play.delayMs),
    )
    return () => {
      for (const timer of timers) window.clearTimeout(timer)
    }
  }, [attack, on])

  // 結果の音（勝利・レベルアップ・敗北）。演出が終わってから鳴らす
  const transition = state.transition
  const played = state.playedKey
  const lastTransition = useRef<string | null>(null)
  useEffect(() => {
    if (transition === null || save === null) return
    if (!transitionReady(transition.key, played, playKey(save))) return
    if (lastTransition.current === transition.key) return
    lastTransition.current = transition.key
    const plays = transitionSfx(transition.from, save)
    // 結果の音の間は BGM を下げる（ファンファーレが曲に埋もれないように。M11 の D5）
    if (plays.length > 0 && on) duckBgm(DUCK_MS)
    for (const play of plays) playSfx(play.id, play.delayMs)
  }, [transition, save, played, on])
}

/** 決定の音（入力を受け付けたとき。useInputGuard から呼ぶ） */
export function playSelect(): void {
  playSfx('select')
}
