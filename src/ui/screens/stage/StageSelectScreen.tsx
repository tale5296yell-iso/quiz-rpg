// ステージ一覧の画面（M13 の D4）。地図の入り口を押すと、エリアの窓の代わりにこの画面へ切り替わる。
// 上の帯：エリアの名前・テーマの一言（エリアの窓の中身を移した。つぎの目標は地図の下の帯にあるので、ここには出さない）。
// 真ん中：ステージを縦に並べたカード（ユーザーの指摘で、道のように並べた丸い札から改めた。モバイルの RPG・
//   パズルで定番の「章・ステージのカードの一覧」）。カードには、そのステージの道の絵を敷き、番号・クリアの印・
//   記録（何問でクリア・コンボ）・次に遊ぶ所の札を入れる。最後はボスのカード（ボスの絵がのぞく。まだ行けなければ影）。
//   1回目のタップで選ぶ（枠が光り、カードの下にミッションが開く）。選んだカードをもう一度タップすると始まる
//   （ユーザーの指摘：［行く！］を押す手間をなくす）。まだの所も選べてミッションは見えるが、始まらない。
//   最初は一番奥（このエリアに run があれば、そのステージ）。
// 下：［地図へ］。判断は stageView（純粋関数）。
// 背景はエリアの戦闘の背景（カードが読めるよう暗くする）。カードが収まらなければ一覧だけスクロールする（選んだカードを見える所へ）。

