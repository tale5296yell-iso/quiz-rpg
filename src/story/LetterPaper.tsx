// お父さんの手紙の画面（M22 の D5）。机の上の古い紙に、手書きの字。
// 字は2つの層：インクの層（SVG フィルターで線のふちをゆらす）と、ふりがなの層（活字。ゆがませない）。
// 読み上げには全文をそのまま渡す。読んでいる間は曲を小さくする。

import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import type { DisplayMode } from '../game/types.ts'
import { STORY_LABEL, type StoryLetter } from '../text/story.ts'
import { CmdButton } from '../ui/components/CmdButton.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { duckBgm } from '../ui/sound/player.ts'
import { type Hand, type HandLine, handForLetter, handLines } from './handwriting.ts'

/** 読んでいる間、曲を下げておく長さ（閉じたら戻す） */
const READ_MS = 600_000
/** 紙の下まで読んだとみなす残り（px） */
const MORE_SLACK_PX = 12

export function LetterPaper({
  letter,
  mode,
  heading,
  hideHeading = false,
  logButton,
  closing = false,
  onClose,
}: {
  readonly letter: StoryLetter
  readonly mode: DisplayMode
  readonly heading: string
  readonly hideHeading?: boolean
  readonly logButton?: ReactNode
  /** 机ごと片づけている間（会話の場面で、次の窓へ進むとき） */
  readonly closing?: boolean
  readonly onClose: () => void
}) {
  useEffect(() => {
    duckBgm(READ_MS)
    return () => duckBgm(200)
  }, [])
  const desk = useRef<HTMLDivElement>(null)
  // 小さい画面で紙に続きがあるとき、下に「▼」を出す
  const [more, setMore] = useState(false)
  useEffect(() => {
    const paper = desk.current?.querySelector('.lt-paper')
    if (paper === null || paper === undefined) return
    const check = () =>
      setMore(paper.scrollHeight - paper.clientHeight - paper.scrollTop > MORE_SLACK_PX)
    const watch = new ResizeObserver(check)
    watch.observe(paper)
    const text = paper.querySelector('.lt-text')
    if (text !== null) watch.observe(text)
    paper.addEventListener('scroll', check, { passive: true })
    return () => {
      watch.disconnect()
      paper.removeEventListener('scroll', check)
    }
  }, [])
  const band = !hideHeading && (
    <p className="lt-band ruby-lines">
      <Ruby text={heading} mode={mode} />
    </p>
  )
  return (
    <div
      ref={desk}
      className={`lt-desk ${closing ? 'lt-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={toPlainText(heading)}
    >
      {logButton ? (
        <div className="lt-log-head">
          {logButton}
          {band}
        </div>
      ) : (
        band
      )}
      <LetterSheet letter={letter} mode={mode} />
      <div className="lt-foot">
        {more ? (
          <i className="lt-more" aria-hidden="true">
            ▼
          </i>
        ) : null}
        <CmdButton variant="primary" wide onClick={onClose}>
          <Ruby text={STORY_LABEL.letterClose} mode={mode} />
        </CmdButton>
      </div>
    </div>
  )
}

/** 線のふちをゆらすフィルター（display: none にすると効かないブラウザがある） */
function InkFilter({
  id,
  hand,
  bleed,
}: {
  readonly id: string
  readonly hand: Hand
  readonly bleed: boolean
}) {
  return (
    <svg width="0" height="0" className="lt-defs" aria-hidden="true">
      <defs>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence
            type="fractalNoise"
            baseFrequency={hand.grain}
            numOctaves="2"
            seed="3"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale={hand.edge}
            xChannelSelector="R"
            yChannelSelector="G"
            result="ink"
          />
          {bleed && (
            <>
              <feGaussianBlur in="ink" stdDeviation="1.4" result="bleed" />
              <feMerge>
                <feMergeNode in="bleed" />
                <feMergeNode in="ink" />
              </feMerge>
            </>
          )}
        </filter>
      </defs>
    </svg>
  )
}

/** 紙と字だけ（?story でも使う） */
export function LetterSheet({
  letter,
  mode,
  excerpt,
}: {
  readonly letter: StoryLetter
  readonly mode: DisplayMode
  readonly excerpt?: { from: string; count?: number }
}) {
  const hand = handForLetter(letter)
  // 字の形は全文中の位置で決まる。筆跡を作ってから該当する行だけを抜き出す。
  const start = excerpt ? letter.lines.indexOf(excerpt.from) : 0
  const end = excerpt?.count === undefined ? letter.lines.length : start + excerpt.count
  const lines = handLines(letter.lines, hand).slice(start, end)
  // 一覧と開いた手紙とで、筆跡が同じでもにじみの有無が違うことがある。
  const filterId = `lt-ink-${useId()}`
  return (
    <div className={letter.sandy ? 'lt-paper lt-sandy' : 'lt-paper'}>
      <div className="sr-only">
        {letter.lines.slice(start, end).map((line, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 空行を含む手紙の順序は固定
          <p key={index}>{toPlainText(line)}</p>
        ))}
      </div>
      <InkFilter id={filterId} hand={hand} bleed={letter.sandy === true} />
      <div
        className="lt-text"
        data-long={letter.chapter >= 13 || undefined}
        data-friend={letter.stage === 'friend' || undefined}
        aria-hidden="true"
        style={{ fontSize: `${hand.size}px` }}
      >
        <div className="lt-ink" style={{ filter: `url(#${filterId})` }}>
          <Lines lines={lines} mode={mode} />
        </div>
        {mode === 'kanji' ? null : (
          <div className="lt-ruby">
            <Lines lines={lines} mode={mode} />
          </div>
        )}
      </div>
    </div>
  )
}

function Lines({
  lines,
  mode,
}: {
  readonly lines: readonly HandLine[]
  readonly mode: DisplayMode
}) {
  return lines.map((line, i) => (
    <p
      // biome-ignore lint/suspicious/noArrayIndexKey: 手紙の行は動かない
      key={i}
      className={line.sign ? 'lt-line lt-sign' : 'lt-line'}
      style={{ transform: `rotate(${line.slope.toFixed(2)}deg)`, paddingLeft: line.indent }}
    >
      {line.words.map((word, w) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 手紙の語は動かない
        <span key={w} className="lt-word">
          {word.map((group, g) => {
            const glyphs = group.glyphs.map((x, k) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: 手紙の字は動かない
                key={k}
                className="lt-ch"
                data-stop={'、。！？）」』'.includes(x.ch) || undefined}
                style={
                  {
                    '--pen': `${x.stroke.toFixed(2)}px`,
                    transform: `translateY(${x.rise.toFixed(2)}px) rotate(${x.tilt.toFixed(2)}deg) scale(${x.scale.toFixed(3)})`,
                    marginRight: `${x.gap.toFixed(3)}em`,
                  } as CSSProperties
                }
              >
                {x.ch}
              </span>
            ))
            return group.ruby === null || mode === 'kanji' ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: 手紙の字は動かない
              <span key={g}>{glyphs}</span>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: 手紙の字は動かない
              <ruby key={g}>
                {glyphs}
                <rt>{group.ruby}</rt>
              </ruby>
            )
          })}
        </span>
      ))}
    </p>
  ))
}
