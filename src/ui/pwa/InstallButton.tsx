import { useState, useSyncExternalStore } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { say } from '../../text/entry.ts'
import { INSTALL } from '../../text/install.ts'
import { COMMON } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Modal } from '../components/Modal.tsx'
import { Ruby } from '../components/Ruby.tsx'
import type { ScreenProps } from '../screens/shared.ts'
import { installSteps } from '../view/installView.ts'
import { appInstall } from './install.ts'

export function InstallButton({ guard }: Pick<ScreenProps, 'guard'>) {
  const status = useSyncExternalStore(appInstall.subscribe, appInstall.status, () => 'hidden')
  const [open, setOpen] = useState(false)
  if (status === 'hidden') return null

  const steps = installSteps(navigator.userAgent, navigator.maxTouchPoints)
  const ask = () => void appInstall.request(() => setOpen(true))
  const ready = status === 'ready'
  return (
    <>
      <button
        type="button"
        className="menu-corner menu-corner-left flex min-h-14 items-center gap-2 rounded-lg border border-[#d6b370] bg-linear-to-b from-[#244961] to-[#0b1c29] px-3 text-sm font-bold text-[#fff3c0] shadow-md active:scale-95"
        aria-haspopup="dialog"
        disabled={status === 'asking'}
        onClick={guard(ready ? ask : () => setOpen(true))}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 3v12M7 10l5 5 5-5M3 15v5h18v-5" />
        </svg>
        <Ruby text={say(INSTALL.add)} mode="kanji" />
      </button>
      {open && (
        <Modal
          tone="window"
          title={<Ruby text={say(INSTALL.title)} mode="kanji" />}
          onClose={() => setOpen(false)}
          closeAria={toPlainText(say(COMMON.close))}
          closeLabel={<Ruby text={say(COMMON.close)} mode="kanji" />}
        >
          <div className="rounded-lg border border-[#d6b370]/60 bg-black/25 p-3 text-sm leading-relaxed">
            <h3 className="mb-1 font-bold text-[#ffdb80]">
              <Ruby text={say(INSTALL.notice)} mode="kanji" />
            </h3>
            <p>
              <Ruby
                text={say(steps.includes(INSTALL.safari) ? INSTALL.separate : INSTALL.browser)}
                mode="kanji"
              />
            </p>
            <p>
              <Ruby text={say(INSTALL.backup)} mode="kanji" />
            </p>
            <p>
              <Ruby text={say(INSTALL.saved)} mode="kanji" />
            </p>
          </div>
          {ready && (
            <CmdButton wide onClick={guard(ask)}>
              <Ruby text={say(INSTALL.install)} mode="kanji" />
            </CmdButton>
          )}
          <ol className="flex flex-col gap-3 py-1 text-base leading-relaxed">
            {steps.map((step, index) => (
              <li key={step.text} className="flex items-start gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[#d6b370] bg-black/25 font-bold text-[#ffdb80]">
                  {index + 1}
                </span>
                <span>
                  <Ruby text={say(step)} mode="kanji" />
                </span>
              </li>
            ))}
          </ol>
        </Modal>
      )}
    </>
  )
}
