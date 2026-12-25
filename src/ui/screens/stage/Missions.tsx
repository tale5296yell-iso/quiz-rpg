// ミッションの王冠（M13 の 7.2）。ステージ一覧のカード・選んだカードの下のミッション、ステージクリア・エリアクリアの画面で使う。
// ミッションはステージごとに3つ（テーマは9つから当てはめる。コンテンツの areas.json）。
// 取った王冠は金、まだの王冠は暗い輪郭だけ（色だけでなく、塗りと輪郭の形でも分ける）。

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { Save } from '../../../data/saveSchema.ts'
import type { Mission } from '../../../data/schema.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { COMMON, STAGE } from '../../../text/screens.ts'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import { type MissionNow, type MissionView, newlyMet } from '../../view/stageView.ts'

type Mode = Save['profile']['display']

/** ミッションの文 */
export function missionText(mission: Mission): string {
  switch (mission.kind) {
    case 'noMiss':
      return say(STAGE.missionNoMiss)
    case 'quick':
      return say(STAGE.missionQuick, { n: mission.questions })
    case 'combo':
      return say(STAGE.missionCombo, { n: mission.combo })
    case 'weakness':
      return say(STAGE.missionWeakness, { n: mission.count })
    case 'stars':
      return say(STAGE.missionStars, { s: mission.stars, n: mission.count })
    case 'genre':
      return say(STAGE.missionGenre, {
        genre: say(GENRE_TEXT[mission.genre].name),
        n: mission.count,
      })
    case 'variety':
      return say(STAGE.missionVariety, { n: mission.count })
    case 'skill':
      return say(STAGE.missionSkill, { n: mission.count })
    case 'keepHp':
      return say(STAGE.missionKeepHp)
  }
}

/** 王冠1つ */
export function Crown({ done }: { readonly done: boolean }) {
  return (
    <span className={`crown ${done ? 'crown-done' : 'crown-empty'}`}>
      <Icon name="crown" />
    </span>
  )
}

/** カードの右の王冠3つ */
export function CrownRow({ missions }: { readonly missions: readonly MissionView[] }) {
  return (
    <span className="crown-row" aria-hidden="true">
      {missions.map((m, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: ミッションの並びは変わらない
        <span key={i} className={`crown ${m.done ? 'crown-done' : 'crown-empty'}`} />
      ))}
    </span>
  )
}

/** 王冠の数の読み上げ */
export function crownsLabel(missions: readonly MissionView[]): string {
  return say(STAGE.crownsLabel, { n: missions.filter((m) => m.done).length })
}

/**
 * ミッションの一覧（王冠と文を1行ずつ）。選んだカードの下と、クリアの画面で使う。
 * クリアの画面では、新しく取った王冠に「ゲット！」
 */
