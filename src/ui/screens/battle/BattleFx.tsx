// 戦闘の演出の重ね（M9 の D5）。cue の種類で出すものを決め、CSS（battleFx.css）が動かす。
// 仲間の技は BattleMagic が描く。ほかは重ねる層で決める：画面ぜんたい（ScreenFx）、敵のまわり（MonsterFx）、主人公の欄（StatusFx）。
// cue ごとに key を変えて、同じ演出が続いても始めから動くようにする。

import { type CSSProperties, type ReactNode, useLayoutEffect, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { Ruby } from '../../components/Ruby.tsx'
import { type AttackSequence, attackTime } from '../../effects/attackSequence.ts'
import { attackVisual } from '../../effects/attackVisual.ts'
import type { Cue } from '../../effects/timeline.ts'
import { BattleMagic } from './BattleMagic.tsx'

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

/** 1本の線に、淡いふち・色・細い光の芯を重ねる。ぼかし用のフィルターは使わない。 */
function streak(d: string, color: string, width: number) {
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} stroke={color} strokeWidth={width * 2} opacity=".28" />
      <path d={d} stroke={color} strokeWidth={width} />
      <path d={d} stroke="#fffdea" strokeWidth={width * 0.36} />
    </g>
  )
}

type Visual = ReturnType<typeof attackVisual>

const star = 'M0 -13 L3 -3 L10 0 L3 3 L0 13 L-3 3 L-10 0 L-3 -3Z'

