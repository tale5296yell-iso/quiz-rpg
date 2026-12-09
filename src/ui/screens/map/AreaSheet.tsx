// 入り口の窓（M10 の D1・D4・D5）。M13 から、遊べる入り口は窓を出さずにステージ一覧へ切り替える（D4）。
// ここは、じゅんびちゅう・まだ行けない入り口の一言と［閉じる］。判断は mapView.areaSheet（純粋関数）。
// 窓の色と飾り（エリアの特色。森は緑の地・葉の枝）とつぎの目標の文は、ステージ一覧の上の帯でも使う。

import type { ReactNode } from 'react'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, MAP } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { AreaSheet, NextGoal, SpotView } from '../../view/mapView.ts'

/** つぎの目標の1行（ふりがな記法つき） */
export function goalText(goal: NextGoal): string {
  switch (goal.kind) {
    case 'zukan':
      return say(MAP.goalZukan, { n: goal.left })
    case 'weakness':
      return say(MAP.goalWeakness, { n: goal.left })
    case 'spell':
      return say(MAP.goalSpell, { level: goal.level })
    case 'stage':
      return say(MAP.goalStage, { n: goal.index + 1 })
    case 'boss':
      return say(MAP.goalBoss)
    case 'record':
      return say(MAP.goalRecord, { n: goal.bestCombo })
  }
}

/** エリアごとの窓の意匠（色の組と印。ユーザーの要望で、エリアの特色に合わせた。map.css の at-*） */
const AREA_THEMES = [
  'forest',
  'cave',
  'ruins',
  'fruit',
  'snow',
  'festival',
  'factory',
  'observatory',
  'library',
  'volcano',
  'seatemple',
  'toyland',
  'skytemple',
  'ice',
  'darkforest',
  'castle',
] as const
export type AreaTheme = (typeof AREA_THEMES)[number]

export function themeOf(id: string): AreaTheme | null {
  return AREA_THEMES.find((t) => t === id) ?? null
}

/** 見出しの両側に置く、エリアの印（線の絵） */
const MOTIFS: Readonly<Record<AreaTheme, ReactNode>> = {
  forest: <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 8-8" />,
  cave: <path d="M3 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0M8 9l4-5 4 5" />,
  ruins: (
    <path d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
  ),
  snow: <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2" />,
  factory: (
    <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
  ),
  library: <path d="M3 5.5c3-1 6-1 9 1 3-2 6-2 9-1V19c-3-1-6-1-9 1-3-2-6-2-9-1ZM12 6.5V20" />,
  skytemple: <path d="M6 17h12a4 4 0 0 0 0-8 5 5 0 0 0-9.6-1A4.5 4.5 0 0 0 6 17Z" />,
  fruit: <path d="M12 8c-4-2-8 1-7 6s4 7 7 6c3 1 6-1 7-6s-3-8-7-6Zm0 0c0-2 1-4 3-5" />,
  festival: <path d="M3 6c3 3 6 3 9 0s6-3 9 0M6 7.5V11M12 6v4M18 7.5V11M8 20l4-8 4 8Z" />,
  observatory: (
    <path d="M5 19h14M7 19v-6a5 5 0 0 1 10 0v6M12 8l5-4M18 3l.5 1.5L20 5l-1.5.5L18 7l-.5-1.5L16 5l1.5-.5Z" />
  ),
  volcano: <path d="M3 20h18l-6-11h-6ZM9 9l1-3M15 9l-1-3M12 6V3" />,
  seatemple: (
    <path d="M4 9h16M5 9l7-5 7 5M7 9v8M12 9v8M17 9v8M3 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" />
  ),
  toyland: <path d="M4 20V10h4v10M10 20V6h4v14M16 20v-8h4v8M3 20h18M5 10V8M11 6V4M17 12v-2" />,
  ice: <path d="M12 2l3 5h-6ZM6 20l2-9h8l2 9ZM12 11v9M4 20h16" />,
  darkforest: (
    <path d="M6 20v-6M6 14 3 11h2L3 8h2L6 4l1 4h2L7 11h2ZM16 20v-8M16 12l-4-3 2-1-2-2 4-3 4 3-2 2 2 1Z" />
  ),
  castle: <path d="M3 18h18M4 18 3 8l5 4 4-7 4 7 5-4-1 10" />,
}

export function Motif({ theme }: { readonly theme: AreaTheme }) {
  return (
    <svg className="sheetm-motif" viewBox="0 0 24 24" aria-hidden="true">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {MOTIFS[theme]}
      </g>
    </svg>
  )
}

/** 森の窓の飾り：上の角から垂れる葉の枝 */
export function ForestSprig({ side }: { readonly side: 'l' | 'r' }) {
  return (
    <svg className={`sheetm-sprig sheetm-sprig-${side}`} viewBox="0 0 80 48" aria-hidden="true">
      <path
        d="M2 4c14 2 26 8 36 18s20 16 38 18"
        fill="none"
        stroke="#6b4a1e"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M14 7c-2-6 2-9 8-8-1 6-4 9-8 8Z" fill="#6fb04a" stroke="#2e5a1c" strokeWidth="1" />
      <path d="M26 13c4-5 9-5 12-1-4 4-8 5-12 1Z" fill="#88c55a" stroke="#2e5a1c" strokeWidth="1" />
      <path
        d="M36 24c-1-7 3-10 9-10 0 7-4 10-9 10Z"
        fill="#5e9e3e"
        stroke="#2e5a1c"
        strokeWidth="1"
      />
      <path
        d="M50 31c5-4 10-3 12 1-4 4-9 4-12-1Z"
        fill="#7ab84e"
        stroke="#2e5a1c"
        strokeWidth="1"
      />
      <path d="M62 36c0-6 4-8 9-7-1 6-4 8-9 7Z" fill="#6fb04a" stroke="#2e5a1c" strokeWidth="1" />
      <circle cx="44" cy="30" r="2.2" fill="#ffe08a" />
    </svg>
  )
}

type Props = {
  readonly mode: DisplayMode
  readonly spot: SpotView
  readonly sheet: AreaSheet
  readonly onClose: () => void
}

export function AreaSheetWindow({ mode, spot, sheet, onClose }: Props) {
  // 名前を伏せた入り口は、エリアの色と印も出さない
  const theme = sheet.name === null ? null : themeOf(spot.id)
  return (
    <div className="sheetm-wrap">
      {/* 窓の外を押しても閉じる（読み上げでは［閉じる］を使う） */}
      <button
        type="button"
        className="sheetm-back"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
      />
      <Window
        className={`sheetm ${theme === null ? '' : `at at-${theme}`}`}
        role="dialog"
        ariaModal
      >
        {theme === 'forest' ? (
          <>
            <ForestSprig side="l" />
            <ForestSprig side="r" />
          </>
        ) : null}
        <h2 className="sheetm-title ruby-lines">
          {theme === null ? null : <Motif theme={theme} />}
          <Ruby text={sheet.name ?? say(MAP.unknown)} mode={mode} />
          {theme === null ? null : <Motif theme={theme} />}
        </h2>
        <p className="sheetm-hint ruby-lines">
          <Ruby
            text={
              sheet.kind === 'soon'
                ? say(MAP.soonBody)
                : sheet.prevName === null
                  ? say(MAP.lockedFar)
                  : say(MAP.lockedBody, { area: sheet.prevName })
            }
            mode={mode}
          />
        </p>
        <div className="sheetm-btns sheetm-btns-one">
          <CmdButton onClick={onClose}>
            <Ruby text={say(COMMON.close)} mode={mode} />
          </CmdButton>
        </div>
      </Window>
    </div>
  )
}