export function MissionList({
  missions,
  mode,
  className = '',
  style,
}: {
  readonly missions: readonly MissionView[]
  readonly mode: Mode
  readonly className?: string
  readonly style?: CSSProperties
}) {
  return (
    <ul className={`mission-list ${className}`} style={style}>
      {missions.map((m, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: ミッションの並びは変わらない
        <li key={i} className={m.done ? 'mission-done' : ''}>
          <Crown done={m.done} />
          <span className="mission-text ruby-lines">
            <Ruby text={missionText(m.mission)} mode={mode} />
          </span>
          {m.isNew ? (
            <em className="clr-new">
              <Ruby text={say(STAGE.missionNew)} mode={mode} />
            </em>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

/** 道中の進み具合の一言 */
function progressText(m: MissionNow): string {
  const p = m.progress
  switch (p.kind) {
    case 'count':
      return m.met ? say(STAGE.progressMet) : say(STAGE.progressCount, { n: p.now, total: p.need })
    case 'left':
      return p.left > 0 ? say(STAGE.progressLeft, { n: p.left }) : say(STAGE.progressOver)
    case 'noMiss':
      return p.ok ? say(STAGE.progressNoMissOk) : say(STAGE.progressOver)
    case 'hp':
      return p.ok ? say(STAGE.progressHpOk) : say(STAGE.progressHpLow)
  }
}

/** 道中の進み具合の札の色（よい・もう取れない・ふつう。色だけでなく文でも分かる） */
function progressTone(m: MissionNow): 'good' | 'bad' | '' {
  const p = m.progress
  if (m.met) return 'good'
  if ((p.kind === 'left' && p.left <= 0) || (p.kind === 'noMiss' && !p.ok)) return 'bad'
  if ((p.kind === 'noMiss' || p.kind === 'hp') && p.ok) return 'good'
  return ''
}

/** 道中のミッションの一覧（王冠は保存したもの、右に いまの進み具合） */
export function MissionProgressList({
  missions,
  mode,
}: {
  readonly missions: readonly MissionNow[]
  readonly mode: Mode
}) {
  return (
    <ul className="mission-list mission-list-sheet">
      {missions.map((m, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: ミッションの並びは変わらない
        <li key={i} className={m.done ? 'mission-done' : ''}>
          <Crown done={m.done} />
          <span className="mission-text ruby-lines">
            <Ruby text={missionText(m.mission)} mode={mode} />
          </span>
          <span className={`mission-prog ruby-lines mission-prog-${progressTone(m) || 'plain'}`}>
            <Ruby text={progressText(m)} mode={mode} />
          </span>
        </li>
      ))}
    </ul>
  )
}

/** ふわっと消えてから閉じる（消える演出の長さ。prefers-reduced-motion では すぐ） */
const CLOSE_MS = 180

/**
 * ミッションの札（M13 の 7.2。ユーザーの指摘で、カードの下に開く板から改めた）。
 * 画面の真ん中に ふわっと出る小さな窓。右上の［✕］か、窓の外を押すと ふわっと消える。
 * ステージ一覧（ミッション・記録・［スタート！］）と、戦闘・フィールド（いまの進み具合）で使う
 */
export function MissionSheet({
  title,
  onClose,
  children,
  banner,
  mark,
  journal = false,
}: {
  readonly title: ReactNode
  readonly onClose: () => void
  readonly children: ReactNode
  /** 見出しに敷く絵（ステージの道の絵・ボスの絵。カードと同じ。なければ窓の色だけ） */
  readonly banner?: ReactNode
  /** 見出しの左の印（カードと同じ番号の丸・「ボス」） */
  readonly mark?: ReactNode
  /** 闇の森の手帳の見た目にする */
  readonly journal?: boolean
}) {
  const [closing, setClosing] = useState(false)
  const close = () => {
    if (closing) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reduce) {
      onClose()
      return
    }
    setClosing(true)
    window.setTimeout(onClose, CLOSE_MS)
  }
  useDialogBack(close)
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 窓の外を押して閉じる（キーボードは［✕］と Esc）
    <div
      className={`qmodal msheet ${journal ? 'journal' : ''} ${closing ? 'msheet-closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <Window className="qmodal-win msheet-win" role="dialog" ariaModal>
        <div className={`msheet-head ${banner === undefined ? '' : 'msheet-head-art'}`}>
          {banner !== undefined ? (
            <div className="msheet-banner" aria-hidden="true">
              {banner}
            </div>
          ) : null}
          {mark !== undefined ? <span className="msheet-mark">{mark}</span> : null}
          <h2 className="msheet-title ruby-lines">{title}</h2>
          <button
            type="button"
            className="qmodal-x msheet-x"
            aria-label={toPlainText(say(COMMON.close))}
            onClick={close}
          >
            ✕
          </button>
        </div>
        {children}
      </Window>
    </div>
  )
}

/**
 * 道中の王冠の札（戦闘の右上・フィールドの上の帯。M13 の 7.2）。押すと、いまの進み具合の札が開く。
 * 王冠は、取ったもの（保存）と、この挑戦で もう満たした数えるものを金にする
 */
export function StageMissionsButton({
  missions,
  mode,
  guard,
}: {
  readonly missions: readonly MissionNow[]
  readonly mode: Mode
  readonly guard: (fn: () => void) => () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="mbtn"
        aria-label={`${toPlainText(say(STAGE.missionsOpen))} ${toPlainText(crownsLabel(missions))}`}
        onClick={guard(() => setOpen(true))}
      >
        <span>
          {missions.map((m, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: ミッションの並びは変わらない
            <Crown key={i} done={m.done || m.met} />
          ))}
          <small className="battle-goal">
            <Ruby text={say(STAGE.goal)} mode={mode} />{' '}
            {missions.filter((m) => m.done || m.met).length}/{missions.length}
          </small>
        </span>
      </button>
      {open ? (
        <MissionSheet
          title={<Ruby text={say(STAGE.missionsHead)} mode={mode} />}
          mark={<Icon name="crown" />}
          onClose={() => setOpen(false)}
        >
          <SheetDivider label={say(STAGE.missionsHead)} mode={mode} />
          <MissionProgressList missions={missions} mode={mode} />
          <p className="msheet-note ruby-lines">
            <Ruby text={say(STAGE.progressNote)} mode={mode} />
          </p>
        </MissionSheet>
      ) : null}
    </>
  )
}

/** 知らせを出しておく長さ（CSS の mtoast の長さと そろえる） */
const TOAST_MS = 2400

/**
 * 「ミッション たっせい！」の知らせ（数えるミッションを この挑戦で満たした瞬間。まだ王冠を取っていないものだけ）。
 * stageKey が変わったら（別のステージ・やり直し）数え直す。押せない
 */
export function MissionToast({
  missions,
  stageKey,
  mode,
}: {
  readonly missions: readonly MissionNow[] | null
  readonly stageKey: string
  readonly mode: Mode
}) {
  const prev = useRef<{ key: string; missions: readonly MissionNow[] | null } | null>(null)
  const [toast, setToast] = useState<{ index: number; seq: number } | null>(null)
  useEffect(() => {
    const before = prev.current
    prev.current = { key: stageKey, missions }
    if (before === null || before.key !== stageKey) return
    const met = newlyMet(before.missions, missions)
    const first = met[0]
    if (first === undefined) return
    setToast((t) => ({ index: first, seq: (t?.seq ?? 0) + 1 }))
  }, [missions, stageKey])
  useEffect(() => {
    if (toast === null) return
    const timer = window.setTimeout(() => setToast(null), TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [toast])
  const mission = toast === null ? undefined : missions?.[toast.index]
  if (toast === null || mission === undefined) return null
  return (
    <div key={toast.seq} className="mtoast ruby-lines" role="status">
      <Crown done />
      <Ruby text={say(STAGE.metToast)} mode={mode} />
    </div>
  )
}

/** 札の中の飾りの見出し（両側に金の線。ornament はエリアの葉の飾りなど。なければ菱形） */
export function SheetDivider({
  label,
  mode,
  ornament,
}: {
  readonly label: string
  readonly mode: Mode
  readonly ornament?: ReactNode
}) {
  const gem = ornament ?? <i className="msheet-gem" />
  return (
    <p className="msheet-divider ruby-lines">
      {gem}
      <Ruby text={label} mode={mode} />
      {gem}
    </p>
  )
}
