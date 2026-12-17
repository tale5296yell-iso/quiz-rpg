// BGM を鳴らすフック（M11）。App.tsx で1回だけ使う。
// どの曲かは bgm/select.ts の純粋関数が決め、ここは player に渡すだけ。画面が隠れた・見えたも伝える（D6）。

import { useEffect } from 'react'
import type { Cue } from '../effects/timeline.ts'
import { type AppState, currentSave } from '../state/appState.ts'
import type { Screen } from '../state/screen.ts'
import { bgmOf } from './bgm/select.ts'
import { setBgm, setBgmEnabled, setPageHidden } from './player.ts'

export function useBgm(state: AppState, screen: Screen, cue: Cue | null): void {
  const on = state.device.bgm
  useEffect(() => {
    setBgmEnabled(on)
  }, [on])

  const choice = bgmOf(screen, currentSave(state), cue, state.stageAreaId)
  const id = choice?.id ?? null
  const delayMs = choice?.delayMs ?? 0
  const after = choice?.after
  useEffect(() => {
    setBgm(id === null ? null : after === undefined ? { id, delayMs } : { id, delayMs, after })
  }, [id, delayMs, after])

  useEffect(() => {
    const onChange = () => setPageHidden(document.visibilityState === 'hidden')
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
}
