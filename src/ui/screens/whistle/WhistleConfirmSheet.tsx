// 笛を吹く前の確かめの窓（いその指摘 2026-12-12：［呼び笛］を押すとすぐ吹けて、誤タップが怖い）。
// 画面のまん中に出す（［呼び笛］は右下なので、続けて2回押しても［吹く！］には当たらない）。
// 中身：笛の絵・「呼び笛を 吹く？」・使う かけらと前→後・来るかも しれない子の顔・［やめる］［吹く！］。
// 判断は whistleConfirmView（純粋関数）。

import { useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { WHISTLE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Icon } from '../../components/Icon.tsx'
import { MonsterFace } from '../../components/MonsterFace.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import type { StoryUi } from '../../story/types.ts'
import { starRatio, type WhistleConfirm } from '../../view/whistleView.ts'
import { WhistleIcon } from './WhistleIcon.tsx'

export function WhistleConfirmSheet({
  view,
  catalog,
  mode,
  story,
  onCancel,
  onGo,
}: {
  readonly view: WhistleConfirm
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly story: StoryUi | null
  readonly onCancel: () => void
  readonly onGo: () => void
}) {
  const [details, setDetails] = useState(false)
  const back = () => setDetails(false)
  useDialogBack(details ? back : onCancel)
  if (details) {
    return (
      <div className="qmodal wh-confirm">
        <button
          type="button"
          className="wh-confirm-back"
          aria-hidden="true"
          tabIndex={-1}
          onClick={back}
        />
        <Window className="qmodal-win wh-odds" role="dialog" ariaModal>
          <header>
            <WhistleIcon />
            <h2 className="ruby-lines">
              <Ruby text={say(WHISTLE.oddsTitle)} mode={mode} />
            </h2>
            <span className="ruby-lines">
              <Ruby text={view.areaName} mode={mode} />
            </span>
          </header>
          <div className="wh-odds-summary">
            <div className="ruby-lines">
              <Ruby text={say(WHISTLE.oddsNew)} mode={mode} />
              <strong>{view.nextNew}</strong>
            </div>
            <p className="ruby-lines">
              <Icon name="crown" />
              <Ruby
                text={
                  view.bossIn === null
                    ? say(WHISTLE.oddsLocked)
                    : view.bossIn === 1
                      ? say(WHISTLE.oddsSure)
                      : say(WHISTLE.oddsUntil, { n: view.bossIn })
                }
                mode={mode}
              />
            </p>
          </div>
          <div className="wh-odds-list">
            {[true, false].map((fresh) => {
              const rows = view.chances.filter((c) => (c.bond === 0) === fresh)
              if (!rows.length) return null
              return (
                <section key={String(fresh)}>
                  <h3 className="ruby-lines">
                    <Ruby text={say(fresh ? WHISTLE.oddsFresh : WHISTLE.oddsOwned)} mode={mode} />
                  </h3>
                  {rows.map(({ monster: m, kind, bond, percent }) => (
                    <div className="wh-odds-row" data-kind={kind} key={m.id}>
                      <span className="wh-confirm-face">
                        <MonsterFace
                          art={m.art}
                          catalog={catalog}
                          label=""
                          className="face-art face-emoji"
                        />
                      </span>
                      <div>
                        <Ruby text={m.name} mode={mode} />
                        {(bond > 0 || kind !== 'zako') && (
                          <small>
                            {kind !== 'zako' && (
                              <b>
                                {kind === 'boss' && <Icon name="crown" />}
                                <Ruby
                                  text={say(kind === 'rare' ? WHISTLE.oddsRare : WHISTLE.oddsBoss)}
                                  mode={mode}
                                />
                              </b>
                            )}
                            {bond > 0 && (
                              <span>
                                {'★'.repeat(bond)}
                                <i>{'☆'.repeat(3 - bond)}</i>
                              </span>
                            )}
                          </small>
                        )}
                      </div>
                      <strong>{percent}</strong>
                    </div>
                  ))}
                </section>
              )
            })}
            <p className="ruby-lines">
              <Ruby text={say(WHISTLE.oddsHint)} mode={mode} />
            </p>
            {view.chances.length > 1 && (
              <p className="ruby-lines">
                <Ruby text={say(WHISTLE.oddsRound)} mode={mode} />
              </p>
            )}
          </div>
          <CmdButton onClick={back}>
            <Ruby text={say(WHISTLE.oddsBack)} mode={mode} />
          </CmdButton>
        </Window>
      </div>
    )
  }
  return (
    <div className="qmodal wh-confirm">
      {/* 窓の外を押したら やめる */}
      <button
        type="button"
        className="wh-confirm-back"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onCancel}
      />
      <Window className="qmodal-win wh-confirm-win" role="dialog" ariaModal>
        <div className="wh-gift-icon">
          {story === null ? (
            <WhistleIcon />
          ) : (
            <story.WhistleStar fill={starRatio(view.from, view.cost)} />
          )}
        </div>
        <h2 className="wh-confirm-title ruby-lines">
          <Ruby text={say(WHISTLE.confirmTitle)} mode={mode} />
        </h2>
        <div className="wh-confirm-cost">
          <p className="ruby-lines">
            <Ruby text={say(WHISTLE.confirmCost, { n: view.cost })} mode={mode} />
          </p>
          <p className="wh-confirm-count">
            <Icon name="shard" />
            <span>{view.from}</span>
            <span>→</span>
            <b>{view.to}</b>
          </p>
        </div>
        {view.faces.length > 0 ? (
          <div className="wh-confirm-who">
            <div className="wh-confirm-faces">
              {view.faces.map((m) => (
                <span key={m.id} className="wh-confirm-face">
                  <MonsterFace
                    art={m.art}
                    catalog={catalog}
                    label={toPlainText(m.name)}
                    className="face-art face-emoji"
                  />
                </span>
              ))}
            </div>
            <button
              className="wh-odds-open ruby-lines"
              type="button"
              onClick={() => setDetails(true)}
            >
              <Ruby text={say(WHISTLE.oddsButton)} mode={mode} />
              <span aria-hidden="true"> ›</span>
            </button>
          </div>
        ) : null}
        <p className="m-0 font-bold text-amber-200 ruby-lines">
          <Ruby text={say(WHISTLE.confirmLevel, { n: view.levelFloor })} mode={mode} />
        </p>
        {view.reserveNew ? (
          <p className="m-0 text-sm ruby-lines">
            <Ruby text={say(WHISTLE.confirmReserve)} mode={mode} />
          </p>
        ) : null}
        <div className="wh-confirm-btns">
          <CmdButton onClick={onCancel}>
            <Ruby text={say(WHISTLE.confirmCancel)} mode={mode} />
          </CmdButton>
          <CmdButton variant="primary" glow onClick={onGo}>
            <Ruby text={say(WHISTLE.confirmGo)} mode={mode} />
          </CmdButton>
        </div>
      </Window>
    </div>
  )
}