/** 1匹の絵を中心にした座標。主な光を顔より下に置き、外側に向かって広げる。 */
function impact(style: Visual) {
  switch (style) {
    case 'wind':
      return [-1, 0, 1].map((k) => (
        <g key={k} transform={`rotate(-16) translate(0 ${k * 30}) scale(${1 - k * 0.1} .72)`}>
          <g className="bfx-swirl" style={delay((1 - k) * 0.045)}>
            {streak('M-42 -31 C-168 -13 -95 47 48 19 C137 0 91 -38 4 -34', '#16dba1', 8)}
            <path d="M-107 5 Q-70 59 90 13 Q-33 63 -107 5" fill="#ccffed" />
          </g>
        </g>
      ))
    case 'slash':
      return [-1, 0, 1, 2].map((k) => (
        <g key={k} transform={k === 2 ? 'rotate(36)' : `rotate(-41) translate(0 ${k * 16})`}>
          <g className="bfx-cut" style={delay((k + 1) * 0.036)}>
            <path
              d="M-141 9 Q-62 -20 141 2 Q-39 11 -141 9"
              fill={k === 2 ? '#ed78ff' : '#7798ff'}
            />
            <path d="M-141 9 Q-56 -12 141 2 Q-45 6 -141 9" fill="white" />
          </g>
        </g>
      ))
    case 'strike':
      return (
        <>
          <g className="bfx-expand">
            {Array.from({ length: PARTICLES }, (_, k) => k).map((k) => (
              <g
                key={k}
                transform={`rotate(${(k * 360) / PARTICLES}) scale(1 ${k % 2 === 0 ? 1 : 0.72})`}
              >
                <path d="M0 20 L10 54 L0 111 L-8 50Z" fill="#ff6725" />
                <path d="M0 14 L6 43 L0 94 L-5 47Z" fill="#ffef9a" />
                <path d="M0 15 L3 42 L0 78 L-3 41Z" fill="white" />
              </g>
            ))}
          </g>
          <g className="bfx-expand" style={delay(0.065)}>
            <ellipse cy="23" rx="117" ry="37" fill="none" stroke="#ffd453" strokeWidth="5" />
          </g>
        </>
      )
    case 'fire':
    case 'howl':
      return (
        <>
          {[-3, -2, -1, 0, 1, 2, 3].map((k) => (
            <g
              key={k}
              transform={`translate(${k * 25} 59) rotate(${k * 9}) scale(1 ${(style === 'howl' ? 1.25 : 1) - Math.abs(k) * 0.14})`}
            >
              <g className="bfx-rise" style={delay(Math.abs(k) * 0.03)}>
                <path
                  d="M0 0 C-48 -32 6 -74 -8 -124 C31 -91 8 -57 22 -72 Q38 -22 0 0"
                  fill={style === 'howl' ? '#fa2140' : '#ff550a'}
                />
                <path d="M0 0 Q-31 -31 -3 -90 Q0 -45 16 -58 Q24 -8 0 0" fill="#ffab21" />
                <path d="M0 0 Q-19 -23 1 -52 Q28 -11 0 0" fill="#fff4a2" />
              </g>
            </g>
          ))}
          {style === 'howl' ? (
            <g className="bfx-echo">
              {streak('M-117 -26 Q-50 -152 104 -64', '#ff3045', 5)}
              {streak('M-109 -13 Q-47 -131 96 -53', '#ff790c', 7)}
              {streak('M-101 0 Q-42 -108 88 -42', '#ffc14e', 9)}
              <ellipse cy="14" rx="99" ry="41" stroke="#ffcb71" fill="none" strokeWidth="3" />
              <ellipse cy="14" rx="119" ry="55" stroke="#ff6928" fill="none" strokeWidth="3" />
            </g>
          ) : (
            <g className="bfx-cut" style={delay(0.08)}>
              {streak('M-125 42 Q-29 4 125 0 M-125 0 Q25 7 125 42', '#ff8f00', 6)}
            </g>
          )}
        </>
      )
    case 'water':
      return [-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1) rotate(${side * 13})`}>
          <g className="bfx-swirl" style={delay(side === 1 ? 0.05 : 0)}>
            <path
              d="M-100 -39 C-83 72 75 54 67 -23 C68 -61 29 -69 10 -42 C16 -94 105 -87 102 -12 C99 84 -118 117 -100 -39"
              fill="#007edb"
              opacity=".86"
            />
            {streak('M-100 -39 C-91 74 79 58 73 -21 C71 -53 42 -70 20 -50', '#49e4ff', 9)}
            <path d="M94 0 Q77 64 -45 68" fill="none" stroke="#acefff" strokeWidth="3" />
          </g>
        </g>
      ))
    case 'leaf':
      return [-1, 0, 1].map((k) => (
        <g key={k} transform={`rotate(${k * 58 - 24}) scale(1 .37)`}>
          <g className="bfx-swirl" style={delay((k + 1) * 0.035)}>
            {streak('M-102 0 A102 102 0 1 0 0 -102', k === 0 ? '#ff94b7' : '#a3e649', 7)}
          </g>
        </g>
      ))
    case 'spark':
      return (
        <g className="bfx-bolt">
          {streak(
            'M-77 -104 L-49 -65 -63 -62 -22 -29 -38 -24 1 5 M-22 -29 L-56 -24 -74 -36 M94 -95 L52 -59 76 -53 19 -21 40 -17 1 5 M52 -59 L82 -76 104 -70',
            '#9254ff',
            5,
          )}
          {streak('M25 -121 L-12 -62 13 -68 -18 -28 6 -35 1 5', '#ffcd0d', 10)}
          {streak(
            'M-91 24 L-43 3 -52 21 1 5 51 21 44 3 95 22 M-41 59 L-30 30 -13 37 1 5 26 46 32 32 58 58',
            '#ffe52e',
            4,
          )}
        </g>
      )
    case 'light':
      return (
        <>
          <g className="bfx-rise">
            {streak('M-33 -110 L-76 46 M34 -125 L-20 79 M88 -88 L38 99', '#df95ff', 10)}
          </g>
          <g className="bfx-expand">
            {[85, 91].map((r) => (
              <circle key={r} r={r} fill="none" stroke="#ffe595" strokeWidth="2" />
            ))}
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <g key={a} transform={`rotate(${a}) translate(0 -88)`}>
                <path d="M0 -28 L12 0 0 28 -12 0Z" fill="#d88cff" stroke="#fff4b7" />
                <path d={star} fill="#fff" />
              </g>
            ))}
          </g>
        </>
      )
  }
}

// 間隔も長さも違う光の筋を1枚の絵として広げる。粒を1個ずつ動かさずに奥行きを出す。
const rays = Array.from({ length: 23 }, (_, i) => {
  const a = i * 2.4
  const r = 77 + ((i * 17) % 52)
  const point = (d: number, angle: number) =>
    `${Math.round(Math.cos(angle) * d)} ${Math.round(Math.sin(angle) * d * 0.82)}`
  return `M${point(r * 0.55, a)} L${point(r * 0.82, a - 0.02)} ${point(r + 21, a)} ${point(r * 0.82, a + 0.02)}Z`
}).join('')

function styleFx(style: Visual, strong: boolean) {
  return (
    <span className={`bfx-hit bfx-hit-${style}${strong ? ' bfx-hit-big' : ''}`}>
      <svg viewBox="-140 -140 280 280" aria-hidden="true">
        <g className="bfx-burst">
          <ellipse rx="81" ry="62" fill="none" stroke="currentColor" strokeWidth="3" />
          <path d={rays} fill="currentColor" />
          <path d={rays} transform="rotate(12) scale(.75)" fill="#fffbe2" />
        </g>
        {impact(style)}
      </svg>
      {particles('bfx-chip', 138, 101, 8, 0.07)}
    </span>
  )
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
  if (cue === null || cue.iso || cue.ally) return null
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
      body =
        cue.attack?.weakness && !cue.attack.combined ? (
          <div className="bfx-weak-mark">
            <Ruby text={say(BATTLE.weaknessHit)} mode={mode} />
          </div>
        ) : null
      break
    case 'playerDefeated':
      body = <i className="bfx-dark" />
      break
    default:
      body = null
  }
  if (body === null && !cue.attack) return null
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
  final,
  mode = 'kanji',
}: {
  readonly cue: Cue | null
  readonly cueIndex: number
  /** とどめの結果表示（倒れた。光の粒を出す） */
  readonly beaten: boolean
  /** ぬしへの とどめの一撃（いつもの攻撃でも、金の衝撃を重ねる） */
  readonly final: boolean
  readonly mode?: DisplayMode
}) {
  if (cue === null) {
    return beaten ? (
      <span className="bfx-mon" key="beaten" aria-hidden="true">
        {particles('bfx-spark', 80, 60)}
      </span>
    ) : null
  }
  let body: ReactNode = null
  if (cue.attack) {
    body = (
      <Volley
        sequence={cue.attack}
        landed={cue.landed ?? 0}
        mode={mode}
        strong={
          cue.attackKind !== 'normal' || final || !!cue.attack.burst || !!cue.attack.breakReady
        }
      />
    )
  } else if (cue.kind === 'attack' || cue.kind === 'attackNext') {
    const kind = cue.attackKind ?? 'normal'
    const amount = cue.amount ?? 0
    const strong = kind !== 'normal' || final
    body = (
      <>
        {/* ため（2ばい・ほしあげ）の乗った攻撃は、金の衝撃を重ねる */}
        {strong ? (
          <>
            <i className="bfx-sp-impact" />
            <i className="bfx-sp-wave" style={delay(0.3)} />
          </>
        ) : null}
        {styleFx(attackVisual(cue), strong)}
        <b
          className={`bfx-dmg ${strong ? 'bfx-dmg-big bfx-dmg-sp' : ''}`}
          style={delay(strong ? 0.36 : 0.2)}
        >
          {amount}
        </b>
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

// 同じ時間軸上で絵と数字を重ねる。HPの更新で再描画されても key と開始時刻は変えない。
function Volley({
  sequence: s,
  landed,
  mode,
  strong,
}: {
  readonly landed: number
  readonly sequence: AttackSequence
  readonly mode: DisplayMode
  readonly strong: boolean
}) {
  const [fallback, setFallback] = useState(false)
  const chain = s.hits.length > 1
  const tier = s.total >= 1000 ? 'nova' : s.total >= 100 ? 'gold' : 'base'
  const result = (amount: number, at: number) => (
    <span
      className={`volley-result${s.combined && chain && s.total > 0 ? ' volley-combined' : ''} volley-${tier}${s.burst ? ' volley-break' : s.breakReady ? ' volley-open' : ''}${strong || s.combined ? ' volley-heavy' : ''}`}
      style={{ '--reveal': `${at}ms`, '--hold': `${s.durationMs - at}ms` } as CSSProperties}
    >
      {amount === 0 && !s.breakReady ? (
        <span className="volley-zero">
          <Ruby mode={mode} text={say(BATTLE.damageZero)} />
        </span>
      ) : (
        <>
          {tier === 'nova' || s.burst ? <i className="volley-rays" /> : null}
          {!s.breakReady && (chain || s.burst) ? (
            <span className="volley-label">
              <Ruby
                mode={mode}
                text={say(s.burst ? BATTLE.breakBurst : BATTLE.damageTotal, { rate: s.burst ?? 1 })}
              />
            </span>
          ) : null}
          <b>{amount.toLocaleString('ja-JP')}</b>
        </>
      )}
    </span>
  )
  return (
    <>
      {s.total > 0 && !fallback ? (
        <BattleMagic attack={s} strong={strong} fallback={setFallback} />
      ) : null}
      {s.hits.map((h, i) => {
        const last = i === s.hits.length - 1
        return (
          <span
            key={h.attacker}
            className="volley-one"
            style={
              {
                '--impact': `${h.impactMs}ms`,
                '--strike-art': `${attackTime(740, s.fast)}ms`,
                '--strike-hit': `${attackTime(620, s.fast)}ms`,
                '--lane': i - (s.hits.length - 1) / 2,
                '--linger': `${Math.min(attackTime(660, s.fast), s.totalMs - h.impactMs + attackTime(80, s.fast))}ms`,
              } as CSSProperties
            }
          >
            {fallback && h.amount > 0 ? (
              <span className="volley-art">
                {s.weakness || (strong && last) ? <i className="volley-halo" /> : null}
                {styleFx(attackVisual(h), strong)}
              </span>
            ) : null}
            {/* ぬし戦は最後の着弾と合計が同時なので、着弾済みの数字を攻撃終了まで残す。 */}
            {chain && s.total > 0 && (!s.combined || i < landed) ? (
              <b className={s.combined ? 'volley-point volley-hit' : 'volley-point'}>{h.amount}</b>
            ) : null}
          </span>
        )
      })}
      {result(s.total, chain ? s.totalMs : (s.hits[0]?.impactMs ?? 0))}
    </>
  )
}

// 攻撃をタップで飛ばした場合も、舞台のゲージが満ちた瞬間に一度だけ出す。
// 満タンのまま再開した場合や、次の演出への切り替えでは再生しない。
export function BreakFx({ ready }: { readonly ready: boolean }) {
  const [armed, setArmed] = useState(!ready)
  useLayoutEffect(() => {
    if (!ready) setArmed(true)
  }, [ready])
  return ready && armed ? <BreakFlash onDone={() => setArmed(false)} /> : null
}

// 斜めに走る太い割れ目と、そこから枝分かれする細い稲妻。
const FISSURE =
  'M-192 86 -129 38 -136 54 -82 10 -86 25 -51 7 -46 10 0 0 40 -20 35 -9 89 -45 81 -25 129 -61 121 -44 193 -101 117 -37 123 -53 75 -14 80 -33 28 1 34 -13 0 4 -45 14 -51 12 -92 36 -90 23 -140 61 -132 43Z M-192 -68 -141 -37 -142 -43 -108 -18 -116 -39 -72 -10 -68 -20 0 0 -64 -14 -67 -4 -112 -33 -102 -11 -140 -39 -139 -34Z M0 0 58 11 51 1 99 26 96 14 145 54 141 44 188 69 143 48 149 61 100 21 105 33 60 9 66 17 0 4Z M-83 20 -108 54 -99 50 -145 122 -104 54 -112 57Z M89 -38 97 -80 101 -71 137 -124 101 -66 98 -73Z M100 24 115 78 108 71 149 124 103 64 110 69Z M-112 -32 -124 -66 -114 -59 -136 -104 -109 -53 -122 -61Z'

export function BreakFlash({ onDone }: { readonly onDone: () => void }) {
  return (
    <div
      className="break-flash"
      aria-hidden="true"
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onDone()
      }}
    >
      <svg viewBox="-180 -125 360 250" preserveAspectRatio="none" aria-hidden="true">
        <g className="break-cracks" strokeLinejoin="bevel">
          <path d={FISSURE} stroke="#580015" strokeWidth={11} opacity={0.54} />
          <path d={FISSURE} stroke="#ff112a" strokeWidth={6} />
          <path d={FISSURE} stroke="#ff6615" strokeWidth={2.6} fill="#fffbcf" />
        </g>
        <g className="break-bolts" fill="none">
          <path
            stroke="#ff6722"
            strokeWidth={2.2}
            d="M-184 -3 -161 -12 -165 -5 -142 -16 -135 -7 -108 -18 M-89 19 -121 15 -133 21 -148 16 -181 40 M-105 54 -81 64 -84 71 -67 85 -71 119 M87 -31 116 -16 110 -13 147 -7 179 -22 M112 76 147 82 143 87 174 112 M125 -51 147 -90 153 -80 162 -123"
          />
          <path
            stroke="#fff9bf"
            d="M-180 106 -140 79 -144 88 -93 42 -75 38 -83 42 -57 11 M-174 -79 -145 -51 -148 -67 -126 -53 M-160 -11 -166 -22 -186 -28 M-91 66 -87 86 -95 89 -93 108 M87 17 115 27 123 23 143 26 162 12 158 19 184 1 M100 -6 142 -26 139 -22 164 -34 M111 16 127 18 143 4 M100 58 132 71 128 66 175 80"
          />
        </g>
        {[18, 42, 63, 78, 99, 120, 151, 168, 201, 224, 248, 261, 278, 301, 322, 348].map(
          (angle, i) => (
            <g key={angle} transform={`rotate(${angle}) scale(${[1, 0.81, 1.15][i % 3]})`}>
              <g className="break-shard">
                <path fill="#6d051c" stroke="#ff5835" d="M-7 3 6 -17 4 1 0 9Z" />
                <path fill="#ffbb52" d="M-7 3 6 -17 -1 0 0 9Z" />
                <path
                  fill="#fff9c4"
                  d="M12 -30 14 0 11 13Z M-12 3 -9 9 -14 18Z M18 -25 20 -22 17 -16Z M-18 -19 -16 -16 -18 -7Z"
                />
              </g>
            </g>
          ),
        )}
      </svg>
      <b>{toPlainText(say(BATTLE.breakHit))}</b>
    </div>
  )
}
