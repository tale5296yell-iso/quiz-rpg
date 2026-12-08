// タイトル（design.md 6.1）。ゲーム名の約3秒の長押しで「おとなむけ せってい」を開く（D27）。

import { useEffect, useRef } from 'react'
import { say } from '../../text/entry.ts'
import { COMMON, TITLE } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { Ruby } from '../components/Ruby.tsx'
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
  const start = guard(() =>
    dispatch({
      type: 'navigate',
      route: state.players.length === 0 ? 'create' : 'select',
      now: Date.now(),
    }),
  )
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 p-6">
      <h1
        className="no-callout text-ui text-center text-[2rem] font-bold tracking-wide text-stone-800"
        onPointerDown={press}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Ruby text={say(TITLE.gameName)} mode={mode} />
      </h1>
      {status === 'error' ? (
        <p className="text-ui max-w-xs text-center text-base text-rose-700">
          <Ruby text={say(TITLE.failed)} mode={mode} />
        </p>
      ) : (
        <Button onClick={start} disabled={status !== 'ready'} className="w-64 text-xl">
          <Ruby text={say(status === 'ready' ? TITLE.start : COMMON.loading)} mode={mode} />
        </Button>
      )}
    </main>
  )
}
