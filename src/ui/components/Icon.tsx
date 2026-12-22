// アイコン（M9 の D1。試作 prototype/v0.2/battle.js の ICON・SPELL_ICON、art.js の GENRE_ICON・CORNER・CREST を写した）。
// 色の定義（金・宝石）は SvgDefs が画面の根に1回だけ置く。アイコンは飾りなので aria-hidden（意味は横の文字で伝える）。

import type { ReactNode } from 'react'
import type { GenreId } from '../../game/types.ts'

/** SVG の色の定義（gGold・gGem・gRuby）。App の根に1回だけ置く */
export function SvgDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c0" />
          <stop offset=".35" stopColor="#f0c75a" />
          <stop offset=".7" stopColor="#9a6a1a" />
          <stop offset="1" stopColor="#f6da86" />
        </linearGradient>
        <radialGradient id="gGem" cx=".35" cy=".3" r=".7">
          <stop offset="0" stopColor="#bdf0ff" />
          <stop offset=".5" stopColor="#2f8fc0" />
          <stop offset="1" stopColor="#0c3550" />
        </radialGradient>
        <radialGradient id="gRuby" cx=".35" cy=".3" r=".7">
          <stop offset="0" stopColor="#ffc4c4" />
          <stop offset=".5" stopColor="#e0283a" />
          <stop offset="1" stopColor="#5a0610" />
        </radialGradient>
      </defs>
    </svg>
  )
}

