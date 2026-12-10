// 主人公の欄（M9 の D4・D13）：名前・レベル・HP・MP・ひっさつ のゲージと、［じゅもん］［ひっさつ］。
// コンボの数字は出さない。危険時は HP のバーを赤くし「あぶない！」を添える（色だけにしない）。

import type { ReactNode } from 'react'
import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { COMMON } from '../../../text/screens.ts'
import { Bar } from '../../components/Bar.tsx'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { Cue } from '../../effects/timeline.ts'
import type { BattleView } from '../../view/battleView.ts'
import { StatusFx } from './BattleFx.tsx'

type Props = {
  readonly view: BattleView
  readonly cue: Cue | null
  readonly cueIndex: number
  readonly mode: DisplayMode
  readonly boss: boolean
  readonly spellsGlow: boolean
  readonly specialGlow: boolean
  readonly onSpells: () => void
  readonly onSpecial: () => void
  /** 呪文のシート（開いているとき。欄の上に重ねる） */
  readonly sheet: ReactNode
}

export function StatusWindow({
  view,
  cue,
  cueIndex,
  mode,
  boss,
  spellsGlow,
  specialGlow,
  onSpells,
  onSpecial,
  sheet,
}: Props) {
  const p = view.player
  const playing = cue !== null
  // 再生中は cue の値（ゲージ・レベル・最大値）を出す
  const hp = cue?.hp ?? p.hp
  const mp = cue?.mp ?? p.mp
  const gauge = cue?.gauge ?? view.special.gauge
  const level = cue?.level ?? p.level
  const maxHp = cue?.maxHp ?? p.maxHp
  const maxMp = cue?.maxMp ?? p.maxMp
  const danger = view.danger && !playing
  // まもりのたて（再生中は cue の値。張った cue・防いだ cue に合わせて出し入れする。M15 の D2）
  const shield = cue?.shield ?? view.shield
  const special = view.special
  const button = playing && special.button === 'ready' ? 'off' : special.button
  const specialClass =
    button === 'charged'
      ? 'abtn-charged'
      : button === 'ready' && !special.quiet
        ? 'abtn-ready'
        : button === 'off' || special.quiet
          ? 'abtn-dark'
          : ''
  return (
    <div className="status-wrap">
      {sheet}
      <Window className={`status ${shield ? 'status-shield' : ''}`} boss={boss}>
        <div className="status-left">
          <div className="status-top">
            <span className="status-name">
              {p.name}
              <span className="status-lv">
                <Ruby text={say(COMMON.level, { level })} mode={mode} />
              </span>
            </span>
            {shield ? (
              <span className="status-shield-mark">
                <Icon name="shield" />
                <Ruby text={say(BATTLE.shieldLabel)} mode={mode} />
              </span>
            ) : null}
            {danger ? (
              <span className="status-danger">
                <Ruby text={say(BATTLE.dangerLabel)} mode={mode} />
              </span>
            ) : null}
          </div>
          <div className="status-row">
            <span className="status-num">
              HP {hp}
              <small>/{maxHp}</small>
            </span>
            <Bar value={hp} max={maxHp} tone="hp" danger={danger} />
          </div>
          <div className="status-row">
            <span className="status-num">
              MP {mp}
              <small>/{maxMp}</small>
            </span>
            <Bar value={mp} max={maxMp} tone="mp" />
          </div>
          <div className="status-row">
            <span className="status-label">
              <Ruby text={say(BATTLE.gauge)} mode={mode} />
              <span className="sr-only">
                {gauge}/{special.gaugeMax}
              </span>
            </span>
            <Bar value={gauge} max={special.gaugeMax} tone="special" ticks={special.gaugeMax} />
          </div>
        </div>
        <div className="status-btns">
          <button
            type="button"
            className={`abtn ${spellsGlow ? 'q-glow q-glow-green' : ''}`}
            disabled={playing}
            onClick={onSpells}
          >
            <Icon name="spell" />
            <Ruby text={say(BATTLE.spells)} mode={mode} />
          </button>
          <button
            type="button"
            className={`abtn ${specialClass} ${specialGlow ? 'q-glow' : ''}`}
            disabled={playing}
            aria-disabled={button === 'off' ? true : undefined}
            onClick={onSpecial}
          >
            <Icon name="special" />
            <Ruby
              text={say(button === 'charged' ? BATTLE.specialCharged : BATTLE.specialButton)}
              mode={mode}
            />
          </button>
        </div>
        <StatusFx cue={cue} cueIndex={cueIndex} />
      </Window>
    </div>
  )
}
