// エリアの窓（入り口を押したとき。M10 の D1・D4・D5）：名前、テーマの一言、記録、つぎの目標、［閉じる］［行く！］。
// 窓の色と飾りは、エリアの特色に合わせる（森は緑の地・葉の枝。ユーザーの要望）。
// じゅんびちゅう・まだ行けない入り口は、その一言と［閉じる］。判断は mapView.areaSheet（純粋関数）。

import type { CSSProperties, ReactNode } from 'react'
import { ART_URLS } from '../../../data/load.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { COMMON, MAP } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { areaSheetArt } from '../../view/artView.ts'
import { areaSheet, type NextGoal, type SpotView } from '../../view/mapView.ts'
import { enterArea, type PlayProps } from '../shared.ts'

/** つぎの目標の1行（ふりがな記法つき） */
export function goalText(goal: NextGoal): string {
  switch (goal.kind) {
    case 'zukan':
      return say(MAP.goalZukan, { n: goal.left })
    case 'weakness':
      return say(MAP.goalWeakness, { n: goal.left })
    case 'spell':
      return say(MAP.goalSpell, { level: goal.level })
    case 'record':
      return say(MAP.goalRecord, { n: goal.bestCombo })
  }
}

/** エリアごとの窓の意匠（色の組と印。ユーザーの要望で、エリアの特色に合わせた。map.css の at-*） */
const AREA_THEMES = [
  'forest',
  'cave',
  'desert',
  'snow',
  'factory',
  'library',
  'temple',
  'castle',
] as const
type AreaTheme = (typeof AREA_THEMES)[number]

function themeOf(id: string): AreaTheme | null {
  return AREA_THEMES.find((t) => t === id) ?? null
}

/** 見出しの両側に置く、エリアの印（線の絵） */
const MOTIFS: Readonly<Record<AreaTheme, ReactNode>> = {
  forest: <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 8-8" />,
  cave: <path d="M3 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0M8 9l4-5 4 5" />,
  desert: (
    <path d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
  ),
  snow: <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2" />,
  factory: (
    <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
  ),
  library: <path d="M3 5.5c3-1 6-1 9 1 3-2 6-2 9-1V19c-3-1-6-1-9 1-3-2-6-2-9-1ZM12 6.5V20" />,
  temple: <path d="M6 17h12a4 4 0 0 0 0-8 5 5 0 0 0-9.6-1A4.5 4.5 0 0 0 6 17Z" />,
  castle: <path d="M3 18h18M4 18 3 8l5 4 4-7 4 7 5-4-1 10" />,
}

function Motif({ theme }: { readonly theme: AreaTheme }) {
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
function ForestSprig({ side }: { readonly side: 'l' | 'r' }) {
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

type Props = PlayProps & {
  readonly spot: SpotView
  readonly onClose: () => void
}

export function AreaSheetWindow({ save, ctx, dispatch, guard, fixedSeed, spot, onClose }: Props) {
  const mode = save.profile.display
  const sheet = areaSheet(spot, save, ctx)
  const theme = themeOf(spot.id)
  // エリアの窓の絵（あれば、CSS の枠・地・葉の枝の代わりに敷く。M10）
  const art = areaSheetArt(ctx.index.areaById.get(spot.id), ctx.content.art, ART_URLS)
  const close = (
    <CmdButton onClick={onClose}>
      <Ruby text={say(COMMON.close)} mode={mode} />
    </CmdButton>
  )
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
        className={`sheetm ${theme === null ? '' : `at at-${theme}`} ${art === null ? '' : 'sheetm-has-art'}`}
        role="dialog"
        ariaModal
        style={art === null ? undefined : ({ '--sheet-url': `url(${art.url})` } as CSSProperties)}
      >
        {art === null && theme === 'forest' ? (
          <>
            <ForestSprig side="l" />
            <ForestSprig side="r" />
          </>
        ) : null}
        <h2 className="sheetm-title ruby-lines">
          {theme === null ? null : <Motif theme={theme} />}
          <Ruby text={spot.name} mode={mode} />
          {theme === null ? null : <Motif theme={theme} />}
        </h2>
        {sheet.kind === 'play' ? (
          <>
            <p className="sheetm-hint ruby-lines">
              <Ruby
                text={say(MAP.theme, {
                  genre: sheet.theme.map((g) => say(GENRE_TEXT[g].name)).join('・'),
                })}
                mode={mode}
              />
            </p>
            <div className="recs">
              <div>
                <b>{sheet.record?.clears ?? 0}</b>
                <Ruby text={say(MAP.recordClears)} mode={mode} />
              </div>
              <div>
                <b>{sheet.record?.bestCombo ?? '-'}</b>
                <Ruby text={say(MAP.recordCombo)} mode={mode} />
              </div>
              <div>
                <b>{sheet.record?.fewestQuestions ?? '-'}</b>
                <Ruby text={say(MAP.recordFewest)} mode={mode} />
              </div>
              <div>
                <b>
                  {sheet.zukan.met}
                  <small>/{sheet.zukan.total}</small>
                </b>
                <Ruby text={say(MAP.recordZukan)} mode={mode} />
              </div>
            </div>
            {sheet.goal !== null ? (
              <p className="sheetm-goal ruby-lines">
                <Ruby text={goalText(sheet.goal)} mode={mode} />
              </p>
            ) : null}
            {sheet.blocked ? (
              <p className="sheetm-hint ruby-lines">
                <Ruby text={say(MAP.blocked)} mode={mode} />
              </p>
            ) : null}
            <div className="sheetm-btns">
              {close}
              <CmdButton
                variant="primary"
                go
                disabled={sheet.blocked}
                onClick={guard(() =>
                  sheet.action === 'continue'
                    ? dispatch({ type: 'navigate', route: 'play', now: Date.now() })
                    : enterArea(dispatch, save, sheet.area.id, fixedSeed),
                )}
              >
                <Ruby
                  text={say(
                    sheet.action === 'continue'
                      ? MAP.continue
                      : sheet.action === 'replay'
                        ? MAP.replay
                        : MAP.enter,
                  )}
                  mode={mode}
                />
              </CmdButton>
            </div>
          </>
        ) : (
          <>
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
            <div className="sheetm-btns sheetm-btns-one">{close}</div>
          </>
        )}
      </Window>
    </div>
  )
}