/** 窓の角の飾り */
export function CornerOrnament({ corner }: { readonly corner: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <svg className={`win-corner ${corner}`} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M3 37 V12 Q3 3 12 3 H37" fill="none" stroke="url(#gGold)" strokeWidth="2.6" />
      <path d="M8 34 V14 Q8 8 14 8 H34" fill="none" stroke="#c9963f" strokeWidth="1" opacity=".8" />
      <path
        d="M13 13 C21 11 24 21 18 23 C14 24 12.5 19 16 18"
        fill="none"
        stroke="url(#gGold)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M22 4 C26 9 30 9 34 6"
        fill="none"
        stroke="url(#gGold)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M4 22 C9 26 9 30 6 34"
        fill="none"
        stroke="url(#gGold)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        className="win-gem"
        d="M6 0 L12 6 L6 12 L0 6Z"
        fill="url(#gGem)"
        stroke="#3a2608"
        strokeWidth="1"
      />
    </svg>
  )
}

/** 窓の上の紋章 */
export function Crest() {
  return (
    <svg className="win-crest" viewBox="0 0 96 20" aria-hidden="true">
      <path
        d="M4 12 Q20 2 38 9 L48 4 L58 9 Q76 2 92 12 Q74 8 60 13 L48 19 L36 13 Q22 8 4 12Z"
        fill="url(#gGold)"
        stroke="#5a3a0e"
        strokeWidth="1"
      />
      <path
        className="win-gem"
        d="M48 3 L54 10 L48 17 L42 10Z"
        fill="url(#gGem)"
        stroke="#3a2608"
        strokeWidth="1"
      />
    </svg>
  )
}

/** プレイヤーの紋章（盾に星。地図の上の帯・ステータス。試作の EMBLEM） */
export function Emblem() {
  return (
    <svg className="emblem" viewBox="0 0 48 48" aria-hidden="true">
      <path
        d="M24 3 L42 9 V22 C42 34 33 42 24 45 C15 42 6 34 6 22 V9Z"
        fill="url(#gGem)"
        stroke="url(#gGold)"
        strokeWidth="3"
      />
      <path
        d="M24 10 L34 13.5 V22 C34 30 29 35 24 37 C19 35 14 30 14 22 V13.5Z"
        fill="#0c2a3a"
        opacity=".55"
      />
      <path
        d="M24 14 l2.6 6 6.4.5 -4.9 4.2 1.5 6.3 -5.6-3.4 -5.6 3.4 1.5-6.3 -4.9-4.2 6.4-.5Z"
        fill="url(#gGold)"
        stroke="#5a3a0e"
        strokeWidth=".8"
      />
    </svg>
  )
}

export type IconName =
  | 'gear'
  | 'spell'
  | 'power'
  | 'crown'
  | 'bulb'
  | 'star'
  | 'up'
  | 'book'
  | 'eye'
  | 'combo'
  | 'heal'
  | 'fire'
  | 'home'
  | 'door'
  | 'flag'
  | 'lock'
  | 'shield'
  /** いそ の スキルの待ち（答える回数で減る。M19 の D11。字の絵文字にしない） */
  | 'clock'
  /** 星の かけら（星の先が欠けた結晶。経験値の星と形で見分ける。UI レビュー 2026-12-12） */
  | 'shard'
  | 'feather'
  /** 仲間の印（図鑑の一覧・見出し・詳しい窓。クリーム色のハート。UI デザイナーの案 2026-12-12） */
  | 'mate'
  /** べつのみち（いそ の スキル。分かれ道の道しるべ。M23） */
  | 'signpost'
  /** あったか スープ（いそ の スキル。湯気の立つ お椀。M24） */
  | 'soup'
  /** サービス もんだい（いそ の スキル。司会の ごほうびの 箱。M25） */
  | 'gift'
  /** こうたい（いそ の スキル。行き来する 2本の矢印。M26） */
  | 'swap'
  /** えらびぼし（いそ の スキル。星を指す指。M27） */
  | 'pickStar'
  /** みとおし（いそ の スキル。のぞいた先に 向かう 矢印。M28） */
  | 'foresee'
  | 'shareHp'
  | 'tide'

const ICONS: Readonly<Record<IconName, { readonly viewBox: string; readonly body: ReactNode }>> = {
  home: {
    viewBox: '0 0 24 24',
    body: (
      <g
        fill="none"
        stroke="#ffe2a0"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M3.5 11.5 12 4l8.5 7.5" />
        <path d="M6 10v9.5h4.2v-5.2h3.6v5.2H18V10" />
      </g>
    ),
  },
  door: {
    viewBox: '0 0 24 24',
    body: (
      <g
        fill="none"
        stroke="#ffe2a0"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M5 20.5V4.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16" />
        <path d="M3 20.5h18" />
        <circle cx="12" cy="12.5" r="0.9" fill="#ffe2a0" />
        <path d="M17.5 9.5 21 12.5l-3.5 3M21 12.5h-5" />
      </g>
    ),
  },
  // ステージクリアの旗（進み具合の帯の最後・ステージ一覧のクリアの印。M13）
  flag: {
    viewBox: '0 0 24 24',
    body: (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 21V3.5" fill="none" stroke="#ffe2a0" strokeWidth="2" />
        <path
          d="M6.6 4.2h11.6l-2.6 4 2.6 4H6.6Z"
          fill="#e0283a"
          stroke="#ffe2a0"
          strokeWidth="1.4"
        />
      </g>
    ),
  },
  // まだ行けないステージの錠（M13）
  lock: {
    viewBox: '0 0 24 24',
    body: (
      <g fill="none" stroke="#d8dde2" strokeWidth="1.8" strokeLinejoin="round">
        <rect x="5" y="10.5" width="14" height="10" rx="1.6" fill="#4a5058" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      </g>
    ),
  },
  // ノーダメージでクリアした印（ステージ一覧。M13）
  shield: {
    viewBox: '0 0 24 24',
    body: (
      <path
        d="M12 2.8 19.5 5.6v5.6c0 4.8-3.2 8.4-7.5 10-4.3-1.6-7.5-5.2-7.5-10V5.6Z"
        fill="#4a8fd8"
        stroke="#ffe2a0"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    ),
  },
  clock: {
    viewBox: '0 0 24 24',
    body: (
      <g fill="none" stroke="#ffe2a0" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="8.4" />
        <path d="M12 7.4V12l3.2 2" />
      </g>
    ),
  },
  gear: {
    viewBox: '0 0 24 24',
    body: (
      <g fill="none" stroke="#ffe2a0" strokeWidth="1.8">
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9" />
        <circle cx="12" cy="12" r="6.4" />
      </g>
    ),
  },
  spell: {
    viewBox: '0 0 32 32',
    body: (
      <>
        <path d="M6 26 L20 12" stroke="#8a5a2a" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M6 26 L20 12" stroke="#e0b070" strokeWidth="1.4" strokeLinecap="round" />
        <path
          d="M22 4l1.6 4.4L28 10l-4.4 1.6L22 16l-1.6-4.4L16 10l4.4-1.6Z"
          fill="#fff3b0"
          stroke="#d29a32"
          strokeWidth="1"
        />
        <circle cx="10" cy="8" r="1.5" fill="#bfe8ff" />
        <circle cx="27" cy="20" r="1.2" fill="#bfe8ff" />
      </>
    ),
  },
  power: {
    viewBox: '0 0 32 32',
    body: (
      <>
        <path d="M8 24 L24 6" stroke="#dfe8f0" strokeWidth="4" strokeLinecap="round" />
        <path d="M8 24 L24 6" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M5 21l6 6M9 25l-4 3" stroke="#c99a3f" strokeWidth="3" strokeLinecap="round" />
        <path d="M20 3l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#fff3b0" />
        <path d="M27 12l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7Z" fill="#ffc23a" />
      </>
    ),
  },
  crown: {
    viewBox: '0 0 16 12',
    body: (
      <path
        d="M1 11 L2 3 L5.5 6.5 L8 1 L10.5 6.5 L14 3 L15 11Z"
        fill="url(#gGold)"
        stroke="#4a3008"
        strokeWidth=".8"
      />
    ),
  },
  bulb: {
    viewBox: '0 0 24 24',
    body: (
      <path
        d="M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.6-1.5 1.6-1.5 2.5h-4c0-.9-.7-1.9-1.5-2.5Z"
        fill="none"
        stroke="#ffd34a"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  mate: {
    viewBox: '3 4 18 18',
    body: (
      <path
        d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z"
        fill="#fff3c0"
      />
    ),
  },
  shard: {
    viewBox: '0 0 24 24',
    body: (
      <g strokeLinejoin="round">
        <path d="M11.5 2.2 6 10.2l6.6 11.6-1.3-11.3Z" fill="#fff1b8" />
        <path d="M11.5 2.2 18.2 9.4l-5.6 12.4-1.3-11.3Z" fill="#f0c24f" />
        <path
          d="M6 10.2 11.3 10.5 18.2 9.4"
          fill="none"
          stroke="#fff8d8"
          strokeWidth=".9"
          opacity=".85"
        />
        <path
          d="M11.5 2.2 18.2 9.4l-5.6 12.4L6 10.2Z"
          fill="none"
          stroke="#7a5013"
          strokeWidth="1.2"
        />
        <path d="M19.2 1.6l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7Z" fill="#fff" />
      </g>
    ),
  },
  /** 金の はね（M21 の D4） */
  feather: {
    viewBox: '0 0 24 24',
    body: (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M20.8 2.6C13.5 2.2 6.6 6.4 5.4 13.2c-.3 1.7-.2 3.2.2 4.6 1.6.5 3.2.6 4.9.2l1-1.9.9 1.4c5.5-2.3 8.6-8.3 8.4-14.9Z"
          fill="url(#gGold)"
          stroke="#6b4410"
          strokeWidth="1.2"
        />
        <path d="M17.6 5.8C12.4 9.2 8 13.6 3 21.4" fill="none" stroke="#6b4410" strokeWidth="1.4" />
        <path
          d="M9.4 13.4 8.9 9.8M12.4 10.4l-.2-3.6M10.6 12.4l4 .2M13.6 9.4l3.8 0"
          fill="none"
          stroke="#fff3c0"
          strokeWidth="1"
        />
      </g>
    ),
  },
  star: {
    viewBox: '0 0 24 24',
    body: (
      <path
        d="M12 2.5l2.9 6.2 6.8.7-5.1 4.6 1.5 6.7L12 17.3l-6.1 3.4 1.5-6.7-5.1-4.6 6.8-.7Z"
        fill="url(#gGold)"
        stroke="#6a4a10"
        strokeWidth="1"
      />
    ),
  },
  // べつのみち（M23）：分かれ道の道しるべ。右と左を指す板
  signpost: {
    viewBox: '0 0 24 24',
    body: (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 21.5V3" fill="none" stroke="#ffe2a0" strokeWidth="2" />
        <path
          d="M12.8 4.5h6.4l2.3 2.5-2.3 2.5h-6.4Z"
          fill="#3fa05a"
          stroke="#ffe2a0"
          strokeWidth="1.3"
        />
        <path
          d="M11.2 11.5H4.8l-2.3 2.5 2.3 2.5h6.4Z"
          fill="#e08a2a"
          stroke="#ffe2a0"
          strokeWidth="1.3"
        />
      </g>
    ),
  },
  // あったか スープ（M24）：湯気の立つ お椀（ユキオサの腰の小樽のスープ）
  soup: {
    viewBox: '0 0 24 24',
    body: (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M8 3.5c-1 1.2 1 2.3 0 3.5M12 2.5c-1 1.2 1 2.3 0 3.5M16 3.5c-1 1.2 1 2.3 0 3.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.4"
        />
        <path d="M3 10.5h18a9 9 0 0 1-18 0Z" fill="#e0703a" stroke="#6a2a10" strokeWidth="1.1" />
        <path d="M5 10.5h14" stroke="#ffd36a" strokeWidth="1.6" />
        <path d="M9 19.2h6l-.6 2h-4.8Z" fill="#b5532a" stroke="#6a2a10" strokeWidth="0.9" />
      </g>
    ),
  },
  // サービス もんだい（M25）：リボンを掛けた ごほうびの 箱（知恵比べ大会の司会の「サービス」）
  gift: {
    viewBox: '0 0 24 24',
    body: (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M12 7.5C10.5 4 7 3.5 7 5.6 7 7.2 9.5 7.5 12 7.5Zm0 0c1.5-3.5 5-4 5-1.9 0 1.6-2.5 1.9-5 1.9Z"
          fill="#e0283a"
          stroke="#ffe2a0"
          strokeWidth="1.1"
        />
        <path d="M4.5 11h15v9.5h-15Z" fill="#3f7fd0" stroke="#ffe2a0" strokeWidth="1.3" />
        <path d="M3.5 7.5h17V11h-17Z" fill="#5a9ae6" stroke="#ffe2a0" strokeWidth="1.3" />
        <path d="M12 7.5v13" stroke="#e0283a" strokeWidth="2.4" />
      </g>
    ),
  },
  // こうたい（M26）：上は右へ、下は左へ行き来する 2本の矢印（顔ぶれの 1匹と 連れていない 1匹が 入れ替わる）
  swap: {
    viewBox: '0 0 24 24',
    body: (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 8.5h14" stroke="#e08a2a" strokeWidth="2.6" />
        <path d="M14.5 4.5 19 8.5l-4.5 4" stroke="#e08a2a" strokeWidth="2.6" />
        <path d="M20 15.5H6" stroke="#3fa05a" strokeWidth="2.6" />
        <path d="M9.5 11.5 5 15.5l4.5 4" stroke="#3fa05a" strokeWidth="2.6" />
      </g>
    ),
  },
  // えらびぼし（M27）：小さな星たちの中から、大きな金の星を 1つ 指で選ぶ
  pickStar: {
    viewBox: '0 0 24 24',
    body: (
      <g strokeLinejoin="round" strokeLinecap="round">
        <circle cx="4.5" cy="5" r="1.2" fill="#ffe2a0" />
        <circle cx="20" cy="4" r="1" fill="#ffe2a0" />
        <circle cx="3.5" cy="13" r="0.9" fill="#ffe2a0" />
        <path
          d="M13 2.5l1.9 3.9 4.3.6-3.1 3 .7 4.3-3.8-2-3.8 2 .7-4.3-3.1-3 4.3-.6Z"
          fill="url(#gGold)"
          stroke="#6a4a10"
          strokeWidth="0.9"
        />
        <path
          d="M7.5 21.5v-5.2c0-.8.6-1.3 1.3-1.3s1.3.5 1.3 1.3V13c0-.8.6-1.3 1.3-1.3s1.3.5 1.3 1.3v3.6l3.1.6c.9.2 1.5 1 1.4 1.9l-.5 2.4Z"
          fill="#ffe0c0"
          stroke="#6a3a10"
          strokeWidth="1"
        />
      </g>
    ),
  },
  up: {
    viewBox: '0 0 24 24',
    body: (
      <>
        <circle cx="12" cy="12" r="10" fill="#2f8a3f" stroke="#c8ffd0" strokeWidth="1.5" />
        <path d="M12 6.5l5 5.5h-3v5.5h-4V12H7Z" fill="#fff" />
      </>
    ),
  },
  book: {
    viewBox: '0 0 24 24',
    body: (
      <path
        d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1Zm0 0v14"
        fill="none"
        stroke="#ffe2a0"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    ),
  },
  tide: {
    viewBox: '0 0 24 24',
    body: (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
        <path d="M8 7l4-4 4 4m-4-4v9" stroke="#ffe2a0" />
        <path d="M2 14q2.5-3 5 0t5 0 5 0 5 0M2 19q2.5-3 5 0t5 0 5 0 5 0" stroke="#7deaff" />
      </g>
    ),
  },
  shareHp: {
    viewBox: '0 0 24 24',
    body: (
      <g>
        <path d="M8 15C5 13 1 10 1 6a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4-4 7-7 9Z" fill="#ff917e" />
        <path
          d="M18 22c-2-1-5-4-5-7a2.8 2.8 0 0 1 5-1.6 2.8 2.8 0 0 1 5 1.6c0 3-3 6-5 7Z"
          fill="#7ee08a"
        />
      </g>
    ),
  },
  foresee: {
    viewBox: '0 0 24 24',
    body: (
      <g fill="none" stroke="#ffe2a0" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="9" cy="10" r="5.5" />
        <path d="M13 14l3 3" />
        <path d="M15 20h6m-2.5-2.5L21 20l-2.5 2.5" strokeLinejoin="round" />
      </g>
    ),
  },
  eye: {
    viewBox: '0 0 24 24',
    body: (
      <g fill="none" stroke="#ffe2a0" strokeWidth="1.8">
        <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </g>
    ),
  },
  combo: {
    viewBox: '0 0 24 24',
    body: (
      <path
        d="M13 2 5 14h6l-1 8 8-12h-6Z"
        fill="none"
        stroke="#ffe2a0"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    ),
  },
  heal: {
    viewBox: '0 0 24 24',
    body: (
      <path
        d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z"
        fill="#7ee08a"
        stroke="#1a5a2a"
        strokeWidth="1"
      />
    ),
  },
  fire: {
    viewBox: '0 0 24 24',
    body: (
      <>
        <path
          d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9Z"
          fill="#ff7a1a"
          stroke="#7a1a00"
          strokeWidth="1"
        />
        <path
          d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1.5-2.5.2 1 .8 1.5 1.5 1.5 0-1.5-.5-2.5 0-4Z"
          fill="#ffe08a"
        />
      </>
    ),
  },
}

export function Icon({
  name,
  className,
}: {
  readonly name: IconName
  readonly className?: string
}) {
  const icon = ICONS[name]
  return (
    <svg viewBox={icon.viewBox} className={className} aria-hidden="true">
      {icon.body}
    </svg>
  )
}

/** 線の絵（.gi .o）と塗り（.gi） */
const GENRE_BODY: Readonly<Record<GenreId, ReactNode>> = {
  ikimono: (
    <>
      <ellipse cx="12" cy="15.5" rx="5" ry="4.2" />
      <ellipse cx="6" cy="9.5" rx="2" ry="2.6" />
      <ellipse cx="10" cy="6" rx="2" ry="2.6" />
      <ellipse cx="14.5" cy="6" rx="2" ry="2.6" />
      <ellipse cx="18.5" cy="9.5" rx="2" ry="2.6" />
    </>
  ),
  rika: (
    <>
      <path d="M9 3h6M10 3v6l-5.2 9.2A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.8L14 9V3" className="o" />
      <path d="M7 16h10l1.6 2.8a1 1 0 0 1-.9 1.2H6.3a1 1 0 0 1-.9-1.2Z" />
    </>
  ),
  chiri: (
    <>
      <circle cx="12" cy="12" r="8.5" className="o" />
      <path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" className="o" />
    </>
  ),
  rekishi: (
    <>
      <path d="M3 6.5Q12 4 21 6.5" className="o w" />
      <path d="M5 10h14M7 6.5V21M17 6.5V21" className="o w" />
    </>
  ),
  sansu: <path d="M6 4v6M3 7h6M15 7h6M4 15l4 4M8 15l-4 4M15 15h6M15 19h6" className="o w" />,
  kotoba: (
    <path d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1Zm0 0v14" className="o" />
  ),
  eigo: (
    <>
      <path d="M3 19 7.5 5h1L13 19M4.8 14h6.4" className="o w" />
      <path d="M15 9.5h3.5a2.5 2.5 0 0 1 0 5H15Zm0 5h4a2.5 2.5 0 0 1 0 5h-4Z" className="o" />
    </>
  ),
  tabemono: (
    <>
      <path d="M12 3.5c3 0 9 9.5 8 14-.4 2-2.5 3-8 3s-7.6-1-8-3c-1-4.5 5-14 8-14Z" className="o" />
      <rect x="8" y="14" width="8" height="6.5" rx="1" />
    </>
  ),
  sports: (
    <>
      <circle cx="12" cy="12" r="8.5" className="o" />
      <path d="m12 8 3.3 2.4-1.3 3.9h-4l-1.3-3.9Z" />
      <path
        d="M12 8V3.5M15.3 10.4l4.3-1.4M14 14.3l2.6 3.7M10 14.3 7.4 18M8.7 10.4 4.4 9"
        className="o"
      />
    </>
  ),
  norimono: (
    <>
      <rect x="5" y="3.5" width="14" height="14" rx="3" className="o" />
      <path d="M7.5 6.5h9v5h-9Z" />
      <circle cx="8.5" cy="14.5" r="1.2" />
      <circle cx="15.5" cy="14.5" r="1.2" />
      <path d="m8 17.5-2.5 3M16 17.5l2.5 3" className="o" />
    </>
  ),
  geijutsu: (
    <>
      <path
        d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.5-2.2-.6-1.4.3-2.8 1.8-2.8H17a3.5 3.5 0 0 0 3.5-3.5c0-4.7-3.8-8.5-8.5-8.5Z"
        className="o"
      />
      <circle cx="7.5" cy="11" r="1.4" />
      <circle cx="10" cy="7.3" r="1.4" />
      <circle cx="14.5" cy="7.3" r="1.4" />
      <circle cx="17" cy="11" r="1.4" />
    </>
  ),
  nazonazo: (
    <>
      <path
        d="M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.6-1.5 1.6-1.5 2.5h-4c0-.9-.7-1.9-1.5-2.5Z"
        className="o"
      />
      <path d="M12 7.5v3" className="o w" />
    </>
  ),
}

export function GenreIcon({ genre }: { readonly genre: GenreId }) {
  return (
    <svg viewBox="0 0 24 24" className="gi" aria-hidden="true">
      {GENRE_BODY[genre]}
    </svg>
  )
}
