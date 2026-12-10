// 戦闘の演出の重ね（M9 の D5）。cue の種類で出すものを決め、CSS（battleFx.css）が動かす。
// 位置は測らず、重ねる層で決める：画面ぜんたい（ScreenFx）、敵のまわり（MonsterFx）、主人公の欄（StatusFx）。
// cue ごとに key を変えて、同じ演出が続いても始めから動くようにする。

import type { CSSProperties, ReactNode } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { DisplayMode } from '../../../game/types.ts'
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
    case 'special':
      body = <SpecialCutin />
      break
    case 'weaknessHit':
      body = (
        <div className="bfx-banner bfx-banner-weak">
          <Ruby text={say(BATTLE.weaknessHit)} mode={mode} />
        </div>
      )
      break
    case 'specialPrepared':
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
      // ひっさつ の当たった瞬間：白く光る
      body = cue.attackKind === 'special' ? <i className="bfx-flash bfx-flash-hit" /> : null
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

/**
 * ひっさつわざ のカットイン（ユーザーの指摘で派手に、2026-12-09）：
 * 暗転 → 後ろで光の筋が回る → 赤と金の帯が斜めに走り込む（速さの線・光が横切る）→
 * 文字が1字ずつ叩きつけられる → 金の粒が散る → 帯が抜けて金の光
 */
function SpecialCutin() {
  // 文字はひらがなだけ（ふりがなはない）。1字ずつ時間をずらして出す
  const chars = Array.from(toPlainText(say(BATTLE.cutin)))
  return (
    <>
      <i className="bfx-sp-dim" />
      <div className="bfx-sp">
        <i className="bfx-sp-rays" />
        <i className="bfx-sp-stripe bfx-sp-stripe-top" />
        <div className="bfx-sp-band">
          <i className="bfx-sp-lines" />
          <i className="bfx-sp-shine" />
        </div>
        <i className="bfx-sp-stripe bfx-sp-stripe-bottom" />
        <b className="bfx-sp-text" aria-hidden="true">
          {chars.map((c, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: 文字の並びは固定
              key={i}
              style={{ '--i': i } as CSSProperties}
            >
              {c}
            </span>
          ))}
        </b>
        <span className="bfx-sp-sparks">
          {particles('bfx-spark bfx-spark-big', 170, 90, 0, 0.55)}
        </span>
      </div>
      <i className="bfx-flash bfx-flash-gold bfx-sp-flash" />
    </>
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
  if (cue.kind === 'hinotamaHit') {
    body = (
      <>
        <i className="bfx-fireball" />
        <i className="bfx-fireball bfx-fireball-trail" style={delay(0.05)} />
        <i className="bfx-fireball bfx-fireball-trail" style={delay(0.1)} />
      </>
    )
  } else if (cue.kind === 'attack') {
    const kind = cue.attackKind ?? 'normal'
    const amount = cue.amount ?? 0
    if (kind === 'hinotama') {
      body = (
        <>
          <i className="bfx-burst bfx-burst-fire" />
          {particles('bfx-ember', 90, 70, 20)}
          <b className="bfx-dmg bfx-dmg-big bfx-dmg-fire">{amount}</b>
        </>
      )
    } else {
      const special = kind === 'special'
      // ひっさつ は金の太い斬り線を5本、交差させて重ねる
      const slashes = special
        ? [
            { rot: 38, at: 0 },
            { rot: -36, at: 0.06 },
            { rot: 4, at: 0.12 },
            { rot: 72, at: 0.18 },
            { rot: -70, at: 0.24 },
          ]
        : [
            { rot: 38, at: 0 },
            { rot: -36, at: 0.08 },
          ]
      body = (
        <>
          {special ? (
            <>
              <i className="bfx-sp-impact" />
              <i className="bfx-sp-wave" style={delay(0.3)} />
              <i className="bfx-sp-wave" style={delay(0.44)} />
              <i className="bfx-burst bfx-burst-gold" style={delay(0.3)} />
              {particles('bfx-spark bfx-spark-big', 130, 100, 10, 0.32)}
            </>
          ) : null}
          {slashes.map((s) => (
            <i
              key={s.rot}
              className={`bfx-slash ${special ? 'bfx-slash-sp' : ''}`}
              style={{ '--rot': `${s.rot}deg`, '--delay': `${s.at}s` } as CSSProperties}
            />
          ))}
          <b
            className={`bfx-dmg ${special ? 'bfx-dmg-big bfx-dmg-sp' : ''}`}
            style={delay(special ? 0.36 : 0.15)}
          >
            {amount}
          </b>
        </>
      )
    }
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

/** 主人公の欄の演出（被弾の数・いやしの光・ため の輪・消えた ため） */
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
  } else if ((cue.kind === 'enemyAttack' || cue.kind === 'enemyStrong') && cue.amount !== null) {
    body = (
      <b className="bfx-dmg bfx-dmg-me" style={delay(0.3)}>
        {cue.amount}
      </b>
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
  } else if (cue.kind === 'hinotamaCast') {
    body = <i className="bfx-ring" />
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
