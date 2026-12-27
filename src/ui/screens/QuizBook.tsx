import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type GenreId, PLAYABLE_GENRE_IDS, STARS } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { BOOK } from '../../text/quizBook.ts'
import { STAGE } from '../../text/screens.ts'
import { breakSentences } from '../../text/sentences.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { GenreIcon } from '../components/Icon.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import { quizBook, reviewChoices } from '../view/quizBook.ts'
import { MenuScreen } from './MenuScreen.tsx'
import type { PlayProps } from './shared.ts'
import './quizBook.css'

type Props = Pick<PlayProps, 'ctx' | 'save' | 'guard'>
type Navigation = Pick<Props, 'save' | 'guard'> & { quizzes: boolean; onSwitch: () => void }

export function BookTabs({ save, guard, quizzes, onSwitch }: Navigation) {
  return (
    <div className="qb-tabs">
      {[BOOK.monsters, BOOK.quizzes].map((label, i) => {
        const selected = quizzes === (i === 1)
        return (
          <button
            type="button"
            key={label.text}
            aria-pressed={selected}
            onClick={guard(() => {
              if (!selected) onSwitch()
            })}
          >
            <Ruby text={say(label)} mode={save.profile.display} />
          </button>
        )
      })}
    </div>
  )
}

const PAGE_SIZE = 24
export function QuizBook({
  ctx,
  save,
  guard,
  onBack,
  onSwitch,
}: Props & { onBack: () => void; onSwitch: () => void }) {
  const mode = save.profile.display
  const { genres, total } = useMemo(() => quizBook(save, ctx), [save, ctx])
  const [genre, setGenre] = useState<GenreId | null>(null)
  const [review, setReview] = useState(false)
  const [stars, setStars] = useState(0)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [index, setIndex] = useState<number | null>(null)
  const [answer, setAnswer] = useState(false)
  const list =
    genre === null
      ? []
      : (genres.get(genre) ?? []).filter(
          (e) => (!review || e.correct === 0) && (!stars || e.question.stars === stars),
        )
  const entry = index === null ? undefined : list[index]
  const mascot = ctx.index.monsterById.get('kinokon-forest')
  const panel = useRef<HTMLDivElement>(null)
  const lastRow = useRef<number | null>(null)
  // 戻ったときに見ていた問題が見えるようにする。
  useLayoutEffect(() => {
    const el = panel.current
    if (!el) return
    el.scrollTop = 0
    if (index === null && genre !== null && lastRow.current !== null) {
      el.querySelector<HTMLElement>(`[data-row="${lastRow.current}"]`)?.scrollIntoView({
        block: 'nearest',
      })
      lastRow.current = null
    }
  }, [genre, index])
  function showGenres() {
    lastRow.current = null
    setAnswer(false)
    setIndex(null)
    setGenre(null)
    setLimit(PAGE_SIZE)
    setReview(false)
    setStars(0)
  }
  function back() {
    if (index !== null) {
      lastRow.current = index
      setIndex(null)
      setAnswer(false)
    } else if (genre !== null) showGenres()
    else onBack()
  }
  useDialogBack(genre !== null ? back : null)
  const label = (text: string) => <Ruby text={text} mode={mode} />
  const name = (g: GenreId) => label(say(GENRE_TEXT[g].short ?? GENRE_TEXT[g].name))
  const badge = (correct: number) => (
    <span className={correct ? 'qb-ok' : 'qb-review'}>
      {label(say(correct ? BOOK.correct : BOOK.review, { n: correct }))}
    </span>
  )
  return (
    <MenuScreen
      catalog={ctx.content.art}
      progress={{ areas: ctx.content.areas, save }}
      heading={say(BOOK.heading)}
      mode={mode}
      className="qb-screen"
      cornerLeft={
        entry ? (
          <button type="button" className="menu-corner-btn qb-jump" onClick={guard(showGenres)}>
            <svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
              {[2, 11].flatMap((x) =>
                [2, 11].map((y) => (
                  <rect key={x * 20 + y} x={x} y={y} width="7" height="7" rx="1.6" />
                )),
              )}
            </svg>
            {label(say(BOOK.genres))}
          </button>
        ) : undefined
      }
      corner={
        genre ? (
          <button type="button" className="menu-corner-btn qb-jump" onClick={onBack}>
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            >
              <path d="M2 5 9 3 15 5 22 3V19L15 21 9 19 2 21Z M9 3V19 M15 5V21" />
            </svg>
            {label(say(STAGE.back))}
          </button>
        ) : undefined
      }
      footer={
        <div className="qb-footer">
          <CmdButton
            variant={entry ? 'normal' : 'primary'}
            wide
            onClick={genre === null ? onBack : guard(back)}
          >
            {label(say(entry ? BOOK.list : genre ? BOOK.genres : STAGE.back))}
          </CmdButton>
          {entry && index !== null && index + 1 < list.length ? (
            <CmdButton
              variant="primary"
              go
              onClick={guard(() => {
                setIndex(index + 1)
                setLimit(Math.max(limit, index + 2))
                setAnswer(false)
              })}
            >
              {label(say(BOOK.next))}
            </CmdButton>
          ) : null}
        </div>
      }
    >
      <BookTabs save={save} guard={guard} quizzes onSwitch={onSwitch} />
      <Window className="qb-frame">
        <div className="qb-scroll ruby-lines" ref={panel}>
          {genre === null ? (
            <>
              <div className="qb-count">
                {mascot ? (
                  <span className="qb-mascot">
                    <MonsterArt art={mascot.art} catalog={ctx.content.art} label="" still />
                  </span>
                ) : null}
                <div>
                  <strong>{label(say(BOOK.total, { total }))}</strong>
                  <p>{label(say(total ? BOOK.pick : BOOK.empty))}</p>
                </div>
              </div>
              <div className="qb-grid">
                {PLAYABLE_GENRE_IDS.map((g) => {
                  const n = genres.get(g)?.length ?? 0
                  return (
                    <button
                      type="button"
                      key={g}
                      disabled={n === 0}
                      onClick={guard(() => setGenre(g))}
                    >
                      <GenreIcon genre={g} />
                      <span>
                        {name(g)}
                        <small>{label(say(BOOK.count, { n }))}</small>
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <>
              <div className="qb-heading">
                <GenreIcon genre={genre} />
                <strong>{name(genre)}</strong>
                {entry ? (
                  <span>★ {entry.question.stars}</span>
                ) : (
                  label(say(BOOK.count, { n: list.length }))
                )}
              </div>
              {!entry ? (
                <>
                  <div className="qb-filters">
                    {[false, true].map((only) => (
                      <button
                        type="button"
                        key={String(only)}
                        aria-pressed={review === only}
                        onClick={guard(() => {
                          setReview(only)
                          setLimit(PAGE_SIZE)
                        })}
                      >
                        {label(say(only ? BOOK.review : BOOK.all))}
                      </button>
                    ))}
                    <select
                      aria-label={say(BOOK.filter)}
                      value={stars}
                      onChange={(e) => {
                        setStars(Number(e.target.value))
                        setLimit(PAGE_SIZE)
                      }}
                    >
                      <option value={0}>{say(BOOK.filter)}</option>
                      {STARS.map((s) => (
                        <option value={s} key={s}>
                          ★ {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  {genre === 'sansu' ? <p className="qb-note">{label(say(BOOK.math))}</p> : null}
                  {review ? <p className="qb-note">{label(say(BOOK.hint))}</p> : null}
                  {!list.length ? <p className="qb-note">{label(say(BOOK.none))}</p> : null}
                  {list.slice(0, limit).map((item, i) => (
                    <button
                      type="button"
                      className="qb-row"
                      key={item.question.id}
                      data-row={i}
                      onClick={guard(() => {
                        setIndex(i)
                        setAnswer(false)
                      })}
                    >
                      <span>
                        <b>★ {item.question.stars}</b>
                        {badge(item.correct)}
                      </span>
                      {label(item.question.text)}
                    </button>
                  ))}
                  {limit < list.length ? (
                    <CmdButton wide onClick={guard(() => setLimit(limit + PAGE_SIZE))}>
                      {label(say(BOOK.more))}
                    </CmdButton>
                  ) : null}
                </>
              ) : (
                <section className="qb-detail" key={entry.question.id}>
                  <h2>{label(breakSentences(entry.question.text))}</h2>
                  {answer ? (
                    <div aria-live="polite">
                      <p className="qb-answer">
                        <small>{label(say(BOOK.solution))}</small>
                        {label(entry.question.correct)}
                      </p>
                      <p>{label(breakSentences(entry.question.explanation))}</p>
                    </div>
                  ) : (
                    <>
                      <ul className="qb-choices">
                        {reviewChoices(entry.question).map((choice) => (
                          <li key={choice}>{label(choice)}</li>
                        ))}
                      </ul>
                      <CmdButton
                        variant="primary"
                        wide
                        onClick={guard(() => {
                          setAnswer(true)
                          panel.current?.scrollTo(0, 0)
                        })}
                      >
                        {label(say(BOOK.answer))}
                      </CmdButton>
                    </>
                  )}
                  <dl className="qb-stat">
                    <div>
                      <dt>{label(say(BOOK.shown))}</dt>
                      <dd>{label(say(BOOK.times, { n: entry.shown }))}</dd>
                    </div>
                    <div>
                      <dt>{label(say(BOOK.solved))}</dt>
                      <dd>{label(say(BOOK.times, { n: entry.correct }))}</dd>
                    </div>
                  </dl>
                </section>
              )}
            </>
          )}
        </div>
      </Window>
    </MenuScreen>
  )
}
