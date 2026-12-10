// ステータスの画面（M10 の C7・D9。ユーザーの要望1）：Lv・HP・MP・経験値と次まで、記録（図鑑・弱点・コンボ）、
// 覚えた呪文と まだの呪文。375×550 でスクロールしないよう、記録は主人公の窓の下の段に置く。
// 判断は statusView（純粋関数）。地図の上の帯のプレイヤーの札から開き、［戻る］で地図へ。

import type { CSSProperties } from 'react'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { COMMON, OUTCOME, STATUS, ZUKAN } from '../../text/screens.ts'
import { Bar } from '../components/Bar.tsx'
import { CmdButton } from '../components/CmdButton.tsx'
import { Emblem, Icon } from '../components/Icon.tsx'
import { Ruby } from '../components/Ruby.tsx'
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
            <span className="st-lv">Lv {v.level}</span>
          </div>
        </div>
        <div className="st-row">
          <span className="st-key">HP</span>
          <Bar value={v.hp} max={v.maxHp} tone="hp" />
          <span className="st-val">
            {v.hp}
            <small>/{v.maxHp}</small>
          </span>
        </div>
        <div className="st-row">
          <span className="st-key">MP</span>
          <Bar value={v.mp} max={v.maxMp} tone="mp" />
          <span className="st-val">
            {v.mp}
            <small>/{v.maxMp}</small>
          </span>
        </div>
        <div className="st-row">
          <span className="st-key">
            <Ruby text={say(STATUS.exp)} mode={mode} />
          </span>
          <span className="st-exp" style={{ '--ratio': v.expRate } as CSSProperties}>
            <i />
          </span>
          <span className="st-val">{v.exp}</span>
        </div>
        <p className="st-next ruby-lines">
          <Ruby
            text={
              v.toNext === null ? say(OUTCOME.maxLevel) : say(OUTCOME.nextLevel, { exp: v.toNext })
            }
            mode={mode}
          />
        </p>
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
      </Window>

      <Window className="st-win">
        <p className="st-sec ruby-lines">
          <Ruby text={say(STATUS.spells)} mode={mode} />
        </p>
        <ul className="st-spells">
          {v.spells.map((s) => (
            <li key={s.id} className={s.learned ? '' : 'st-spell-no'}>
              <span className="st-spell-name">
                {s.learned ? (
                  <>
                    <Icon
                      name={s.id === 'hinotama' ? 'fire' : s.id === 'iyashi' ? 'heal' : 'spell'}
                    />
                    <Ruby text={say(SPELL_TEXT[s.id].name)} mode={mode} />
                  </>
                ) : (
                  <Ruby text={say(STATUS.notYet, { level: s.level })} mode={mode} />
                )}
              </span>
              {s.learned ? (
                <span className="st-mp">MP {ctx.balance.spells[s.id].mpCost}</span>
              ) : (
                <span className="st-mp">？？？</span>
              )}
            </li>
          ))}
        </ul>
      </Window>
    </MenuScreen>
  )
}
