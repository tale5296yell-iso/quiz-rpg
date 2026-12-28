import { useLayoutEffect, useRef, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { GameContext } from '../../game/context.ts'
import type { DisplayMode } from '../../game/types.ts'
import {
  SEARCH as S,
  SEARCH_EVOLUTION,
  SEARCH_KINDS,
  SEARCH_ROLES,
} from '../../text/companionSearch.ts'
import { say, type TextEntry } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { COMMON } from '../../text/screens.ts'
import { Ruby } from '../components/Ruby.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import {
  emptyFilter,
  matches,
  type SearchEntry,
  type SearchFilter,
  type SearchItem,
  searchEntries,
} from '../view/companionSearch.ts'
import '../theme/companionSearch.css'

type Props = {
  scope?: ReadonlySet<string>
  items: readonly SearchItem[]
  ctx: GameContext
  mode: DisplayMode
  onChange: (ids: ReadonlySet<string> | null, clearAll: boolean) => void
}
type Choice = 'skill' | 'genre' | 'area' | 'kind' | 'evo'
const unique = (a: string[]) => [...new Set(a)].map((x) => [x, x] as const)
const icons = [
  'M4 20l5-5M4 12l8 8M8 13L17 3l4-1-1 5-9 9',
  'M12 2L3 6v6q1 6 9 10 8-4 9-10V6L12 2v20',
  'M12 21L3 12C-3 5 7 0 12 7 17 0 27 5 21 12Z M9 12h6m-3-3v6',
  'M5 3h14M5 21h14M7 3v4l10 10v4H7v-4L17 7V3M9 7h6',
  'M4 6h14l-3-3m3 3-3 3M20 18H6l3 3m-3-3 3-3M3 10v4m18-4v4',
  'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
]
function filterTags(f: SearchFilter) {
  const tags: { label: string; remove: SearchFilter; query?: boolean }[] = []
  for (const i of f.roles) {
    const role = SEARCH_ROLES[i]
    if (role)
      tags.push({
        label: role[0],
        remove: { ...f, roles: f.roles.filter((r) => r !== i), skill: '' },
      })
  }
  if (f.q) tags.push({ label: f.q, query: true, remove: { ...f, q: '' } })
  const labels: Record<Choice, string> = {
    skill: f.skill === 'heal' ? say(S.heal) : f.skill === 'revive' ? say(S.revive) : f.skill,
    area: f.area,
    genre: f.genre ? say(GENRE_TEXT[f.genre as SearchEntry['genre']].name) : '',
    kind: SEARCH_KINDS[f.kind as keyof typeof SEARCH_KINDS] ?? '',
    evo: SEARCH_EVOLUTION[f.evo as keyof typeof SEARCH_EVOLUTION] ?? '',
  }
  for (const key of Object.keys(labels) as Choice[])
    if (labels[key]) tags.push({ label: labels[key], remove: { ...f, [key]: '' } })
  return tags
}

