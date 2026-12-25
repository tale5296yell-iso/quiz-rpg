// お父さんの手紙の一覧（M22 の D5）。地図の下の［手紙］から開く。受け取った手紙は封筒で並べ、
// 次の1通だけ「？」の封筒（全部の数は見せない。てっぺんまで続くことを匂わせない）。

import { useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import { say } from '../text/entry.ts'
import { COMMON } from '../text/screens.ts'
import { STORY_CHAPTERS, STORY_LABEL } from '../text/story.ts'
import { CmdButton } from '../ui/components/CmdButton.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { INPUT_GUARD_MS } from '../ui/effects/playback.ts'
import { useDialogBack } from '../ui/effects/useDeviceBack.ts'
import { useInputGuard } from '../ui/effects/useInputGuard.ts'
import type { LetterBookProps } from '../ui/story/types.ts'
import { castleLetter } from './castleScript.ts'
import { LetterPaper } from './LetterPaper.tsx'

export function LetterBook({ letters, more, ctx, mode, guard, onRead, onClose }: LetterBookProps) {
  const [open, setOpen] = useState<string | null>(null)
  // 手紙の［読んだよ］と一覧の［閉じる］は同じ場所にあるので、連打で一覧まで閉じないように
  const stepGuard = useInputGuard(open ?? 'list', false, INPUT_GUARD_MS)
  const letter =
    open === null ? undefined : open === 'castle' ? castleLetter : STORY_CHAPTERS[open]?.letter
  useDialogBack(open === null ? onClose : () => setOpen(null))
  const areaName = (id: string) => ctx.index.areaById.get(id)?.name ?? ''
  if (open !== null && letter !== undefined)
    return (
      <LetterPaper
        letter={letter}
        mode={mode}
        heading={areaName(open)}
        onClose={stepGuard(
          guard(() => {
            onRead(open)
            setOpen(null)
          }),
          { silent: true },
        )}
      />
    )
  return (
    <div
      className="lt-desk lt-book"
      role="dialog"
      aria-modal="true"
      aria-label={toPlainText(STORY_LABEL.lettersHeading)}
    >
      <h2 className="lt-band ruby-lines">
        <Ruby text={STORY_LABEL.lettersHeading} mode={mode} />
      </h2>
      <ul className="lt-list">
        {letters.map(({ areaId, unread }) => (
          <li key={areaId}>
            <button
              type="button"
              className={`lt-env ${unread ? 'lt-env-new' : ''}`}
              onClick={stepGuard(
                guard(() => setOpen(areaId)),
                { silent: true },
              )}
            >
              <Envelope sealed={unread} />
              <span className="lt-env-text ruby-lines">
                <b>
                  <Ruby text={areaName(areaId)} mode={mode} />
                </b>
                {unread ? (
                  <small>
                    <Ruby text={STORY_LABEL.unread} mode={mode} />
                  </small>
                ) : null}
              </span>
            </button>
          </li>
        ))}
        {more ? (
          <li className="lt-env lt-env-next">
            <Envelope sealed />
            <span className="lt-env-text ruby-lines">
              <b>？</b>
              <small>
                <Ruby text={STORY_LABEL.nextLetter} mode={mode} />
              </small>
            </span>
          </li>
        ) : null}
      </ul>
      <div className="lt-foot">
        <CmdButton variant="primary" wide onClick={stepGuard(onClose, { silent: true })}>
          <Ruby text={say(COMMON.close)} mode={mode} />
        </CmdButton>
      </div>
    </div>
  )
}

/** 封筒。sealed は封をしたまま（赤い封）、読んだ手紙は口が開いて紙がのぞく */
function Envelope({ sealed }: { readonly sealed: boolean }) {
  return (
    <svg className="lt-env-pic" viewBox="0 0 64 48" aria-hidden="true">
      {sealed ? null : (
        <path d="M10 22V4h44v18" fill="#fffaf0" stroke="#8a6a3c" strokeWidth="1.6" />
      )}
      <rect
        x="3"
        y="14"
        width="58"
        height="31"
        rx="2"
        fill="#f0dfb8"
        stroke="#8a6a3c"
        strokeWidth="2"
      />
      {sealed ? (
        <>
          <path d="M4 15 32 34 60 15" fill="#e6cf9c" stroke="#8a6a3c" strokeWidth="2" />
          <circle cx="32" cy="32" r="6.5" fill="#b33a3a" stroke="#7c1f1f" strokeWidth="1.4" />
          <path
            d="m32 28 1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3Z"
            fill="#ffd9a0"
          />
        </>
      ) : (
        <path d="M4 44 26 28h12l22 16" fill="none" stroke="#8a6a3c" strokeWidth="1.6" />
      )}
    </svg>
  )
}
