// 仲間の詳しい窓（M20 の D8）：大きな絵・Lv と最大HP・次の Lv まで・とくい・スキル・仲よし。
// 仲間の一覧で押したときと、顔ぶれを選ぶ窓で長押ししたとき（いその指摘 2026-12-12）に開く。

import { toPlainText } from '../../data/furigana.ts'
import type { ArtCatalog } from '../../data/schema.ts'
import type { DisplayMode } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { catchphraseOf } from '../../text/companions.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { COMMON, COMPANIONS, OUTCOME } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { GenreIcon } from '../components/Icon.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import type { BondEffect, CompanionCard } from '../view/companionsView.ts'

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
  useDialogBack(onClose)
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
        onClick={onClose}
      />
      <Window className="sheetm zk-detail cp-detail" role="dialog" ariaModal>
        {/* 中身だけをスクロールする（窓の枠と飾りの角は止めたまま。［閉じる］はいつも下に） */}
        <div className="cp-scroll">
          <div className="zk-detail-art">
            <MonsterArt
              art={card.monster.art}
              catalog={catalog}
              label={toPlainText(card.monster.name)}
            />
          </div>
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
            <p className="cp-quote ruby-lines">
              <Ruby text={say(quote)} mode={mode} />
            </p>
          ) : null}
          {/* HP と次のレベル：同じ箱・同じ字体で縦に並べる（いその指摘、UI レビューの必須1） */}
          <div className="cp-stats">
            <p className="ruby-lines cp-attack">
              <Ruby text={say(BATTLE.attackRate, { rate: card.attackRate })} mode={mode} />
            </p>
            <p className="ruby-lines">
              <Ruby text={say(COMPANIONS.maxHp, { n: card.maxHp })} mode={mode} />
              {card.maxHpBonus > 0 ? (
                <span className="cp-hp-bonus">
                  <Ruby text={say(COMPANIONS.maxHpBonus, { n: card.maxHpBonus })} mode={mode} />
                </span>
              ) : null}
            </p>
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
          <section className="msec">
            <h3 className="msec-head">
              <Ruby text={say(BATTLE.favorite)} mode={mode} />
            </h3>
            <div className="msec-row">
              <span className="face-fav msec-icon">
                <GenreIcon genre={card.monster.favorite} />
              </span>
              <span className="msec-text">
                <b>
                  <Ruby text={genre} mode={mode} />
                </b>
                <small className="ruby-lines">
                  <Ruby text={say(BATTLE.favoriteNote, { genre })} mode={mode} />
                </small>
              </span>
            </div>
          </section>
          <section className="msec">
            <h3 className="msec-head">
              <Ruby text={say(BATTLE.skillHead)} mode={mode} />
            </h3>
            <div className="msec-text">
              <b className="msec-skill">
                <Ruby text={card.skillName} mode={mode} />
              </b>
              <small className="ruby-lines">
                <Ruby text={card.skillNote} mode={mode} />
              </small>
              {card.skillRule ? (
                <small className="ruby-lines skill-rule">
                  <Ruby text={card.skillRule} mode={mode} />
                </small>
              ) : null}
            </div>
            {/* 何回 正解するたびに使えるか（たまり具合ではないので、戦闘の窓のような粒は出さない。いその指摘） */}
            {card.skillEvery !== null ? (
              <p className="msec-ready ruby-lines">
                <Ruby text={say(COMPANIONS.skillEvery, { n: card.skillEvery })} mode={mode} />
              </p>
            ) : null}
          </section>
          <section className="msec">
            <div className="cp-bond-head">
              <h3 className="msec-head">
                <Ruby text={say(COMPANIONS.bondHead)} mode={mode} />
              </h3>
              <p className="cp-bond-stars" role="img" aria-label={`★${card.bond}`}>
                {[1, 2, 3].map((i) => (
                  <span key={i} className={i <= card.bond ? 'cp-star-on' : 'cp-star-off'}>
                    {i <= card.bond ? '★' : '☆'}
                  </span>
                ))}
              </p>
            </div>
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
        </div>
        <CmdButton wide onClick={onClose}>
          <Ruby text={say(COMMON.close)} mode={mode} />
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
