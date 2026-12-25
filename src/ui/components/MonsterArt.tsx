// モンスターの絵（M8 の D6、M9 の D5）。待機の動き（呼吸・まばたき・腕の上げ下げ）と、構え（登場・被弾・攻撃・倒れる）、
// ぬしが負けを認めた顔。判断は artView.ts の純粋関数。ここは表示に徹する。絵がない・読めないときは絵文字に戻る。
// 箱の幅と高さは呼び出し側（className）が決める。絵は箱の両方に収め、下の中央にそろえる。

import type { CSSProperties, Ref } from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { ArtCatalog, MonsterArt as MonsterArtData } from '../../data/schema.ts'
import { useBlockedArt } from '../art/encounterArt.tsx'
import { markArtFailed } from '../art/preload.ts'
import {
  type ArmView,
  type MonsterPortrait,
  type MonsterPose,
  monsterArtView,
} from '../view/artView.ts'
import { Eyelids } from './Eyelids.tsx'
import '../art/monsterArt.css'
import '../art/rareBody.css'

type Props = {
  readonly art: MonsterArtData
  readonly catalog: ArtCatalog
  /** 読み上げの名前（ふりがなを外したもの） */
  readonly label: string
  /** 画像で表示するときだけ、絵全体の箱を渡す（物語の登場演出用） */
  readonly imageRef?: Ref<HTMLSpanElement>
  /** 戦闘中のレアの光。呼吸・まばたきとは独立して、足もとを基準にする。 */
  readonly glimmer?: boolean
  readonly placement?: 'battle' | 'normal'
  readonly portrait?: MonsterPortrait
  /** 動きを止める（倒れた見た目・被弾のとき） */
  readonly still?: boolean
  /** 構え（M9 の D5）。cue ごとに key を変えて描き直すと、動きが始めからになる */
  readonly pose?: MonsterPose
  /** 顔（defeated は ぬしが負けを認めた顔：目を閉じ、口を結んで静かに笑う。いまは絵の一覧だけ。その絵がなければ normal と同じ） */
  readonly face?: 'normal' | 'defeated'
  /** 箱の大きさ（幅と高さを必ず決める） */
  readonly className?: string
  /** 絵文字に戻ったときの字の大きさ */
  readonly emojiClassName?: string
  /** 開発用：座標を重ねて出す（?art の画面） */
  readonly showGuides?: boolean
}

const pct = (v: number) => `${(v * 100).toFixed(2)}%`

function armStyle(arm: ArmView): CSSProperties {
  return {
    clipPath: `polygon(${arm.poly.map(([x, y]) => `${pct(x)} ${pct(y)}`).join(', ')})`,
    transformOrigin: `${pct(arm.pivot[0])} ${pct(arm.pivot[1])}`,
  }
}