import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { MAP, OUTCOME, STAGE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { areaSheetArt, backdropUrl, battleBackdrop, monsterArtView } from '../../view/artView.ts'
import { type StageChip, stageAction, stageSelectView } from '../../view/stageView.ts'
import { ForestSprig, Motif, themeOf } from '../map/AreaSheet.tsx'
import { enterStage, type PlayProps } from '../shared.ts'
import { CrownRow, crownsLabel, MissionList } from './Missions.tsx'

export function StageSelectScreen(props: PlayProps) {
  const { state, save, ctx, dispatch, guard, fixedSeed } = props
  const mode = save.profile.display
  const area = state.stageAreaId === null ? undefined : ctx.index.areaById.get(state.stageAreaId)
  const view = area === undefined ? null : stageSelectView(save, area)
  const [selected, setSelected] = useState<number | null>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const index = selected ?? view?.defaultIndex ?? 0
  // 選んだカード（と下のミッション）を見える所へ
  useEffect(() => {
    const li = listRef.current?.querySelector<HTMLElement>(`[data-li="${index}"]`)
    li?.scrollIntoView?.({ block: 'nearest' })
  }, [index])
  if (area === undefined || view === null) return null
  const cardField = area.stages[0]?.field
  const action = stageAction(view, index, save)
  const theme = themeOf(area.id)
  const sheetArt = areaSheetArt(area, ctx.content.art, ART_URLS)
  const backdrop = battleBackdrop(area, false, ctx.content.art)
  const bgUrl = backdropUrl(backdrop.name, ART_URLS)
  const bossBackdrop = battleBackdrop(area, true, ctx.content.art)
  const boss = ctx.index.monsterById.get(area.bossId)
  const bossArt =
    boss === undefined ? null : monsterArtView(boss.art, ctx.content.art, ART_URLS, [])
  const toMap = () => dispatch({ type: 'navigate', route: 'map', now: Date.now() })
  const go = () => {
    if (action === 'continue') dispatch({ type: 'navigate', route: 'play', now: Date.now() })
    else if (action === 'enter' || action === 'switch')
      enterStage(dispatch, save, area.id, index, fixedSeed, action === 'switch')
  }
  // 1回目は選ぶ、選んだカードをもう一度で始める
  const tap = (i: number) => {
    if (i === index) go()
    else setSelected(i)
  }
  const hint = !view.stages[index]?.reachable
    ? say(STAGE.locked)
    : view.blocked
      ? say(MAP.blocked)
      : action === 'continue'
        ? say(STAGE.tapToContinue)
        : action === 'none'
          ? null
          : say(STAGE.tapToStart)

  return (
    <main className="q-screen q-root stage-screen">
      <div className="over-bg" aria-hidden="true">
        {bgUrl !== null ? (
          <img
            src={bgUrl}
            alt=""
            draggable={false}
            style={{ objectPosition: `50% ${Math.round(backdrop.focusY * 100)}%` }}
          />
        ) : null}
      </div>
      <div className="stage-body">
        {/* 上の帯：エリアの窓の中身（名前・テーマの一言・つぎの目標） */}
        <Window
          className={`sheetm stage-head ${theme === null ? '' : `at at-${theme}`} ${sheetArt === null ? '' : 'sheetm-has-art'}`}
          style={
            sheetArt === null
              ? undefined
              : ({ '--sheet-url': `url(${sheetArt.url})` } as CSSProperties)
          }
        >
          {sheetArt === null && theme === 'forest' ? (
            <>
              <ForestSprig side="l" />
              <ForestSprig side="r" />
            </>
          ) : null}
          <h1 className="sheetm-title ruby-lines">
            {theme === null ? null : <Motif theme={theme} />}
            <Ruby text={area.name} mode={mode} />
            {theme === null ? null : <Motif theme={theme} />}
          </h1>
          <p className="sheetm-hint ruby-lines">
            <Ruby
              text={say(MAP.theme, {
                genre: view.theme.map((g) => say(GENRE_TEXT[g].name)).join('・'),
              })}
              mode={mode}
            />
          </p>
        </Window>

        {/* ステージのカード（下から上へ登る：ステージ1が一番下、ボスが一番上。ユーザーの指摘）。
            ボスでないカードの絵は、エリアの最初のステージの道の絵にそろえる（ユーザーの指摘） */}
        <ol className="stage-list" ref={listRef}>
          {view.stages.map((chip) => {
            const art = chip.boss
              ? backdropUrl(bossBackdrop.name, ART_URLS)
              : backdropUrl(cardField, ART_URLS)
            const focusY = chip.boss
              ? bossBackdrop.focusY
              : fieldFocusY(cardField, ctx.content.art.backdrops)
            return (
              <li key={chip.index} data-li={chip.index}>
                <StageCard
                  chip={chip}
                  art={art}
                  focusY={focusY}
                  bossUrl={chip.boss && bossArt?.kind === 'image' ? bossArt.base : null}
                  selected={chip.index === index}
                  here={chip.index === view.runStageIndex}
                  hint={chip.index === index ? hint : null}
                  mode={mode}
                  onSelect={guard(() => tap(chip.index))}
                />
                {/* 選んだカードの下に開くミッション（ユーザーの指摘） */}
                {chip.index === index ? (
                  <div className="stage-panel">
                    <p className="stage-panel-head ruby-lines">
                      <Ruby text={say(STAGE.missionsHead)} mode={mode} />
                    </p>
                    <MissionList missions={chip.missions} mode={mode} />
                    {hint !== null ? (
                      <p
                        className={`stage-panel-hint ruby-lines ${action === 'none' ? '' : 'stage-panel-go'}`}
                      >
                        <Ruby text={hint} mode={mode} />
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </li>
            )
          })}
        </ol>

        <div className="stage-btns">
          <CmdButton onClick={guard(toMap)}>
            <Icon name="home" />
            <Ruby text={say(STAGE.back)} mode={mode} />
          </CmdButton>
        </div>
      </div>
    </main>
  )
}

/** 道の絵を見せる高さ（消失点のあたり。絵がなければ真ん中） */
function fieldFocusY(
  name: string | undefined,
  backdrops: PlayProps['ctx']['content']['art']['backdrops'],
): number {
  const found = name === undefined ? undefined : backdrops[name]
  return found?.kind === 'field' ? found.vanish[1] : 0.5
}

/** ステージのカード：道の絵・番号（ボスは「ボス」、まだなら錠）・名前と札・記録か一言・ミッションの王冠3つ */
function StageCard({
  chip,
  art,
  focusY,
  bossUrl,
  selected,
  here,
  hint,
  mode,
  onSelect,
}: {
  readonly chip: StageChip
  readonly art: string | null
  readonly focusY: number
  readonly bossUrl: string | null
  readonly selected: boolean
  readonly here: boolean
  /** 選んだカードの一言（もう一度 タップで…。読み上げに足す） */
  readonly hint: string | null
  readonly mode: PlayProps['mode']
  readonly onSelect: () => void
}) {
  const label = chip.boss ? say(STAGE.bossStage) : say(STAGE.name, { n: chip.index + 1 })
  const rec = chip.record
  const badge = here ? say(STAGE.hereBadge) : chip.next ? say(STAGE.nextBadge) : null
  const sub = !chip.reachable
    ? say(STAGE.locked)
    : rec !== null
      ? null
      : chip.cleared
        ? say(STAGE.clearedMark)
        : say(STAGE.notCleared)
  const marks = [
    chip.reachable ? null : say(STAGE.lockedMark),
    chip.cleared ? say(STAGE.clearedMark) : null,
    crownsLabel(chip.missions),
    rec === null || rec.fewestQuestions === null
      ? null
      : say(STAGE.rowFewest, { n: rec.fewestQuestions }),
    rec === null ? null : say(STAGE.rowCombo, { n: rec.bestCombo }),
  ].filter((m): m is string => m !== null)
  const classes = [
    'stage-card',
    chip.boss ? 'stage-card-boss' : '',
    chip.reachable ? '' : 'stage-card-locked',
    chip.cleared ? 'stage-card-cleared' : '',
    selected ? 'stage-card-selected' : '',
  ].join(' ')
  return (
    <button
      type="button"
      data-stage={chip.index}
      className={classes}
      aria-pressed={selected}
      aria-label={[
        label,
        ...(badge === null ? [] : [badge]),
        ...marks,
        ...(hint === null ? [] : [hint]),
      ]
        .map((t) => toPlainText(t))
        .join(' ')}
      onClick={onSelect}
    >
      {art !== null ? (
        <img
          className="stage-card-art"
          src={art}
          alt=""
          draggable={false}
          style={{ objectPosition: `50% ${Math.round(focusY * 100)}%` }}
        />
      ) : null}
      {bossUrl !== null ? (
        <img
          className={`stage-card-boss-art ${chip.reachable ? '' : 'stage-card-shadow'}`}
          src={bossUrl}
          alt=""
          draggable={false}
        />
      ) : null}
      <span className="stage-card-num" aria-hidden="true">
        {!chip.reachable ? (
          <Icon name="lock" />
        ) : chip.boss ? (
          <b className="stage-card-bossmark ruby-lines">
            <Ruby text={say(OUTCOME.boss)} mode={mode} />
          </b>
        ) : (
          <b>{chip.index + 1}</b>
        )}
      </span>
      <span className="stage-card-text" aria-hidden="true">
        <span className="stage-card-head">
          <b className="stage-card-name ruby-lines">
            <Ruby text={label} mode={mode} />
          </b>
          {badge !== null ? (
            <span className="stage-card-badge ruby-lines">
              <Ruby text={badge} mode={mode} />
            </span>
          ) : null}
        </span>
        <span className="stage-card-sub ruby-lines">
          {sub !== null ? (
            <Ruby text={sub} mode={mode} />
          ) : rec !== null ? (
            <>
              {rec.fewestQuestions !== null ? (
                <span className="stage-card-rec">
                  <Ruby text={say(STAGE.rowFewest, { n: rec.fewestQuestions })} mode={mode} />
                </span>
              ) : null}
              <span className="stage-card-rec">
                <Icon name="combo" />
                <Ruby text={say(STAGE.rowCombo, { n: rec.bestCombo })} mode={mode} />
              </span>
            </>
          ) : null}
        </span>
      </span>
      <CrownRow missions={chip.missions} />
    </button>
  )
}
