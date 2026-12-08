// 効果音を鳴らすフック（M9 の D7）。App.tsx で1回だけ使う。
// cue の音は cue を出し始めたとき、結果の音は state.transition が新しく付いたとき（行動のときだけ。再開では付かない）。
// 何を鳴らすかは sfx.ts の純粋関数。

import { useEffect, useRef } from 'react'
import type { Cue } from '../effects/timeline.ts'
import { type AppState, currentSave, playKey } from '../state/appState.ts'
import { isAudioRunning, playSfx, setSoundEnabled, unlockAudio } from './player.ts'
import { cueSfx, transitionReady, transitionSfx } from './sfx.ts'

const UNLOCK_EVENTS = ['pointerup', 'click', 'keydown'] as const

export function useSfx(state: AppState, cue: Cue | null, cueIndex: number): void {
  const on = state.device.sound

  // オン・オフと、ユーザーの操作での鳴らし始め（running になるまで毎回試す）
  useEffect(() => {
    setSoundEnabled(on)
    if (!on) return
    const unlock = () => {
      unlockAudio()
      if (isAudioRunning()) remove()
    }
    const remove = () => {
      for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlock, true)
    }
    for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlock, true)
    return remove
  }, [on])

  // cue の音（同じ cue で2回鳴らさない）
  const save = currentSave(state)
  const key = save === null ? null : playKey(save)
  const lastCue = useRef<string | null>(null)
  useEffect(() => {
    if (cue === null || key === null) return
    const id = `${key}:${cueIndex}`
    if (lastCue.current === id) return
    lastCue.current = id
    const play = cueSfx(cue)
    if (play !== null) playSfx(play.id, play.delayMs)
  }, [cue, cueIndex, key])

  // 結果の音（勝利・レベルアップ・敗北）。演出が終わってから鳴らす
  const transition = state.transition
  const played = state.playedKey
  const lastTransition = useRef<string | null>(null)
  useEffect(() => {
    if (transition === null || save === null) return
    if (!transitionReady(transition.key, played, playKey(save))) return
    if (lastTransition.current === transition.key) return
    lastTransition.current = transition.key
    for (const play of transitionSfx(transition.from, save)) playSfx(play.id, play.delayMs)
  }, [transition, save, played])
}

/** 決定の音（入力を受け付けたとき。useInputGuard から呼ぶ） */
export function playSelect(): void {
  playSfx('select')
}
