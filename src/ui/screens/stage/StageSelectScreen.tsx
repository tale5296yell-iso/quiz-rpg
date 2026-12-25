// ステージ一覧の画面（M13 の D4）。地図の入り口を押すと、エリアの窓の代わりにこの画面へ切り替わる。
// 上の帯：エリアの名前・テーマの一言（エリアの窓の中身を移した。つぎの目標は地図の下の帯にあるので、ここには出さない）。
// 闇の森は地図の木札を押すと、目標と記録をまとめた手帳が開く。
// 真ん中：ステージを縦に並べたカード（ユーザーの指摘で、道のように並べた丸い札から改めた。モバイルの RPG・
//   パズルで定番の「章・ステージのカードの一覧」）。カードには、そのステージの道の絵を敷き、番号・クリアの印・
//   記録（何問でクリア・コンボ）・次に遊ぶ所の札を入れる。最後はボスのカード（ボスの絵がのぞく。初クリアまでは影）。
//   カードを押すと、画面の真ん中に「ステージの札」が ふわっと開く（ミッション3つ・記録・つれていく 仲間・［スタート！］。
//   仲間の欄は M19 の D10：顔を押して3匹まで選ぶ。前回の顔ぶれが入っている）。
//   ［✕］か札の外を押すと閉じる（ユーザーの指摘：カードの下に開く板は大きすぎた。2回目に押すのは大きなボタン）。
//   まだの所も札は開いてミッションは見えるが、ボタンの代わりに一言。光っているカードは、最後に押したカード
//   （最初は一番奥。このエリアに run があれば、そのステージ）。
// 下：［地図へ］、ぬしに勝ったら［修行］、［呼び笛］（M20 の D3。笛をもらっていて、このエリアで倒した子がいるとき。かけらの数と、吹けない理由）。
// 判断は stageView・trainingView・whistleView（純粋関数）。
// 背景はエリアの戦闘の背景（カードが読めるよう暗くする）。カードが入りきらないときは一覧だけをスクロールし、
// 開いたときに光っているカードが見える所まで送る（いその指摘 2026-12-16：6ステージのエリアでステージ1が見えなかった）。

