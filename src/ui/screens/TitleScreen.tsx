// タイトル（design.md 6.1）。ゲーム名の約3秒の長押しで「おとなむけ せってい」を開く（D27）。保存できないときの知らせ（M4 の 2.6）。

import { useEffect, useRef } from 'react'
import { say } from '../../text/entry.ts'
import { COMMON, TITLE } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { StorageNotice } from '../components/StorageNotice.tsx'
import { startRoute } from '../state/storageView.ts'
import type { ScreenProps } from './shared.ts'

const LONG_PRESS_MS = 3000

export type TitleScreenProps = ScreenProps & { readonly onOpenAdmin: () => void }

export function TitleScreen({ state, dispatch, guard, mode, onOpenAdmin }: TitleScreenProps) {
  const timer = useRef<number | null>(null)
  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
  }
  // 押している間に画面が変わったら、タイマーを止める（別の画面の上で隠しパネルが開かないように）
  // biome-ignore lint/correctness/useExhaustiveDependencies: 画面が消えるときに1回だけ止める
  useEffect(() => cancel, [])
  const press = () => {
    cancel()
    timer.current = window.setTimeout(() => {
      timer.current = null
      onOpenAdmin()
    }, LONG_PRESS_MS)
  }
  const status = state.content.status
  // 保存先を読み終えるまでは始められない（M4 の 2.6）
  const ready = status === 'ready' && state.storage !== 'loading'
  const start = guard(() =>
    dispatch({
      type: 'navigate',
      route: startRoute(state),
      now: Date.now(),
    }),
  )
  return (
    <main className="scene-title flex min-h-dvh flex-col items-center justify-center gap-10 p-6">
      {/* 飾り（森の入口）。読み上げない */}
      <div
        aria-hidden="true"
        className="flex items-end gap-3 text-5xl drop-shadow-[0_4px_4px_rgb(0_0_0_/_0.35)]"
      >
        <span>🌲</span>
        <span className="fx-idle text-4xl">🍄</span>
        <span>🌳</span>
      </div>
      <h1
        className="no-callout logo text-ui text-center text-[2rem] font-black tracking-wide"
        onPointerDown={press}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Ruby text={say(TITLE.gameName)} mode={mode} />
      </h1>
      {status === 'error' ? (
        <p className="panel text-ui max-w-xs rounded-2xl px-3 py-2 text-center text-base text-rose-700">
          <Ruby text={say(TITLE.failed)} mode={mode} />
        </p>
      ) : (
        <Button onClick={start} disabled={!ready} className="w-64 text-xl">
          <Ruby text={say(ready ? TITLE.start : COMMON.loading)} mode={mode} />
        </Button>
      )}
      <div className="w-full max-w-xs">
        <StorageNotice state={state} mode={mode} />
      </div>
    </main>
  )
}
