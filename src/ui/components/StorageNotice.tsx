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
    <section role="status" className="notice">
      <p className="ruby-lines notice-kid">
        <span aria-hidden="true" className="mr-1">
          ⚠
        </span>
        <Ruby text={say(view.kid)} mode={mode} />
      </p>
      {view.adult.map((line) => (
        <p key={line.text} className="ruby-lines notice-adult">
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
    <section className="adults">
      <h2 className="adults-head">
        <Ruby text={say(STORAGE.forAdults)} mode={mode} />
      </h2>
      {children}
    </section>
  )
}