export function MonsterArt({
  art,
  catalog,
  label,
  imageRef,
  placement,
  portrait,
  glimmer = false,
  still = false,
  pose = 'idle',
  face = 'normal',
  className = '',
  emojiClassName = 'text-5xl',
  showGuides = false,
}: Props) {
  // 読めない絵の一覧は preload.ts だけが持つ（戦闘の中は出会いの写し。M28 の前の案B）
  const blocked = useBlockedArt()
  const view = monsterArtView(art, catalog, ART_URLS, blocked, placement, portrait)
  const onError = (url: string) => () => markArtFailed(url)
  const poseAttr = pose === 'idle' ? undefined : pose

  const sparkles = glimmer ? (
    <span className="mon-rare" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  ) : null

  if (view.kind === 'emoji') {
    return (
      <span
        className={`monster-art ${className}`}
        role="img"
        aria-label={label}
        data-pose={poseAttr}
      >
        <span className="monster-art-frame monster-art-frame-emoji">
          <span className={`monster-emoji ${still ? '' : 'fx-idle'} ${emojiClassName}`}>
            {view.emoji}
          </span>
          {sparkles}
        </span>
      </span>
    )
  }

  const vars = { '--art-aspect': view.aspect, '--art-scale': view.scale } as CSSProperties
  // 負けを認めた顔は1枚で出す（腕・まばたきは重ねず、動きも止める）
  const defeatedFace = face === 'defeated' ? view.defeated : null
  const flashMask = defeatedFace ?? view.full ?? view.base
  const flashStyle = {
    WebkitMaskImage: `url(${flashMask})`,
    maskImage: `url(${flashMask})`,
  } as CSSProperties
  return (
    <span
      className={`monster-art ${className}`}
      ref={imageRef}
      data-sprite={art.image}
      data-still={still || defeatedFace !== null ? '' : undefined}
      data-calm={view.calm ? '' : undefined}
      data-pose={poseAttr}
      data-face={defeatedFace !== null ? 'defeated' : undefined}
      role="img"
      aria-label={label}
      style={vars}
    >
      {/* 戦闘では被弾や踏み込みで絵が動いても影は床に残す。 */}
      {placement === 'battle' && (
        <span className="mon-ground" aria-hidden="true">
          <span className="monster-art-shadow" />
        </span>
      )}
      <span className="monster-art-frame">
        {placement !== 'battle' && <span className="monster-art-shadow" />}
        <span className="monster-art-pic">
          {defeatedFace !== null ? (
            <img src={defeatedFace} alt="" draggable={false} onError={onError(defeatedFace)} />
          ) : (
            <img src={view.base} alt="" draggable={false} onError={onError(view.base)} />
          )}
          {defeatedFace === null && view.full !== null
            ? view.arms.map((arm) => (
                <img
                  key={arm.side}
                  className={`monster-art-arm monster-art-arm-${arm.side}`}
                  src={view.full ?? undefined}
                  alt=""
                  draggable={false}
                  style={armStyle(arm)}
                  onError={onError(view.full ?? '')}
                />
              ))
            : null}
          {defeatedFace === null && view.blink === null ? (
            <Eyelids
              sprite={art.image}
              talk={portrait !== undefined && view.base === portrait.url}
            />
          ) : null}
          {defeatedFace === null && view.blink !== null ? (
            <img
              className="monster-art-blink"
              data-art={view.blink.eyes === null ? undefined : art.image}
              src={view.blink.url}
              alt=""
              draggable={false}
              style={
                (view.blink.eyes === null
                  ? { '--eye-mask': 'none' }
                  : {
                      '--eye-x': pct(view.blink.eyes.x),
                      '--eye-y': pct(view.blink.eyes.y),
                      '--eye-rx': pct(view.blink.eyes.rx),
                      '--eye-ry': pct(view.blink.eyes.ry),
                    }) as CSSProperties & Record<`--eye-${string}`, string>
              }
              onError={onError(view.blink.url)}
            />
          ) : null}
        </span>
        {/* 白く光る層（被弾・倒れる。opacity だけを動かす） */}
        <span className="monster-art-flash" style={flashStyle} />
        {sparkles}
        {showGuides ? <Guides view={view} /> : null}
      </span>
    </span>
  )
}

/** 開発用：目のだ円・腕の多角形と軸を重ねる（?art の画面） */
function Guides({
  view,
}: {
  readonly view: Extract<ReturnType<typeof monsterArtView>, { kind: 'image' }>
}) {
  return (
    <svg
      className="monster-art-guides"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {view.blink !== null && view.blink.eyes !== null ? (
        <ellipse
          cx={view.blink.eyes.x * 100}
          cy={view.blink.eyes.y * 100}
          rx={view.blink.eyes.rx * 100}
          ry={view.blink.eyes.ry * 100}
          fill="none"
          stroke="#00e5ff"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {view.arms.map((arm) => (
        <g key={arm.side}>
          <polygon
            points={arm.poly.map(([x, y]) => `${x * 100},${y * 100}`).join(' ')}
            fill="rgb(255 0 200 / 0.15)"
            stroke="#ff00c8"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={arm.pivot[0] * 100} cy={arm.pivot[1] * 100} r="2" fill="#ffe600" />
        </g>
      ))}
    </svg>
  )
}