import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import { stageNumber } from '../../../game/stages.ts'
import { say } from '../../../text/entry.ts'
import { MAP, OUTCOME, STAGE, TRAINING, WHISTLE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { GenreIcon, Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { areaSeed } from '../../device/ids.ts'
import { playKey } from '../../state/appState.ts'
import {
  areaSheetArt,
  backdropUrl,
  battleBackdrop,
  hasLowFace,
  monsterArtView,
} from '../../view/artView.ts'
import { companionsView } from '../../view/companionsView.ts'
import { stageRoute } from '../../view/stageRoute.ts'
import {
  partyLevelNow,
  partyPickView,
  partyToSave,
  pickRefused,
  type StageChip,
  stageAction,
  stageGuideView,
  stageSelectView,
  togglePick,
} from '../../view/stageView.ts'
import { trainingCardView } from '../../view/trainingView.ts'
import { starFill, whistleButtonView, whistleConfirmView } from '../../view/whistleView.ts'
import { CompanionDetail } from '../CompanionDetail.tsx'
import { ForestSprig, Motif, themeOf } from '../map/AreaSheet.tsx'
import { enterStage, enterTraining, type PlayProps, sendGame } from '../shared.ts'
import { WhistleConfirmSheet } from '../whistle/WhistleConfirmSheet.tsx'
import { WhistleIcon } from '../whistle/WhistleIcon.tsx'
import { JournalPage } from './JournalPage.tsx'
import { CrownRow, crownsLabel, MissionList, MissionSheet, SheetDivider } from './Missions.tsx'
import { PartyPicker } from './PartyPicker.tsx'
import { PartySlots } from './PartySlots.tsx'
import { RouteMarker, StageRoute } from './StageRoute.tsx'
import { StageSwitchConfirm } from './StageSwitchConfirm.tsx'
import { TrainingCard } from './TrainingCard.tsx'
import { TrainingSheet } from './TrainingSheet.tsx'

export function StageSelectScreen(props: PlayProps) {
  const { state, save, ctx, dispatch, guard, fixedSeed, story } = props
  const mode = save.profile.display
  const area = state.stageAreaId === null ? undefined : ctx.index.areaById.get(state.stageAreaId)
  const view = area === undefined ? null : stageSelectView(save, area, ctx)
  // 目安 Lv と並べる、今の顔ぶれの平均 Lv（M25 の D6）
  const partyLevel = partyLevelNow(save, ctx.balance)
  const [selected, setSelected] = useState<number | null>(null)
  // 開いている札（ステージの番号か、修行。null は閉じている）
  const [open, setOpen] = useState<number | 'training' | null>(null)
  // 選んでいる顔ぶれ（null は前回の顔ぶれのまま。表示だけの一時的な状態。［スタート！］で送る）
  // 修行の札で選んだ顔ぶれ（いつもの顔ぶれとは別。保存しない。M21 の D2）
  const [trainPicked, setTrainPicked] = useState<readonly string[] | null>(null)
  // 満員のときに押した子（知らせを出す。どの札で押したかも持つ）
  const [refused, setRefused] = useState<{
    readonly stage: number | 'training' | null
    readonly id: string
  } | null>(null)
  // 顔ぶれを選ぶ窓（M20 の D8）
  const [pickerOpen, setPickerOpen] = useState(false)
  /** 選ぶ窓で長押しした子（詳しい窓を重ねて開く。いその指摘 2026-12-12） */
  const [detailId, setDetailId] = useState<string | null>(null)
  /** 笛を吹く前の確かめの窓（いその指摘 2026-12-12：押すとすぐ吹けて、誤タップが怖い） */
  const [confirmBlow, setConfirmBlow] = useState(false)
  const [confirmSwitch, setConfirmSwitch] = useState(false)
  const [routeFailed, setRouteFailed] = useState(false)
  const route = area === undefined ? null : stageRoute(area, routeFailed)
  const listRef = useRef<HTMLOListElement>(null)
  // 開いたときに一度だけ、光っているカードが見える所まで一覧を送る（入りきるときは動かない）
  useEffect(() => {
    if (route === null)
      listRef.current?.querySelector('.stage-card-selected')?.scrollIntoView({ block: 'nearest' })
  }, [route])
  const refusedId = refused !== null && refused.stage === open ? refused.id : null
  if (area === undefined || view === null) return null
  const training = trainingCardView(save, area, ctx)
  const inTraining = open === 'training'
  const index = (inTraining ? null : open) ?? selected ?? view.defaultIndex
  // 修行の道の絵は、最後のステージの絵（FieldStage と同じ）
  const trainingField = area.stages.at(-1)?.fields?.[0]
  const action = stageAction(view, index, save)
  const pick = inTraining
    ? partyPickView(save, area, null, trainPicked, ctx)
    : partyPickView(save, area, index, null, ctx)
  const theme = themeOf(area.id)
  const sheetArt = areaSheetArt(area, ctx.content.art, ART_URLS)
  const backdrop = battleBackdrop(area, false, ctx.content.art)
  const bgUrl = backdropUrl(backdrop.name, ART_URLS)
  const boss = ctx.index.monsterById.get(area.bossId)
  const bossArt =
    boss === undefined ? null : monsterArtView(boss.art, ctx.content.art, ART_URLS, [])
  const bossLow = boss !== undefined && hasLowFace(boss.art, ctx.content.art)
  // ぬしに至る道まで、実際に歩く絵を各カードと札に使う。
  const artOf = (chip: StageChip) => {
    const field = area.stages[chip.index]?.fields?.[0]
    return {
      art: backdropUrl(field, ART_URLS),
      focusY: fieldFocusY(field, ctx.content.art.backdrops),
    }
  }
  const bossUrlOf = (chip: StageChip) =>
    chip.boss && bossArt?.kind === 'image' ? bossArt.still : null
  const toMap = () => dispatch({ type: 'navigate', route: 'map', now: Date.now() })
  const whistle = whistleButtonView(save, area, ctx)
  const blown =
    state.whistleSeen === playKey(save) && save.events.some((e) => e.type === 'whistleBlown')
  const blow = () =>
    sendGame(dispatch, save, [
      { type: 'blowWhistle', areaId: area.id, seed: areaSeed(fixedSeed, save.eventSeq) },
    ])
  const go = () => {
    if (action === 'continue') dispatch({ type: 'navigate', route: 'play', now: Date.now() })
    else if (action === 'switch') setConfirmSwitch(true)
    else if (action === 'enter') enterStage(dispatch, save, area.id, index, fixedSeed, pick.party)
  }
  // カードを押すと札を開く（光るカードも、押したカードにする）
  const tap = (i: number) => {
    setSelected(i)
    setOpen(i)
  }
  const goTraining = () => {
    if (training?.state === 'continue')
      dispatch({ type: 'navigate', route: 'play', now: Date.now() })
    else enterTraining(dispatch, save, area.id, fixedSeed, pick.party)
  }
  const sheetChip = open === null || open === 'training' ? undefined : view.stages[open]
  const journal = route !== null && sheetChip !== undefined
  const partySlots = (
    <PartySlots
      journal={journal}
      list={pick.list}
      party={pick.party}
      max={pick.max}
      catalog={ctx.content.art}
      mode={mode}
      onOpen={guard(() => setPickerOpen(true))}
    />
  )
  // 長押しした子の詳しい窓。「連れている」の札は、いま選んでいる顔ぶれで決める
  const detailBase =
    detailId === null
      ? null
      : (companionsView(save, ctx)
          .groups.flatMap((g) => g.cards)
          .find((c) => c.id === detailId) ?? null)
  const detailCard =
    detailBase === null ? null : { ...detailBase, inParty: pick.party.includes(detailBase.id) }
  // 札の下の一言（始められないとき）
  const note = !sheetChip?.reachable
    ? say(STAGE.locked)
    : view.runTraining || view.blocked
      ? say(TRAINING.runFirst)
      : action === 'none'
        ? say(STAGE.pendingResult)
        : null
  const showParty = action !== 'continue' && note === null && pick.list.length > 0
  const run = save.run
  const from = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  const fromIndex = run === null ? null : stageNumber(run)

  const cards = view.stages.map((chip) => {
    const { art, focusY } = artOf(chip)
    const point = route?.[chip.index]
    return (
      // 見た目は上から ボス → … → ステージ1（下から登る）。DOM の順はステージ1が先
      <li
        key={chip.index}
        style={
          point === undefined ? { order: -chip.index } : { left: `${point.x}%`, top: `${point.y}%` }
        }
        className={
          point === undefined ? undefined : point.x > 50 ? 'route-pin route-right' : 'route-pin'
        }
      >
        <StageCard
          chip={chip}
          onRoute={point !== undefined}
          art={art}
          focusY={focusY}
          bossUrl={bossUrlOf(chip)}
          bossLow={bossLow}
          selected={chip.index === index}
          runStageIndex={view.runStageIndex}
          guide={stageGuideView(chip.guide, partyLevel)}
          mode={mode}
          onSelect={guard(() => tap(chip.index))}
        />
      </li>
    )
  })

  return (
    <main className={`q-screen q-root stage-screen ${theme === null ? '' : `st-${theme}`}`}>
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
      <div className={route === null ? 'stage-body' : 'stage-body stage-body-route'}>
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
            {theme === null || route !== null ? null : <Motif theme={theme} />}
            <Ruby text={area.name} mode={mode} />
            {theme === null || route !== null ? null : <Motif theme={theme} />}
          </h1>
          <p className="sheetm-hint ruby-lines">
            <Ruby text={view.themeHint} mode={mode} />
          </p>
        </Window>

        {route !== null ? (
          <StageRoute onError={() => setRouteFailed(true)}>{cards}</StageRoute>
        ) : (
          <ol className="stage-list" ref={listRef}>
            {cards}
          </ol>
        )}

        <div className="stage-btns">
          <CmdButton onClick={guard(toMap)}>
            {route === null ? (
              <Icon name="home" />
            ) : (
              <span className="route-back" aria-hidden="true" />
            )}
            <Ruby text={say(STAGE.back)} mode={mode} />
          </CmdButton>
          {training !== null ? (
            <TrainingCard view={training} mode={mode} onOpen={guard(() => setOpen('training'))} />
          ) : null}
          {whistle !== null ? (
            <CmdButton
              variant={whistle.block === null ? 'primary' : undefined}
              disabled={whistle.block !== null}
              glow={whistle.block === null}
              className="stage-whistle"
              onClick={guard(() => setConfirmBlow(true))}
            >
              <span className="stage-action-main">
                {story === null ? (
                  <WhistleIcon />
                ) : (
                  // 吹いた直後は、空になった星が残りの かけらで満ち直す
                  <story.WhistleStar
                    key={blown ? 'refill' : 'now'}
                    fill={starFill(save, ctx)}
                    {...(blown ? { from: 0 } : {})}
                  />
                )}
                <Ruby text={say(WHISTLE.button)} mode={mode} />
              </span>
              <span className="stage-action-note ruby-lines">
                <Ruby
                  text={
                    whistle.block === 'run'
                      ? say(WHISTLE.runBlocked)
                      : whistle.block === 'shards'
                        ? say(WHISTLE.need, { n: whistle.need })
                        : say(WHISTLE.shards, { n: whistle.shards })
                  }
                  mode={mode}
                />
              </span>
            </CmdButton>
          ) : null}
        </div>
      </div>

      {/* ステージの札：ミッション・記録・［スタート！］（M13 の 7.2） */}
      {sheetChip !== undefined ? (
        <MissionSheet
          key={sheetChip.index}
          journal={journal}
          title={
            <>
              <span className={journal ? 'journal-number' : undefined}>
                <Ruby
                  text={
                    sheetChip.boss
                      ? say(STAGE.bossStage)
                      : say(STAGE.name, { n: sheetChip.index + 1 })
                  }
                  mode={mode}
                />
              </span>
              {sheetChip.name !== null ? (
                <span className="msheet-stage-name">
                  <Ruby text={sheetChip.name} mode={mode} />
                </span>
              ) : null}
              {journal && sheetChip.guide !== null ? (
                <small className="journal-level">
                  <Ruby text={say(STAGE.guideLevel, { n: sheetChip.guide })} mode={mode} />
                </small>
              ) : null}
            </>
          }
          onClose={() => setOpen(null)}
          banner={
            <SheetBanner
              chip={sheetChip}
              {...artOf(sheetChip)}
              bossUrl={bossUrlOf(sheetChip)}
              bossLow={bossLow}
            />
          }
          mark={journal ? undefined : <StageMark chip={sheetChip} mode={mode} />}
        >
          {journal ? (
            <div className="journal-body">
              <JournalPage chip={sheetChip} mode={mode} />
              {showParty ? partySlots : null}
            </div>
          ) : (
            <>
              <SheetDivider
                label={say(STAGE.goal)}
                mode={mode}
                ornament={theme === null ? undefined : <Motif theme={theme} />}
              />
              <MissionList
                missions={sheetChip.missions}
                mode={mode}
                className="mission-list-sheet"
              />
              {sheetChip.record !== null ? (
                <SheetDivider label={say(STAGE.recordsHead)} mode={mode} />
              ) : null}
              {sheetChip.record !== null ? (
                <p className="msheet-rec ruby-lines">
                  {sheetChip.record.fewestQuestions !== null ? (
                    <span>
                      <Icon name="flag" />
                      <Ruby
                        text={say(STAGE.rowFewest, { n: sheetChip.record.fewestQuestions })}
                        mode={mode}
                      />
                    </span>
                  ) : null}
                  <span>
                    <Icon name="combo" />
                    <Ruby
                      text={say(STAGE.rowCombo, { n: sheetChip.record.bestCombo })}
                      mode={mode}
                    />
                  </span>
                </p>
              ) : null}
              {/* つれていく 仲間（続きから遊ぶときと、仲間0匹のときは出さない） */}
              {showParty ? (
                <>
                  <div className="party-hint">
                    <span aria-hidden="true">
                      {view.theme.map((g) => (
                        <GenreIcon key={g} genre={g} />
                      ))}
                    </span>
                    <Ruby text={view.themeHint} mode={mode} />
                  </div>
                  {partySlots}
                </>
              ) : null}
            </>
          )}
          {action !== 'continue' && note === null && !pick.canStart ? (
            <p className="msheet-note ruby-lines">
              <Ruby text={say(STAGE.partyEmpty)} mode={mode} />
            </p>
          ) : note !== null || action === 'none' ? (
            note !== null ? (
              <p className="msheet-note ruby-lines">
                <Ruby text={note} mode={mode} />
              </p>
            ) : null
          ) : (
            <CmdButton variant="primary" go wide onClick={guard(go)}>
              <Ruby text={say(action === 'continue' ? MAP.continue : STAGE.start)} mode={mode} />
            </CmdButton>
          )}
        </MissionSheet>
      ) : null}
      {confirmSwitch && action === 'switch' && fromIndex !== null && from !== undefined ? (
        <StageSwitchConfirm
          area={from}
          index={fromIndex}
          mode={mode}
          onCancel={() => setConfirmSwitch(false)}
          onConfirm={() => {
            setConfirmSwitch(false)
            enterStage(dispatch, save, area.id, index, fixedSeed, pick.party, true)
          }}
        />
      ) : null}
      {inTraining && training !== null ? (
        <TrainingSheet
          view={training}
          canStart={pick.canStart}
          banner={
            <TrainingBanner
              art={backdropUrl(trainingField, ART_URLS)}
              focusY={fieldFocusY(trainingField, ctx.content.art.backdrops)}
            />
          }
          party={pick.list.length > 0 ? partySlots : null}
          catalog={ctx.content.art}
          mode={mode}
          onGo={guard(goTraining)}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {pickerOpen && (sheetChip !== undefined || inTraining) ? (
        <PartyPicker
          training={inTraining}
          list={pick.list}
          party={pick.party}
          max={pick.max}
          refusedId={refusedId}
          catalog={ctx.content.art}
          mode={mode}
          onToggle={(id) => {
            if (pickRefused(pick.party, id)) {
              setRefused({ stage: open, id })
              return
            }
            setRefused(null)
            if (inTraining) setTrainPicked(togglePick(pick.party, id))
            else
              dispatch({
                type: 'setParty',
                party: partyToSave(save.progress.party, togglePick(pick.party, id), pick.watching),
                now: Date.now(),
              })
          }}
          onClose={() => {
            setRefused(null)
            setPickerOpen(false)
          }}
          onDetail={setDetailId}
        />
      ) : null}
      {pickerOpen && detailCard !== null ? (
        <CompanionDetail
          card={detailCard}
          catalog={ctx.content.art}
          mode={mode}
          className="pp-detail"
          onClose={() => setDetailId(null)}
        />
      ) : null}
      {confirmBlow && whistle !== null && whistle.block === null ? (
        <WhistleConfirmSheet
          view={whistleConfirmView(save, area, ctx)}
          catalog={ctx.content.art}
          mode={mode}
          story={story}
          onCancel={() => setConfirmBlow(false)}
          onGo={guard(() => {
            setConfirmBlow(false)
            blow()
          })}
        />
      ) : null}
    </main>
  )
}

/** 修行の札の見出しに敷く道の絵 */
function TrainingBanner({ art, focusY }: { readonly art: string | null; readonly focusY: number }) {
  return art === null ? null : (
    <img
      className="msheet-banner-art"
      src={art}
      alt=""
      draggable={false}
      style={{ objectPosition: `50% ${Math.round(focusY * 100)}%` }}
    />
  )
}

/** 札の見出しに敷く絵（カードと同じ道の絵。ボスはボスの背景とボスの絵。初クリアまでは影） */
function SheetBanner({
  chip,
  art,
  focusY,
  bossUrl,
  bossLow,
}: {
  readonly chip: StageChip
  readonly art: string | null
  readonly focusY: number
  readonly bossUrl: string | null
  /** ぬしの顔が絵の下のほうにある（下を切らずに全身を入れる） */
  readonly bossLow: boolean
}) {
  return (
    <>
      {art !== null ? (
        <img
          className={`msheet-banner-art ${chip.reachable ? '' : 'msheet-banner-locked'}`}
          src={art}
          alt=""
          draggable={false}
          style={{ objectPosition: `50% ${Math.round(focusY * 100)}%` }}
        />
      ) : null}
      {bossUrl !== null ? (
        <img
          className={`msheet-banner-boss ${bossLow ? 'msheet-banner-boss-low' : ''} ${chip.cleared ? '' : 'stage-card-shadow'}`}
          src={bossUrl}
          alt=""
          draggable={false}
        />
      ) : null}
    </>
  )
}

/** 札の見出しの印（カードと同じ：番号の丸・「ボス」・錠） */
function StageMark({ chip, mode }: { readonly chip: StageChip; readonly mode: PlayProps['mode'] }) {
  return (
    <span className={`stage-card-num ${chip.boss ? 'msheet-num-boss' : ''}`} aria-hidden="true">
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
  onRoute,
  art,
  focusY,
  bossUrl,
  bossLow,
  selected,
  runStageIndex,
  guide,
  mode,
  onSelect,
}: {
  readonly chip: StageChip
  readonly art: string | null
  readonly focusY: number
  readonly bossUrl: string | null
  /** ぬしの顔が絵の下のほうにある（下を切らずに全身を入れる） */
  readonly bossLow: boolean
  readonly selected: boolean
  readonly onRoute: boolean
  readonly runStageIndex: number | null
  /** 目安 Lv の行（目安が無いステージは null。M25 の D6） */
  readonly guide: ReturnType<typeof stageGuideView>
  readonly mode: PlayProps['mode']
  readonly onSelect: () => void
}) {
  const label = chip.boss ? say(STAGE.bossStage) : say(STAGE.name, { n: chip.index + 1 })
  // 見出しはステージの名前（番号は左の丸にある。名前の無いステージは「ステージ n」。いその案 2026-12-17）
  const title = chip.name ?? label
  const rec = chip.record
  // 地図の灯りは1か所。中断中なら、再挑戦中の面を次の未クリア面より優先する。
  const next = chip.next && (!onRoute || runStageIndex === null)
  const badge =
    chip.index === runStageIndex ? say(STAGE.hereBadge) : next ? say(STAGE.nextBadge) : null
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
    guide?.guide ?? null,
    guide?.party ?? null,
  ].filter((m): m is string => m !== null)
  const ariaLabel = [
    label,
    ...(chip.name === null ? [] : [chip.name]),
    ...(badge === null ? [] : [badge]),
    ...marks,
  ]
    .map((t) => toPlainText(t))
    .join(' ')
  if (onRoute) {
    return (
      <RouteMarker
        chip={chip}
        selected={selected}
        title={title}
        badge={badge}
        guide={guide}
        mode={mode}
        label={ariaLabel}
        onSelect={onSelect}
      />
    )
  }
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
      aria-label={ariaLabel}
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
          className={`stage-card-boss-art ${bossLow ? 'stage-card-boss-art-low' : ''} ${chip.cleared ? '' : 'stage-card-shadow'}`}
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
            <Ruby text={title} mode={mode} />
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
        {guide !== null ? (
          <span className="stage-card-guide ruby-lines">
            <span>
              <Ruby text={guide.guide} mode={mode} />
            </span>
            {guide.party !== null ? (
              <span>
                <Ruby text={guide.party} mode={mode} />
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
      <CrownRow missions={chip.missions} />
    </button>
  )
}
