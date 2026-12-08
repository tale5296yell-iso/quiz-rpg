// 保存できないとき・書けなかったときの知らせ（M4 の 2.6）と、ファイルの操作を置く「大人の 人へ」の欄（D7）。

import type { ReactNode } from 'react'
import type { DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { STORAGE } from '../../text/screens.ts'
import type { AppState } from '../state/appState.ts'
import { storageNotice } from '../state/storageView.ts'
import { Ruby } from './Ruby.tsx'

/** 子ども向けの1行と、大人向けの小さい行。保存できているときは何も出さない */
export function StorageNotice({
  state,
  mode,
}: {
  readonly state: AppState
  readonly mode: DisplayMode
}) {
  const view = storageNotice(state)
  if (view === null) return null
  return (
    <section
      role="status"
      className="panel flex flex-col gap-1 rounded-2xl border-2 border-amber-500 px-3 py-2"
    >
      <p className="text-ui ruby-lines font-bold">
        <span aria-hidden="true" className="mr-1">
          ⚠
        </span>
        <Ruby text={say(view.kid)} mode={mode} />
      </p>
      {view.adult.map((line) => (
        <p key={line.text} className="text-ui ruby-lines text-sm text-stone-700">
          <Ruby text={say(line)} mode={mode} />
        </p>
      ))}
    </section>
  )
}

/** 画面のいちばん下の「大人の 人へ」の欄（ファイルの操作を、子ども向けの操作と分ける） */
export function ForAdults({
  mode,
  children,
}: {
  readonly mode: DisplayMode
  readonly children: ReactNode
}) {
  return (
    <section className="mt-6 flex flex-col gap-1 border-t-2 border-dashed border-[var(--wood)] pt-3">
      <h2 className="text-ui text-sm font-bold text-stone-600">
        <Ruby text={say(STORAGE.forAdults)} mode={mode} />
      </h2>
      {children}
    </section>
  )
}
