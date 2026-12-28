// 仲間の詳しい窓（M20 の D8）：大きな絵・Lv と最大HP・次の Lv まで・とくい・スキル・仲よし。
// 仲間の一覧で押したときと、顔ぶれを選ぶ窓で長押ししたとき（いその指摘 2026-12-12）に開く。

import { useEffect, useRef, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { ART_URLS } from '../../data/load.ts'
import type { ArtCatalog } from '../../data/schema.ts'
import type { DisplayMode } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { catchphraseOf } from '../../text/companions.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { COMMON, COMPANIONS, OUTCOME } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { GenreIcon, Icon } from '../components/Icon.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import { backdropUrl, battleBackdrop } from '../view/artView.ts'
import '../theme/companionDetail.css'
import type { BondEffect, CompanionCard } from '../view/companionsView.ts'

const TABS = [
  ['skill', BATTLE.skillHead],
  ['talent', BATTLE.favorite],
  ['bond', COMPANIONS.bondHead],
] as const

export function CompanionDetail({
  card,
  catalog,
  mode,
  onClose,
  className = '',
}: {
  readonly card: CompanionCard
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly onClose: () => void
  /** 重ねる場所に合わせた外側の class（選ぶ窓の上に開くときなど） */
  readonly className?: string
}) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('skill')
  const [zoom, setZoom] = useState(false)
  const scroll = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    if (!scroll.current || !end.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setMore(!entry.isIntersecting)
      },
      { root: scroll.current },
    )
    observer.observe(end.current)
    return () => observer.disconnect()
  }, [])
  const close = zoom ? () => setZoom(false) : onClose
  useDialogBack(close)
  const backdrop = battleBackdrop(card.area, false, catalog)
  const background = backdropUrl(backdrop.name, ART_URLS)
  /** 口ぐせ（K10。得意の手がかり） */
  const quote = catchphraseOf(card.monster.baseId)
  const genre = say(GENRE_TEXT[card.monster.favorite].name)
  return (
    <div className={`sheetm-wrap zk-detail-wrap ${className}`}>
      <button
        type="button"
        className="sheetm-back"
        aria-hidden="true"
        tabIndex={-1}
        onClick={close}
      />
      <Window className="sheetm zk-detail cp-detail" role="dialog" ariaModal>
        <div className="cp-scroll" data-zoom={zoom} ref={scroll}>
          <button
            type="button"
            className="cp-portrait"
            aria-expanded={zoom}
            aria-label={toPlainText(say(zoom ? COMMON.back : COMPANIONS.enlarge))}
            onClick={() => setZoom(!zoom)}
          >
            {background && (
              <span
                aria-hidden="true"
                className="cp-scene"
                style={{
                  backgroundImage: `url("${background}")`,
                  backgroundPositionY: `${backdrop.focusY * 100}%`,
                }}
              />
            )}
            <span className="zk-detail-art">
              <MonsterArt
                art={card.monster.art}
                catalog={catalog}
                label={toPlainText(card.monster.name)}
              />
            </span>
            <span className="cp-glass" aria-hidden="true">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6 M7 10h6" />
                {!zoom && <path d="M10 7v6" />}
              </svg>
            </span>
          </button>
          <header className="cp-name">
            <h2 className="sheetm-title ruby-lines">
              <Ruby text={card.monster.name} mode={mode} />
              <small className="cp-lv">
                <Ruby text={say(BATTLE.level, { n: card.level })} mode={mode} />
              </small>
              {card.inParty ? (
                <span className="zk-boss-tag zk-mate-tag">
                  <Ruby text={say(COMPANIONS.inParty)} mode={mode} />
                </span>
              ) : null}
            </h2>
            {quote !== null ? (
              <p className="cp-quote ruby-flow">
                <Ruby text={say(quote)} mode={mode} />
              </p>
            ) : null}
          </header>
          {!zoom && (
            <>
              <div className="cp-numbers">
                <div className="cp-values">
                  <p className="ruby-lines cp-attack">
                    <Icon name="power" />
                    <Ruby text={say(BATTLE.attackRate, { rate: card.attackRate })} mode={mode} />
                  </p>
                  <p className="ruby-lines">
                    <Icon name="mate" />
                    <Ruby
                      text={
                        card.currentHp < card.maxHp
                          ? say(COMMON.hp, { hp: card.currentHp, maxHp: card.maxHp })
                          : say(COMPANIONS.maxHp, { n: card.maxHp })
                      }
                      mode={mode}
                    />
                    {card.maxHpBonus > 0 ? (
                      <span className="cp-hp-bonus">
                        <Ruby
                          text={say(COMPANIONS.maxHpBonus, { n: card.maxHpBonus })}
                          mode={mode}
                        />
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className="cp-growth">
                  <span aria-hidden="true">
                    <i style={{ width: `${card.progress * 100}%` }} />
                  </span>
                  <p className="ruby-lines">
                    <Ruby
                      text={
                        card.toNext === null
                          ? say(OUTCOME.maxLevelShort)
                          : say(OUTCOME.nextLevel, { exp: card.toNext })
                      }
                      mode={mode}
                    />
                  </p>
                </div>
              </div>
              <div className="cp-switch">
                {TABS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={tab === id}
                    onClick={() => setTab(id)}
                  >
                    <Ruby text={say(label)} mode={mode} />
                  </button>
                ))}
              </div>
              {tab === 'skill' && (
                <section className="cp-skills">
                  <div className="cp-skill-head">
                    <h3>
                      <Icon name="spell" />
                      <Ruby text={card.skillName} mode={mode} />
                    </h3>
                    {card.skillEvery !== null && (
                      <p className="cp-ready ruby-lines">
                        <Icon name="clock" />
                        <Ruby
                          text={say(COMPANIONS.skillEvery, { n: card.skillEvery })}
                          mode={mode}
                        />
                      </p>
                    )}
                  </div>
                  <p className="cp-note ruby-lines">
                    <Ruby text={card.skillNote} mode={mode} />
                  </p>
                  {card.skillRule && (
                    <p className="cp-rule ruby-lines">
                      <Ruby text={card.skillRule} mode={mode} />
                    </p>
                  )}
                  <p className="cp-evolution ruby-lines" data-evolved={card.evolved}>
                    <strong>
                      <Ruby
                        text={say(card.evolved ? COMPANIONS.didEvolve : COMPANIONS.willEvolve, {
                          n: card.evolutionLevel,
                        })}
                        mode={mode}
                      />
                    </strong>
                    <span>
                      <Ruby text={card.skillGrowth} mode={mode} />
                    </span>
                  </p>
                </section>
              )}
              {tab === 'talent' && (
                <section className="cp-talent">
                  <h3>
                    <GenreIcon genre={card.monster.favorite} />
                    <Ruby text={genre} mode={mode} />
                  </h3>
                  <p className="cp-note ruby-lines">
                    <Ruby
                      text={say(COMPANIONS.talent, { genre, monster: card.monster.name })}
                      mode={mode}
                    />
                  </p>
                </section>
              )}
              {tab === 'bond' && (
                <section className="cp-friendship">
                  <h3>
                    <Ruby text={say(COMPANIONS.bondHead)} mode={mode} />
                    <span className="cp-bond-stars" aria-label={`★${card.bond}`} role="img">
                      {[1, 2, 3].map((i) => (
                        <span key={i} className={i <= card.bond ? 'cp-star-on' : 'cp-star-off'}>
                          {i <= card.bond ? '★' : '☆'}
                        </span>
                      ))}
                    </span>
                  </h3>
                  <p className="cp-bond-about ruby-lines">
                    <Ruby text={say(COMPANIONS.bondAbout)} mode={mode} />
                  </p>
                  <ol className="cp-bond-steps">
                    {card.bondSteps.map((step) => (
                      <li key={step.star} className={step.reached ? 'cp-step-on' : 'cp-step-off'}>
                        <b className="cp-step-star">★{step.star}</b>
                        <span className="cp-step-text ruby-lines">
                          <Ruby text={bondEffectText(step.effect)} mode={mode} />
                        </span>
                        <span className="cp-step-state ruby-lines">
                          <Ruby
                            text={
                              step.left === null
                                ? say(COMPANIONS.bondReached)
                                : say(COMPANIONS.bondLeft, { n: step.left })
                            }
                            mode={mode}
                          />
                        </span>
                      </li>
                    ))}
                  </ol>
                  {card.bond >= 3 ? (
                    <p className="cp-bond-after ruby-lines">
                      <Ruby text={say(COMPANIONS.bondAfter, { n: card.star3Shards })} mode={mode} />
                    </p>
                  ) : null}
                </section>
              )}
            </>
          )}
          <div ref={end} aria-hidden="true" className="cp-scroll-end" />
        </div>
        {more && (
          <span className="cp-scroll-hint" aria-hidden="true">
            ▼
          </span>
        )}
        <CmdButton wide onClick={close}>
          <Ruby text={say(zoom ? COMMON.back : COMMON.close)} mode={mode} />
        </CmdButton>
      </Window>
    </div>
  )
}

/** 仲よしの段の効き目の文（M20 の D4） */
function bondEffectText(effect: BondEffect): string {
  switch (effect.kind) {
    case 'joined':
      return say(COMPANIONS.bondJoined)
    case 'cooldown':
      return say(COMPANIONS.bondCooldown, { from: effect.from, to: effect.to })
    case 'maxHp':
      return say(COMPANIONS.bondMaxHp, { n: effect.percent })
    case 'shards':
      return say(COMPANIONS.bondShards, { n: effect.amount })
    case 'expRate':
      return say(COMPANIONS.bondExpRate, { n: effect.amount })
    case 'star3':
      return say(COMPANIONS.bondStar3, { n: effect.percent })
  }
}
