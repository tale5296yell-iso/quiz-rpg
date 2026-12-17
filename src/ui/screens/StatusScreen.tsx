// ステータスの画面（M10 の C7・D9。ユーザーの要望1、M19 の D12）：いそ の名前と記録（図鑑・弱点・コンボ）、
// いそ の スキル（覚えたもの・まだのもの）、仲間ごとの欄（顔・得意・名前・Lv・HP・スキル・次の Lv まで）。
// 判断は statusView（純粋関数）。地図の上の帯のプレイヤーの札から開き、［戻る］で地図へ。

import { toPlainText } from '../../data/furigana.ts'
import { say } from '../../text/entry.ts'
import { companionSkillName, SPELL_TEXT } from '../../text/names.ts'
import { COMMON, OUTCOME, STATUS, ZUKAN } from '../../text/screens.ts'
import { Bar } from '../components/Bar.tsx'
import { CmdButton } from '../components/CmdButton.tsx'
import { Emblem, GenreIcon, Icon } from '../components/Icon.tsx'
import { MonsterFace } from '../components/MonsterFace.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SPELL_ICON, spellCooldownText } from '../components/SpellCard.tsx'
import { Window } from '../components/Window.tsx'
import { statusView } from '../view/statusView.ts'
import { MenuScreen } from './MenuScreen.tsx'
import type { PlayProps } from './shared.ts'

export function StatusScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const v = statusView(save, ctx)
  const back = guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))
  return (
    <MenuScreen
      catalog={ctx.content.art}
      progress={{ areas: ctx.content.areas, save }}
      heading={say(STATUS.heading)}
      mode={mode}
      footer={
        <CmdButton variant="primary" wide onClick={back}>
          <Ruby text={say(COMMON.back)} mode={mode} />
        </CmdButton>
      }
    >
      <Window className="st-win">
        <div className="st-hero">
          <Emblem />
          <div className="st-hero-text">
            <b>{save.profile.name}</b>
          </div>
        </div>
        <div className="st-recs">
          <div>
            <b>
              {v.zukanMet}
              <small>/{v.zukanTotal}</small>
            </b>
            <Ruby text={say(STATUS.zukan)} mode={mode} />
            {v.zukanRare.total > 0 ? (
              <span className="st-rare">
                <Ruby
                  text={say(ZUKAN.rareCount, { met: v.zukanRare.met, total: v.zukanRare.total })}
                  mode={mode}
                />
              </span>
            ) : null}
          </div>
          <div>
            <b>{v.weaknessKnown}</b>
            <Ruby text={say(STATUS.weaknessFound)} mode={mode} />
          </div>
          <div>
            <b>{v.bestCombo}</b>
            <Ruby text={say(STATUS.bestCombo)} mode={mode} />
          </div>
        </div>
        <p className="st-sec ruby-lines">
          <Ruby text={say(STATUS.spells, { name: save.profile.name })} mode={mode} />
        </p>
        <ul className="st-spells">
          {v.spells.map((s) => (
            <li key={s.id} className={s.learned ? '' : 'st-spell-no'}>
              <span className="st-spell-name">
                {s.learned ? (
                  <>
                    <Icon name={SPELL_ICON[s.id]} />
                    <Ruby text={say(SPELL_TEXT[s.id].name)} mode={mode} />
                  </>
                ) : (
                  <Ruby text={say(STATUS.notYet, { n: s.clears })} mode={mode} />
                )}
              </span>
              {s.learned ? (
                <span className="st-mp">
                  {SPELL_TEXT[s.id].cooldownNote === undefined ? (
                    <>
                      <Icon name="clock" />
                      {s.cooldown}
                    </>
                  ) : (
                    // 1ステージに1回のスキル（こうたい。M26）は待ちの数の代わりに一言
                    <Ruby text={spellCooldownText(s.id, s.cooldown)} mode={mode} />
                  )}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </Window>

      {v.members.length > 0 ? (
        <Window className="st-win">
          <p className="st-sec ruby-lines">
            <Ruby text={say(STATUS.members)} mode={mode} />
          </p>
          <ul className="st-members">
            {v.members.map((m) => (
              <li key={m.id} className="st-member">
                <span className="st-member-pic">
                  <MonsterFace
                    art={m.monster.art}
                    catalog={ctx.content.art}
                    label={toPlainText(m.monster.name)}
                    className="face-art face-emoji"
                  />
                  <span className="face-fav">
                    <GenreIcon genre={m.monster.favorite} />
                  </span>
                </span>
                <span className="st-member-body">
                  <span className="st-member-head">
                    <b className="ruby-lines">
                      <Ruby text={m.monster.name} mode={mode} />
                    </b>
                    <span className="st-lv">Lv {m.level}</span>
                    {m.inParty ? (
                      <span className="st-party ruby-lines">
                        <Ruby text={say(STATUS.inParty)} mode={mode} />
                      </span>
                    ) : null}
                  </span>
                  <span className="st-row">
                    <span className="st-key">HP</span>
                    <Bar value={m.hp} max={m.maxHp} tone="hp" />
                    <span className="st-val">
                      {m.hp}
                      <small>/{m.maxHp}</small>
                    </span>
                  </span>
                  <span className="st-member-skill ruby-lines">
                    <Ruby
                      text={say(companionSkillName(m.monster.skill, m.evolved, m.tier))}
                      mode={mode}
                    />
                    {'　'}
                    <Ruby
                      text={
                        m.toNext === null
                          ? say(OUTCOME.maxLevel)
                          : say(OUTCOME.nextLevel, { exp: m.toNext })
                      }
                      mode={mode}
                    />
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Window>
      ) : null}
    </MenuScreen>
  )
}
