// 戦闘の演出の重ね（M9 の D5）。cue の種類で出すものを決め、CSS（battleFx.css）が動かす。
// 位置は測らず、重ねる層で決める：画面ぜんたい（ScreenFx）、敵のまわり（MonsterFx）、主人公の欄（StatusFx）。
// cue ごとに key を変えて、同じ演出が続いても始めから動くようにする。

import type { CSSProperties, ReactNode } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { AttackStyle, DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { Ruby } from '../../components/Ruby.tsx'
import type { Cue } from '../../effects/timeline.ts'

/** 粒（火の粉・光の粒）の数。古い端末で重くしないよう十数個まで（M9 の 8章） */
const PARTICLES = 14

function particles(
  className: string,
  radiusX: number,
  radiusY: number,
  lift = 0,
  delayS = 0,
): ReactNode[] {
  return Array.from({ length: PARTICLES }, (_, k) => {
    const a = (k / PARTICLES) * Math.PI * 2
    // 半分は内側で止めて、広がりに奥行きを出す
    const r = k % 2 === 0 ? 1 : 0.62
    const style = {
      '--dx': `${Math.round(Math.cos(a) * radiusX * r)}px`,
      '--dy': `${Math.round(Math.sin(a) * radiusY * r - lift)}px`,
      '--delay': `${delayS}s`,
    } as CSSProperties
    // biome-ignore lint/suspicious/noArrayIndexKey: 粒の並びは固定
    return <i key={k} className={`bfx-particle ${className}`} style={style} />
  })
}

const delay = (s: number) => ({ '--delay': `${s}s` }) as CSSProperties

/**
 * 仲間の攻撃の演出（M19 の N17。モンスターの特徴に合わせて8種類）。動かすのは transform と opacity だけ。
 * strong（ため の乗った攻撃）なら大きく・数を多く
 */
function styleFx(style: AttackStyle, strong: boolean): ReactNode {
  const big = strong ? ' bfx-st-big' : ''
  switch (style) {
    case 'slash':
      return [38, -36, ...(strong ? [4, 72] : [])].map((rot, i) => (
        <i
          key={rot}
          className={`bfx-slash ${strong ? 'bfx-slash-sp' : ''}`}
          style={{ '--rot': `${rot}deg`, '--delay': `${i * 0.07}s` } as CSSProperties}
        />
      ))
    case 'strike':
      return (
        <>
          <i className={`bfx-st-ring${big}`} />
          {[0, 60, 120, 180, 240, 300].map((rot) => (
            <i key={rot} className="bfx-st-ray" style={{ '--rot': `${rot}deg` } as CSSProperties} />
          ))}
          {particles('bfx-spark', 60, 50, 0, 0.05)}
        </>
      )
    case 'fire':
      return (
        <>
          {[
            { x: -26, at: 0 },
            { x: 22, at: 0.06 },
            { x: 0, at: 0.12 },
          ].map((f) => (
            <i
              key={f.x}
              className={`bfx-st-flame${big}`}
              style={{ '--x': `${f.x}px`, '--delay': `${f.at}s` } as CSSProperties}
            />
          ))}
          {particles('bfx-ember', 70, 80, 30, 0.1)}
        </>
      )
    case 'water':
      return (
        <>
          <i className={`bfx-st-splash${big}`} />
          <i className={`bfx-st-splash${big}`} style={delay(0.12)} />
          {particles('bfx-drop', 80, 60, -10, 0.05)}
        </>
      )
    case 'wind':
      return [-24, 0, 24].map((y, i) => (
        <i
          key={y}
          className={`bfx-st-gust${big}`}
          style={{ '--y': `${y}px`, '--delay': `${i * 0.07}s` } as CSSProperties}
        />
      ))
    case 'leaf':
      return (
        <>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <i
              key={k}
              className={`bfx-st-leaf${big}`}
              style={
                {
                  '--sx': `${k % 2 === 0 ? -110 : 110}px`,
                  '--sy': `${(k - 2.5) * 22}px`,
                  '--rot': `${k * 70}deg`,
                  '--delay': `${k * 0.04}s`,
                } as CSSProperties
              }
            />
          ))}
          {particles('bfx-petal', 60, 50, 0, 0.25)}
        </>
      )
    case 'spark':
      return (
        <>
          <svg className={`bfx-st-bolt${big}`} viewBox="0 0 60 120" aria-hidden="true">
            <polyline points="34,0 18,52 32,52 14,120 46,40 30,40 42,0" />
          </svg>
          {particles('bfx-volt', 70, 60, 0, 0.08)}
        </>
      )
    case 'light':
      return (
        <>
          <i className={`bfx-st-glow${big}`} />
          {particles('bfx-star', 80, 70, 0, 0.06)}
        </>
      )
  }
}

