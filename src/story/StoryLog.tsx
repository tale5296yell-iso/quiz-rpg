import { useId, useLayoutEffect, useRef, useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import type { DisplayMode } from '../game/types.ts'
import { STORY_LOG } from '../text/storyLog.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import { Window } from '../ui/components/Window.tsx'
import { useDialogBack } from '../ui/effects/useDeviceBack.ts'
import { type LogEntry, logAt } from './logEntries.ts'
import './storyLog.css'

/** 場面の間だけ保持する。ボタンを押した時点の文を固定し、背後の文字送りには追随しない。 */
export function useStoryLog(index: number, mode: DisplayMode) {
  const history = useRef(new Map<number, LogEntry>())
  const [entries, setEntries] = useState<ReturnType<typeof logAt> | null>(null)
  function remember(line: LogEntry | null) {
    if (line?.text) history.current.set(index, line)
  }
  function button(current: () => LogEntry | null, disabled = false) {
    return (
      <button
        type="button"
        className="st-log-button"
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={() => setEntries(logAt(history.current, index, current()))}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        >
          <path d="M2 3Q6 2 10 5Q14 2 18 3V16Q14 15 10 18Q6 15 2 16ZM10 5V18" />
        </svg>
        {STORY_LOG.open}
      </button>
    )
  }
  const dialog = entries && (
    <LogDialog mode={mode} entries={entries} onClose={() => setEntries(null)} />
  )
  return { remember, button, dialog, open: entries !== null }
}

function LogDialog({
  mode,
  entries,
  onClose,
}: {
  readonly mode: DisplayMode
  readonly entries: ReturnType<typeof logAt>
  readonly onClose: () => void
}) {
  const heading = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLOListElement>(null)
  useDialogBack(onClose)
  useLayoutEffect(() => {
    const node = dialog.current
    node?.showModal()
    const list = body.current
    if (list) list.scrollTop = list.scrollHeight
    return () => node?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="qmodal st-log"
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <Window className="qmodal-win">
        <div className="qmodal-headbar">
          <h2 id={heading} className="qmodal-title ruby-lines">
            <Ruby text={STORY_LOG.title} mode={mode} />
          </h2>
          <button
            type="button"
            className="qmodal-x"
            aria-label={toPlainText(STORY_LOG.close)}
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        {entries.length === 0 ? (
          <p className="ruby-lines">
            <Ruby text={STORY_LOG.empty} mode={mode} />
          </p>
        ) : (
          <ol ref={body} className="st-log-list ruby-lines">
            {entries.map(({ at, speaker, text }) => (
              <li key={at}>
                {speaker && (
                  <strong>
                    <Ruby text={speaker} mode={mode} />
                  </strong>
                )}
                <Ruby text={text} mode={mode} />
              </li>
            ))}
          </ol>
        )}
      </Window>
    </dialog>
  )
}