export default function CompanionSearch({ scope, items, ctx, mode, onChange }: Props) {
  const [filter, setFilter] = useState(emptyFilter)
  const [draft, setDraft] = useState<SearchFilter | null>(null)
  const tags = filterTags(filter)
  const entries = draft ? searchEntries(items, ctx) : []
  const apply = (next: SearchFilter, clearAll = false) => {
    const rows = entries.length ? entries : searchEntries(items, ctx)
    onChange(
      filterTags(next).length
        ? new Set(rows.filter((x) => matches(x, next)).map((x) => x.id))
        : null,
      clearAll,
    )
    setFilter(next)
    setDraft(null)
  }
  return (
    <>
      <button
        className="cs-open"
        type="button"
        aria-haspopup="dialog"
        data-active={tags.length > 0}
        onClick={() => setDraft(filter)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 6h5m4 0h11M2 18h11m4 0h5M11 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0" />
        </svg>
        <Ruby text={say(S.open)} mode={mode} />
        {tags.length > 0 && <strong>{tags.length}</strong>}
      </button>
      {tags.length > 0 && (
        <div className="cs-tags">
          <button type="button" className="cs-clear" onClick={() => apply(emptyFilter(), true)}>
            <Ruby mode={mode} text={say(S.clear)} />
          </button>
          {tags.map(({ label, query, remove }) => (
            <button key={JSON.stringify(remove)} type="button" onClick={() => apply(remove)}>
              {query ? <bdi>{label}</bdi> : <Ruby mode={mode} text={label} />} ×
            </button>
          ))}
        </div>
      )}
      {draft && (
        <SearchDialog
          mode={mode}
          entries={entries}
          scope={scope}
          draft={draft}
          update={setDraft}
          apply={apply}
          close={() => setDraft(null)}
        />
      )}
    </>
  )
}

function SearchDialog({
  entries,
  scope,
  mode,
  draft,
  update,
  apply,
  close,
}: {
  scope?: ReadonlySet<string>
  entries: SearchEntry[]
  mode: DisplayMode
  draft: SearchFilter
  update: (f: SearchFilter) => void
  apply: (f: SearchFilter) => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useDialogBack(close)
  useLayoutEffect(() => {
    const el = dialog.current
    el?.showModal()
    return () => el?.close()
  }, [])
  const count = (patch: Partial<SearchFilter>) => {
    const f = { ...draft, ...patch }
    return entries.filter((e) => (!scope || scope.has(e.id)) && matches(e, f)).length
  }
  const n = count({})
  const roles = draft.roles
  const role = roles.length === 1 ? roles[0] : undefined
  const ruby = (label: TextEntry) => <Ruby text={say(label)} mode={mode} />
  const select = (
    field: Choice,
    label: TextEntry,
    options: readonly (readonly [string, string])[],
  ) => (
    <label>
      {ruby(label)}
      <select
        data-field={field}
        value={draft[field]}
        onChange={(e) => update({ ...draft, [field]: e.currentTarget.value })}
      >
        <option value="">{toPlainText(say(S.all))}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {toPlainText(text)}
          </option>
        ))}
      </select>
    </label>
  )
  const submit = () => {
    if (n) apply({ ...draft, q: draft.q.trim() })
  }
  return (
    <dialog
      className="cs-dialog"
      aria-labelledby="cs-title"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <header>
        <h2 id="cs-title">{ruby(S.title)}</h2>
        <button type="button" aria-label={toPlainText(say(COMMON.close))} onClick={close}>
          ×
        </button>
      </header>
      <div className="cs-body">
        <label className="cs-query">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          <input
            type="search"
            aria-label={toPlainText(say(S.query))}
            placeholder={toPlainText(say(S.query))}
            value={draft.q}
            maxLength={40}
            enterKeyHint="search"
            onChange={(e) => update({ ...draft, q: e.currentTarget.value })}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                !e.nativeEvent.isComposing &&
                e.nativeEvent.keyCode !== 229
              ) {
                e.preventDefault()
                submit()
              }
            }}
          />
        </label>
        <div className="cs-line">
          <h3>{ruby(S.role)}</h3>
          <small>{ruby(S.any)}</small>
        </div>
        <div className="cs-pair">
          {SEARCH_ROLES.map(([name, hint], i) => {
            const on = roles.includes(i)
            return (
              <button
                key={name}
                type="button"
                className="cs-cat"
                aria-pressed={on}
                data-role={i}
                onClick={() =>
                  update({
                    ...draft,
                    roles: on ? roles.filter((r) => r !== i) : [...roles, i],
                    skill: '',
                  })
                }
              >
                <span className="cs-seal">
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d={icons[i]} />
                  </svg>
                </span>
                <span>
                  <Ruby mode={mode} text={name} />
                  <small>
                    <Ruby mode={mode} text={hint} />
                  </small>
                </span>
                <span className="cs-num">{on ? '✓' : count({ roles: [i], skill: '' })}</span>
              </button>
            )
          })}
        </div>
        {role !== undefined && (
          <div className="cs-exact">
            {role === 2 ? (
              <>
                <h3>{ruby(S.exact)}</h3>
                <div className="cs-pair">
                  {(['heal', 'revive'] as const).map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      data-skill={skill}
                      aria-pressed={draft.skill === skill}
                      onClick={() =>
                        update({ ...draft, skill: skill === draft.skill ? '' : skill })
                      }
                    >
                      {draft.skill === skill ? '✓ ' : null}
                      {ruby(S[skill])} {count({ skill })}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              select(
                'skill',
                S.exact,
                unique(entries.filter((e) => e.roles.includes(role)).map((e) => e.skill)),
              )
            )}
          </div>
        )}
        <div className="cs-pair cs-fields">
          {select(
            'genre',
            S.genre,
            [...new Set(entries.map((e) => e.genre))].map((g) => [g, say(GENRE_TEXT[g].name)]),
          )}
          {select('area', S.area, unique(entries.map((e) => e.area)))}
        </div>
        <details open={!!(draft.evo || draft.kind)}>
          <summary>{ruby(S.more)}</summary>
          <div className="cs-pair">
            {select('kind', S.kind, Object.entries(SEARCH_KINDS))}
            {select('evo', S.evo, Object.entries(SEARCH_EVOLUTION))}
          </div>
        </details>
      </div>
      <footer>
        <button type="button" className="cs-reset" onClick={() => update(emptyFilter())}>
          {ruby(S.reset)}
        </button>
        <button
          className="cs-apply"
          type="button"
          onClick={submit}
          disabled={!n}
          aria-live="polite"
        >
          {n ? <Ruby text={say(S.apply, { n })} mode={mode} /> : ruby(S.hint)}
        </button>
      </footer>
    </dialog>
  )
}