/** 画面ぜんたいの演出（アイリス・フラッシュ・カットイン・帯・赤いふち） */
export function ScreenFx({
  cue,
  cueIndex,
  mode,
}: {
  readonly cue: Cue | null
  readonly cueIndex: number
  readonly mode: DisplayMode
}) {
  if (cue === null) return null
  let body: ReactNode = null
  switch (cue.kind) {
    case 'appear':
      body = <i className="bfx-iris" />
      break
    case 'bossAppear':
      body = (
        <>
          <i className="bfx-dim" />
          <div className="bfx-warn">
            <b>
              <Ruby text={say(BATTLE.bossWarn)} mode={mode} />
            </b>
          </div>
          <i className="bfx-flash" style={{ animationDelay: '1.3s', opacity: 0 }} />
        </>
      )
      break
    case 'weaknessHit':
      body = (
        <div className="bfx-banner bfx-banner-weak">
          <Ruby text={say(BATTLE.weaknessHit)} mode={mode} />
        </div>
      )
      break
    // 仲間の スキル・知恵比べの「まいった！」・仲間に なった（M19）
    case 'skill':
    case 'tutorialGiveUp':
    case 'joined':
      body = <i className="bfx-flash bfx-flash-gold" />
      break
    case 'miyaburu':
      body = <i className="bfx-flash bfx-flash-blue" />
      break
    case 'enemyAttack':
      body = <i className="bfx-red" />
      break
    // ボスの ためる攻撃とたて（M15 の D2）
    case 'enemyStrong':
    case 'sweep':
      body = <i className="bfx-red bfx-red-strong" />
      break
    case 'enemyCharge':
      body = <i className="bfx-charge-dim" />
      break
    case 'shieldBlock':
      body = (
        <i className="bfx-flash bfx-flash-blue" style={{ animationDelay: '0.25s', opacity: 0 }} />
      )
      break
    case 'shieldCast':
    case 'yobinaoshi':
      body = <i className="bfx-flash bfx-flash-blue" />
      break
    case 'attack':
      // ため（2ばい・ほしあげ）の当たった瞬間：白く光る
      body =
        cue.attackKind !== null && cue.attackKind !== 'normal' ? (
          <i className="bfx-flash bfx-flash-hit" />
        ) : null
      break
    case 'playerDefeated':
      body = <i className="bfx-dark" />
      break
    default:
      body = null
  }
  if (body === null) return null
  return (
    <div className="bfx-layer" key={`screen-${cueIndex}`} aria-hidden="true">
      {body}
    </div>
  )
}

/** 敵のまわりの演出（斬り線・火の玉・爆発・ダメージの数・倒れたときの光の粒） */
export function MonsterFx({
  cue,
  cueIndex,
  beaten,
}: {
  readonly cue: Cue | null
  readonly cueIndex: number
  /** とどめの結果表示（倒れた。光の粒を出す） */
  readonly beaten: boolean
}) {
  if (cue === null) {
    return beaten ? (
      <span className="bfx-mon" key="beaten" aria-hidden="true">
        {particles('bfx-spark', 80, 60)}
      </span>
    ) : null
  }
  let body: ReactNode = null
  if (cue.kind === 'attack' || cue.kind === 'attackNext') {
    const kind = cue.attackKind ?? 'normal'
    const amount = cue.amount ?? 0
    const strong = kind !== 'normal'
    body = (
      <>
        {/* ため（2ばい・ほしあげ）の乗った攻撃は、金の衝撃を重ねる */}
        {strong ? (
          <>
            <i className="bfx-sp-impact" />
            <i className="bfx-sp-wave" style={delay(0.3)} />
            <i className="bfx-burst bfx-burst-gold" style={delay(0.3)} />
            {particles('bfx-spark bfx-spark-big', 130, 100, 10, 0.32)}
          </>
        ) : null}
        {styleFx(cue.attackStyle ?? 'strike', strong)}
        <b
          className={`bfx-dmg ${strong ? 'bfx-dmg-big bfx-dmg-sp' : ''}`}
          style={delay(strong ? 0.36 : 0.2)}
        >
          {amount}
        </b>
      </>
    )
  } else if (cue.kind === 'enemyCharge') {
    // 赤い気が外から集まる
    body = (
      <>
        <i className="bfx-charge-aura" />
        {particles('bfx-gather', 110, 90, 0, 0.1)}
      </>
    )
  } else if (cue.kind === 'defeated') {
    body = (
      <>
        <i className="bfx-burst bfx-burst-spark" />
        {particles('bfx-spark', 90, 70)}
      </>
    )
  }
  if (body === null) return null
  return (
    <span className="bfx-mon" key={`mon-${cueIndex}`} aria-hidden="true">
      {body}
    </span>
  )
}

/** いそ の欄の演出（たて・いやしの光・消えた ため。仲間の被弾の数は顔の上に出す） */
export function StatusFx({
  cue,
  cueIndex,
}: {
  readonly cue: Cue | null
  readonly cueIndex: number
}) {
  if (cue === null) return null
  let body: ReactNode = null
  if (cue.kind === 'shieldCast') {
    body = <i className="bfx-shield" />
  } else if (cue.kind === 'shieldBlock') {
    // 敵が前に出た後に たてが光り、ダメージの数の代わりに「ふせいだ！」
    body = (
      <>
        <i className="bfx-shield bfx-shield-block" />
        <b className="bfx-dmg bfx-dmg-block" style={delay(0.3)}>
          {toPlainText(say(BATTLE.blocked))}
        </b>
      </>
    )
  } else if (cue.kind === 'heal' && cue.amount !== null) {
    body = (
      <>
        {Array.from({ length: 10 }, (_, k) => (
          <i
            // biome-ignore lint/suspicious/noArrayIndexKey: 粒の並びは固定
            key={k}
            className="bfx-heal"
            style={{ left: `${10 + k * 8}%`, '--delay': `${k * 0.05}s` } as CSSProperties}
          />
        ))}
        <b className="bfx-dmg bfx-dmg-heal">+{cue.amount}</b>
      </>
    )
  } else if (cue.kind === 'preparedLost') {
    body = <i className="bfx-fizzle" />
  }
  if (body === null) return null
  return (
    <span className="bfx-me" key={`me-${cueIndex}`} aria-hidden="true">
      {body}
    </span>
  )
}
