import { useRef } from 'react'
import type { GameContext } from '../../game/context.ts'
import type { DisplayMode } from '../../game/types.ts'
import { SEARCH } from '../../text/companionSearch.ts'
import { say } from '../../text/entry.ts'
import { COMPANIONS, STAGE } from '../../text/screens.ts'
import { Ruby } from '../components/Ruby.tsx'
import type { SearchItem } from '../view/companionSearch.ts'
import '../theme/searchControls.css'

import CompanionSearch from './CompanionSearch.tsx'

export default function SearchControls({
  items,
  ctx,
  mode,
  level,
  onLevel,
  onChange,
  scope,
  party = false,
  count,
}: {
  items: readonly SearchItem[]
  ctx: GameContext
  mode: DisplayMode
  level: boolean
  onLevel: (level: boolean) => void
  onChange: (ids: ReadonlySet<string> | null, clearAll: boolean) => void
  scope?: ReadonlySet<string>
  party?: boolean
  count: number
}) {
  const bar = useRef<HTMLDivElement>(null)
  function resetScroll() {
    const scroller = party
      ? bar.current?.parentElement?.querySelector('.pp-list')
      : bar.current?.closest('.menu-content')
    scroller?.scrollTo(0, 0)
  }
  return (
    <div className="cs-bar" ref={bar}>
      <div className="pp-order">
        {[party ? STAGE.orderRecommend : SEARCH.order, STAGE.orderLevel].map((label, i) => {
          const active = level === (i === 1)
          return (
            <button
              key={label.text}
              type="button"
              aria-pressed={active}
              className={`pp-order-btn ${active ? 'pp-order-on' : ''}`}
              onClick={() => {
                onLevel(i === 1)
                resetScroll()
              }}
            >
              {active ? '✓ ' : null}
              <Ruby text={say(label)} mode={mode} />
            </button>
          )
        })}
      </div>
      <CompanionSearch
        mode={mode}
        ctx={ctx}
        items={items}
        scope={scope}
        onChange={(ids, clearAll) => {
          onChange(ids, clearAll)
          resetScroll()
        }}
      />

      {count !== items.length && (
        <span className="cs-count" aria-live="polite">
          <Ruby mode={mode} text={say(COMPANIONS.count, { n: count })} />
        </span>
      )}
    </div>
  )
}
