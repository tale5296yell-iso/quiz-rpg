// えらびぼし（いそ の スキル。M27 の D3 の案 D）の選ぶ窓。2段：「どの ジャンルを 替える？」今の候補 →
// 「どの ジャンルに する？」今の候補に無いジャンル。窓の作り（見出し・×・やめる／もどる）は こうたい の窓（KoutaiPicker）と同じ、
// 札はジャンルを選ぶ段の札（CommandGrid）と同じ形（アイコン・名前・弱点・得意・★）。
// 中身（どの段か・何を並べるか）は erabiboshiView が決める。取りやめられる（×・やめる）。2段目は もどる で1段目へ。

import { toPlainText } from '../../../data/furigana.ts'
import type { DisplayMode, GenreId } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { SKILL_BATTLE } from '../../../text/partySkills.ts'
import { COMMON } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { GenreIcon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import type { ErabiboshiChoice, ErabiboshiPickerView } from '../../view/erabiboshiView.ts'
import { FavoriteTag, ShuffleButton } from './CommandGrid.tsx'
import { StarsText } from './MessageWindow.tsx'

type Props = {
  readonly view: ErabiboshiPickerView
  readonly mode: DisplayMode
  /** 1段目で替える枠を選んだ */
  readonly onFrom: (index: number) => void
  /** 2段目で替えた後のジャンルを選んだ（ここで えらびぼし を送る） */
  readonly onTo: (genre: ErabiboshiChoice['genre']) => void
  /** 2段目から1段目へ */
  readonly onBack: () => void
  readonly onClose: () => void
}

function ChoiceButton({
  choice,
  mode,
  picked,
  onClick,
}: {
  readonly choice: ErabiboshiChoice<GenreId | null>
  readonly mode: DisplayMode
  readonly picked?: boolean
  readonly onClick: () => void
}) {
  if (choice.genre === null)
    return (
      <ShuffleButton
        rate={choice.shuffleRate}
        stars={choice.stars}
        mode={mode}
        picked={picked}
        onClick={onClick}
      />
    )
  return (
    <button
      type="button"
      className={`cbtn gbtn ${picked === true ? 'eb-picked' : ''}`}
      aria-pressed={picked === true ? true : undefined}
      onClick={onClick}
    >
      <GenreIcon genre={choice.genre} />
      <span className="gbtn-name">
        <Ruby text={say(GENRE_TEXT[choice.genre].name)} mode={mode} />
        {choice.isWeakness ? (
          <span className="cbtn-tag">
            <Ruby text={say(BATTLE.weakness)} mode={mode} />
          </span>
        ) : null}
        {choice.isFavorite ? <FavoriteTag /> : null}
      </span>
      {choice.stars !== null ? <StarsText stars={choice.stars} /> : null}
      {choice.losesShuffle ? (
        <small className="eb-shuffle-off">
          <Ruby text={say(BATTLE.shuffleOff)} mode={mode} />
        </small>
      ) : null}
    </button>
  )
}

export function ErabiboshiPicker({ view, mode, onFrom, onTo, onBack, onClose }: Props) {
  useDialogBack(view.stage === 'from' ? onClose : onBack)
  const title =
    view.stage === 'from' ? SKILL_BATTLE.erabiboshiFromTitle : SKILL_BATTLE.erabiboshiToTitle
  return (
    <div className="qmodal pp-modal">
      <Window className="qmodal-win pp-win eb-win" role="dialog" ariaModal>
        <div className="qmodal-headbar">
          <h2 className="qmodal-title ruby-lines">
            <Ruby text={say(title)} mode={mode} />
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="qmodal-x"
            aria-label={toPlainText(say(COMMON.close))}
          >
            ✕
          </button>
        </div>
        {view.stage === 'from' ? (
          <div className="cmd eb-grid">
            {view.slots.map((s) => (
              <ChoiceButton key={s.index} choice={s} mode={mode} onClick={() => onFrom(s.index)} />
            ))}
          </div>
        ) : (
          <>
            {/* 1段目で選んだ枠（押すと1段目に戻る）。光らせると「おすすめ」に見えるので、見出しと枠線だけにする */}
            <p className="eb-from-label">
              <Ruby text={say(SKILL_BATTLE.erabiboshiFromLabel)} mode={mode} />
            </p>
            <div className="cmd eb-grid eb-from">
              <ChoiceButton choice={view.from} mode={mode} picked onClick={onBack} />
            </div>
            <div className="cmd eb-grid">
              {view.genres.map((g) => (
                <ChoiceButton key={g.genre} choice={g} mode={mode} onClick={() => onTo(g.genre)} />
              ))}
            </div>
          </>
        )}
        <CmdButton variant="quiet" wide onClick={view.stage === 'from' ? onClose : onBack}>
          <Ruby
            text={say(view.stage === 'from' ? SKILL_BATTLE.koutaiCancel : SKILL_BATTLE.koutaiBack)}
            mode={mode}
          />
        </CmdButton>
      </Window>
    </div>
  )
}
