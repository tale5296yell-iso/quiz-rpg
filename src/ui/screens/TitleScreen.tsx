// タイトル（design.md 6.1、M10 の D7）：タイトルの1枚絵の上に、空にゲーム名のロゴ（画像生成。サブタイトルを含む）、下に［始める］。
// 絵はゆっくり寄り、太陽から光の筋、光の粒が舞い上がり、葉が舞い落ちる（transform と opacity だけ。動きを減らす設定で止める）。
// プレイヤーを選ぶ前なので、ふりがなは出さない（ユーザーが決めた）。
// ゲーム名の約3秒の長押しで「おとなむけ せってい」を開く（M3 の D27）。保存できないときの知らせ（M4 の 2.6）。

import { type CSSProperties, useEffect, useRef } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { ART_URLS } from '../../data/load.ts'
import { EMPTY_ART_CATALOG } from '../../data/schema.ts'
import { say } from '../../text/entry.ts'
import { COMMON, TITLE } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SettingsButton } from '../components/SettingsButton.tsx'
import { StorageNotice } from '../components/StorageNotice.tsx'
import { InstallButton } from '../pwa/InstallButton.tsx'
import { startRoute } from '../state/storageView.ts'
import { backdropUrl } from '../view/artView.ts'
import type { ScreenProps } from './shared.ts'

const LONG_PRESS_MS = 3000
/** タイトルの画面は ふりがな なし（プレイヤーを選ぶ前。ユーザーが決めた） */
const TITLE_MODE = 'kanji'

/** 舞い上がる光の粒（左からの位置 %・大きさ px・秒・遅れ秒）。決まった並び（乱数は使わない） */
const MOTES: readonly (readonly [number, number, number, number])[] = [
  [8, 4, 9, 0],
  [17, 3, 11, 3.5],
  [26, 5, 8, 1.2],
  [34, 3, 12, 6],
  [43, 4, 10, 2.4],
  [51, 6, 9, 7.5],
  [58, 3, 11, 0.8],
  [64, 4, 8.5, 4.6],
  [71, 5, 10, 2],
  [77, 3, 9.5, 5.4],
  [83, 4, 12, 1.6],
  [89, 5, 9, 3.2],
  [94, 3, 10.5, 6.8],
  [39, 3, 13, 8.4],
]

/** 舞い落ちる葉（左からの位置 %・秒・遅れ秒） */
const LEAVES: readonly (readonly [number, number, number])[] = [
  [6, 11, 0],
  [18, 13, 4],
  [30, 12, 8],
  [12, 14, 10.5],
]

export type TitleScreenProps = ScreenProps & { readonly onOpenAdmin: () => void }

export function TitleScreen({ state, dispatch, guard, onOpenAdmin }: TitleScreenProps) {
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
  const catalog = status === 'ready' ? state.content.ctx.content.art : EMPTY_ART_CATALOG
  const title = Object.entries(catalog.backdrops).find(([, b]) => b.kind === 'title')
  const url = title === undefined ? null : backdropUrl(title[0], ART_URLS)
  const focusY = title?.[1].kind === 'title' ? title[1].focusY : 0.5
  const name = toPlainText(say(TITLE.gameName))
  const logo = Object.entries(catalog.backdrops).find(([, b]) => b.kind === 'logo')
  const logoUrl = logo === undefined ? null : backdropUrl(logo[0], ART_URLS)
  const logoAspect = logo?.[1].kind === 'logo' ? logo[1].aspect : 1
  const start = guard(() =>
    dispatch({
      type: 'navigate',
      route: startRoute(state),
      now: Date.now(),
    }),
  )
  return (
    <main className="q-screen q-root title-screen">
      <div className="title-bg" aria-hidden="true">
        {url !== null ? (
          <img
            src={url}
            alt=""
            draggable={false}
            style={{ objectPosition: `50% ${Math.round(focusY * 100)}%` }}
          />
        ) : null}
        <div className="title-sun" />
        <div className="title-rays" />
        <div className="title-motes">
          {MOTES.map(([x, size, sec, delay]) => (
            <i
              key={`${x}-${delay}`}
              style={
                {
                  left: `${x}%`,
                  width: `${size}px`,
                  height: `${size}px`,
                  animationDuration: `${sec}s`,
                  animationDelay: `${-delay}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
        <div className="title-leaves">
          {LEAVES.map(([x, sec, delay]) => (
            <i
              key={`${x}-${delay}`}
              style={{ left: `${x}%`, animationDuration: `${sec}s`, animationDelay: `${-delay}s` }}
            />
          ))}
        </div>
      </div>
      <div className="title-body">
        <h1
          className="no-callout title-logo"
          onPointerDown={press}
          onPointerUp={cancel}
          onPointerLeave={cancel}
          onPointerCancel={cancel}
          onContextMenu={(e) => e.preventDefault()}
        >
          {logoUrl !== null ? (
            // 画像生成のロゴ（ゲーム名とサブタイトル。M10 でユーザーが作った）。ゆっくり浮かび、ときどき きらめく
            <span className="title-logo-art">
              <img
                src={logoUrl}
                alt={`${name} ${toPlainText(say(TITLE.subtitle))}`}
                draggable={false}
                style={{ aspectRatio: String(logoAspect) }}
              />
              <i className="title-logo-star title-logo-star-art" aria-hidden="true" />
              <i className="title-logo-star title-logo-star-art2" aria-hidden="true" />
            </span>
          ) : (
            <>
              {/* ロゴの絵がないとき（fixtures など）：CSS の金文字（後ろの縁と影の層・前の金の層・きらめき） */}
              <span className="title-logo-name">
                <span className="title-logo-back" aria-hidden="true">
                  {name}
                </span>
                <span className="title-logo-gold">{name}</span>
                <i className="title-logo-star" aria-hidden="true" />
                <i className="title-logo-star title-logo-star-2" aria-hidden="true" />
              </span>
              <span className="title-logo-sub">
                <Ruby text={say(TITLE.subtitle)} mode={TITLE_MODE} />
              </span>
            </>
          )}
        </h1>
        <div className="title-foot">
          <StorageNotice state={state} mode={TITLE_MODE} />
          {status === 'error' ? (
            <p className="notice notice-kid ruby-lines" role="alert">
              <Ruby text={say(TITLE.failed)} mode={TITLE_MODE} />
            </p>
          ) : (
            <CmdButton variant="primary" wide go onClick={start} disabled={!ready}>
              <Ruby text={say(ready ? TITLE.start : COMMON.loading)} mode={TITLE_MODE} />
            </CmdButton>
          )}
        </div>
      </div>
      <div className="menu-corner">
        <SettingsButton dispatch={dispatch} guard={guard} mode={TITLE_MODE} />
      </div>
      <InstallButton guard={guard} />
    </main>
  )
}
