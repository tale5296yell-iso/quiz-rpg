// 戦闘画面（design.md 6.2・3.2・4.3〜4.13、M9 の D2〜D10）。
// 上の舞台（背景・敵・仲間の顔）が残りの高さを全部使い、下の HUD（メッセージの窓・4択・いその欄）は高さを固定する。
// 見え方は battleView・sceneView（純粋関数）が決める。演出の再生中は、cue の値（敵の HP・仲間の HP と貯まり）を出す。

import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import type { ActionBody } from '../../../game/run.ts'
import { stageNumber } from '../../../game/stages.ts'
import type { SpellId } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { enemyImpact } from '../../effects/enemyVisual.ts'
import { cueDuration, INPUT_GUARD_MS } from '../../effects/playback.ts'
import { tapAdvances } from '../../effects/tapAnywhere.ts'
import { isFieldCue } from '../../effects/timeline.ts'
import { useInputGuard } from '../../effects/useInputGuard.ts'
import { backdropUrl, battleBackdrop } from '../../view/artView.ts'
import { battleView, preparedNameOf, preparedPlusOf, wakeaiView } from '../../view/battleView.ts'
import { erabiboshiPickerView } from '../../view/erabiboshiView.ts'
import { battleFieldScene } from '../../view/fieldView.ts'
import { koutaiPickerView } from '../../view/koutaiView.ts'
import { nextCard } from '../../view/nextCard.ts'
import {
  inLastStage,
  nextIsBoss,
  nextPrompt,
  outcomeView,
  zakoLeft,
  zakoWinPreview,
} from '../../view/outcomeView.ts'
import { canAutoNext } from '../../view/sceneView.ts'
import { missionsNow } from '../../view/stageView.ts'
import { afterBossTalk, firstCastleWin } from '../../view/storyView.ts'
import { FieldWalk } from '../field/FieldWalk.tsx'
import { type PlayProps, sendGame } from '../shared.ts'
import { MissionToast, StageMissionsButton } from '../stage/Missions.tsx'
import { ScreenFx } from './BattleFx.tsx'
import { BattleScene } from './BattleScene.tsx'
import { BossWin } from './BossWin.tsx'
import { CommandGrid } from './CommandGrid.tsx'
import { ErabiboshiPicker } from './ErabiboshiPicker.tsx'
import { KoutaiPicker } from './KoutaiPicker.tsx'
import { MessageWindow, type ResultCarry } from './MessageWindow.tsx'
import { NextCard } from './NextCard.tsx'
import { MemberSheet, PartyRow } from './PartyRow.tsx'
import { SpellSheet } from './SpellSheet.tsx'
import { StatusWindow } from './StatusWindow.tsx'
import { WakeaiConfirm } from './WakeaiConfirm.tsx'

export function BattleScreen(props: PlayProps) {
  const {
    save,
    ctx,
    dispatch,
    guard,
    cue,
    cueIndex,
    cueStartedAt,
    revealed,
    interruptible,
    finishPlayback,
    autoNextMs,
    showQuestionId,
    state,
  } = props
  const view = battleView(save, ctx)
  const isoCanvas = useRef<HTMLCanvasElement>(null)
  const cast = cue?.iso
  const stage = view?.battle
  // 描画は戦闘時にだけ読み込む。初回の読み込み中も操作やメッセージは待たせない。
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = isoCanvas.current
    const controller = new AbortController()
    void import('../../effects/isoPaint.ts').then(
      ({ playIso }) => {
        if (canvas && stage && cast && cue && cueStartedAt !== null && !controller.signal.aborted)
          playIso(
            canvas,
            cast,
            stage,
            cue.members,
            cueStartedAt,
            cueDuration(cue.kind, false, cue.text),
            controller.signal,
          )
      },
      () => undefined,
    )
    return () => controller.abort()
  }, [cast, cue, cueStartedAt, stage])
  // 顔を押して開いた仲間の窓（表示だけの一時的な状態。行動が進んだら閉じる）
  const [memberOpen, setMemberOpen] = useState<{
    readonly id: string
    readonly seq: number
  } | null>(null)
  // こうたい の選ぶ窓（M26 の D3）。out は1段目で選んだ子（null なら1段目）。行動が進んだら閉じる
  const [koutaiOpen, setKoutaiOpen] = useState<{
    readonly seq: number
    readonly out: string | null
  } | null>(null)
  // えらびぼし の選ぶ窓（M27 の D3）。index は1段目で選んだ枠（null なら1段目）。行動が進んだら閉じる
  const [erabiOpen, setErabiOpen] = useState<{
    readonly seq: number
    readonly index: number | null
  } | null>(null)
  const [returnSpell, setReturnSpell] = useState<SpellId | null>(null)
  const [wakeaiSeq, setWakeaiSeq] = useState<number | null>(null)
  const seq = save.eventSeq
  const playing = cue !== null
  // 窓の決定・閉じるの連打が下の4択に当たらないようにする。仲間の窓も含め、同じ問題に戻るときも待つ。
  const skillsOpen = state.spellMenuOpen || memberOpen?.seq === seq
  const guardGrid = useInputGuard(skillsOpen ? 'skills' : 'grid', skillsOpen, INPUT_GUARD_MS)
  // 正解のあと（とどめでない・全員 気絶していない・案内がない）は、結果で止まらずに次のジャンル選びへ進む。
  // 答えと解説は、次のジャンル選びの窓に残す（学びが要るのは間違えたとき。いその決定 2026-12-11）。
  // 開発用の ?autonext=N は、待つ時間を N ミリ秒にする
  const autoNext =
    view !== null &&
    canAutoNext(view, playing) &&
    view.members.some((m) => m.hp > 0) &&
    view.battle.phase === 'result'
  const [carry, setCarry] = useState<{ readonly seq: number; readonly body: ResultCarry } | null>(
    null,
  )
  const carryQuestion = autoNext ? (view?.question ?? null) : null
  const carryChoice = autoNext ? (view?.result?.correctChoice ?? null) : null
  // ミッションの王冠の札と「たっせい！」の知らせ（M13 の 7.2）。演出の再生中は前の値のまま出す
  // （弱点の判明・ため の攻撃の斬撃より先に「たっせい！」が出ないように。実装レビューの必須）
  const missionsLive = {
    missions: missionsNow(save, ctx),
    key: save.run === null ? '' : `${save.run.areaId}-${stageNumber(save.run) ?? 'training'}`,
  }
  const shownMissions = useRef(missionsLive)
  if (!playing) shownMissions.current = missionsLive
  const { missions, key: missionsKey } = shownMissions.current

  // 開発用の ?autonext：正解の結果表示を、演出が終わって N ミリ秒で自動で［次へ］（M9 の D6 の試し）
  useEffect(() => {
    if (!autoNext || carryQuestion === null || carryChoice === null) return
    const timer = setTimeout(() => {
      setCarry({
        seq,
        body: { correctChoice: carryChoice, explanation: carryQuestion.explanation },
      })
      dispatch({ type: 'game', seq, bodies: [{ type: 'next' }], via: 'button', now: Date.now() })
    }, autoNextMs ?? 0)
    return () => clearTimeout(timer)
  }, [autoNext, autoNextMs, carryChoice, carryQuestion, dispatch, seq])

  if (view === null) return null
  const mode = save.profile.display
  const isBoss = view.battle.isBoss
  const phase = view.battle.phase
  const enemyHp = cue?.enemyHp ?? view.battle.enemyHp
  const prepared = cue === null ? view.prepared : cue.prepared
  // 再生中は、弱点の欄も cue の値で出す（判明の cue より先に変わらないように）
  const weakness = cue === null ? view.weakness : cue.weaknessKnown ? view.monster.weakness : null
  const bubble = playing ? null : view.bubble
  const highlight = playing ? null : view.highlight
  const tipOf = (place: 'message' | 'enemy') =>
    bubble !== null && bubble.place === place
      ? { text: bubble.text, danger: bubble.id.startsWith('danger') }
      : null
  // 案内が出ているときは、シートの中でもその呪文を光らせる（新しい呪文・危険時・ためる攻撃。battleView が決める）
  const glowSpell: SpellId | null = playing ? null : view.glowSpell
  // ザコに勝ったら、メッセージの窓に結果をまとめて出し、［次へ 進む］を待つ（M3 の D31）
  const won = phase === 'won' && !isBoss && !playing
  // スキル・呪文の知らせの途中でも、ジャンル・答えを押せる（残りを飛ばして送る。いその指摘 2026-12-11）
  const quick = playing && interruptible && (phase === 'selectGenre' || phase === 'question')
  const choose = (
    action: Extract<ActionBody, { type: 'chooseGenre' | 'chooseShuffle' | 'answer' }>,
  ) => {
    const send = () => sendGame(dispatch, save, [action])
    return guardGrid(
      quick
        ? () => {
            finishPlayback()
            send()
          }
        : guard(send, { silent: true }),
      { silent: true },
    )
  }
  const win = won ? outcomeView(save, ctx) : null
  const area = ctx.index.areaById.get(view.run.areaId)
  // ザコ戦は、直前に歩いた道の絵のまま（M25、いその決定）。ボス戦と道の絵がないときは戦闘の絵
  const field = isBoss
    ? null
    : battleFieldScene(
        area,
        stageNumber(view.run),
        view.run.defeatedCount,
        phase === 'won',
        ctx.content.art,
      )
  const backdrop = field ?? {
    ...battleBackdrop(area, isBoss, ctx.content.art),
  }
  const room =
    isBoss && afterBossTalk(save, view.run.areaId)
      ? (props.story?.bossRoom(view.run.areaId) ?? null)
      : null
  // 演出の再生中は出さない（押せない）。使えなくなったら koutaiPickerView が null を返して閉じる
  const koutai =
    koutaiOpen !== null && koutaiOpen.seq === seq && !playing
      ? koutaiPickerView(save, koutaiOpen.out, ctx)
      : null
  const erabi =
    erabiOpen !== null && erabiOpen.seq === seq && !playing
      ? erabiboshiPickerView(save, erabiOpen.index, ctx)
      : null
  const wakeai = wakeaiSeq === seq && !playing ? wakeaiView(save, view, ctx) : null
  const sheetOpen =
    state.spellMenuOpen && !playing && koutai === null && erabi === null && wakeai === null
  const member =
    memberOpen !== null && memberOpen.seq === seq && !playing
      ? (view.members.find((m) => m.id === memberOpen.id) ?? null)
      : null

  // 結果表示・決着の後の［次へ］（窓を押す）と、4択の段に出す「次の札」（押した後に起きることを先に見せる。
  // 窓の高さは ほかの場面とそろえる。M19、いその案 2026-12-11）
  const bossNext = won && nextIsBoss(save, ctx)
  const left = won ? zakoLeft(save, ctx) : null
  const lastStage = inLastStage(save, ctx)
  const prompt =
    (phase === 'result' || phase === 'won' || phase === 'lost') && !playing
      ? nextPrompt(won ? { bossNext, left, lastStage } : null)
      : null
  const defeatedNow = view.result?.defeated ?? false
  // ザコへの とどめの見込み（仲間ごとの経験値・上がる Lv・倒した後の残り。いその案 2026-12-11）
  const winPreview = prompt === null ? null : zakoWinPreview(save, ctx)
  const card =
    prompt === null
      ? null
      : nextCard({
          phase,
          defeated: defeatedNow,
          monster: view.monster.name,
          incoming: view.sweepComing
            ? 'sweep'
            : view.charging
              ? 'strong'
              : view.chargeTurnComing
                ? 'charge'
                : 'normal',
          coverBy:
            view.coverBy === null
              ? null
              : (view.members.find((m) => m.id === view.coverBy)?.monster.name ?? null),
          shield: view.shield,
          prompt,
          bossNext,
          left,
          lastStage,
          tutorialLeft: view.tutorialLeft,
          partyDown: view.members.length > 0 && view.members.every((m) => m.fainted),
          zakoWin:
            winPreview === null
              ? null
              : {
                  gains: winPreview.gains,
                  left: winPreview.left,
                  shards: winPreview.shards,
                },
          rare: view.rare,
        })
  // ザコへの とどめは、倒した後のまとめを飛ばして次の場面へ（1回の［次へ］。ステージクリアになるときは飛ばさない）
  const toHall = props.story !== null && firstCastleWin(save)
  const onNext = guard(
    () =>
      sendGame(
        dispatch,
        save,
        winPreview?.skipSummary === true
          ? [{ type: 'next' }, { type: 'next' }]
          : [{ type: 'next' }],
      ),
    { silent: toHall },
  )

  // ぬしに勝った瞬間は、戦闘の枠を外して、部屋と ぬしだけにする
  // 魔王の「見事だ」は再戦の会話と同じ戦闘画面。勝利の文字や答えをもう一度出さない。
  if (
    isBoss &&
    defeatedNow &&
    !playing &&
    !(toHall && props.storyOpen) &&
    view.result !== null &&
    view.question !== null
  ) {
    return (
      <main className="q-screen q-root battle q-boss">
        <BossWin
          toHall={toHall}
          monster={view.monster}
          catalog={ctx.content.art}
          background={room ?? backdropUrl(backdrop.name, ART_URLS)}
          night={room !== null}
          answer={view.result.correctChoice}
          explanation={view.question.explanation}
          mode={mode}
          onNext={onNext}
        />
      </main>
    )
  }

  // 帯に出す仲間（再生中は cue の顔ぶれ。知恵比べで「なかまに なった！」より先に顔が出ないように）
  const shownMembers =
    cue === null ? view.members : view.members.filter((m) => cue.members.some((x) => x.id === m.id))
  const closeSheet = guard(() => dispatch({ type: 'spellMenu', open: false, now: Date.now() }))
  // 仲間の技は舞台で受ける。下の回答欄を一緒に動かさない。
  const shake = cue?.kind === 'sweep' || cue?.kind === 'enemyStrong' ? 'bfx-shake-late' : ''

  return (
    // 答え合わせ・とどめの間は、画面のどこを押しても［次へ］（ボタン・窓の中は除く。tapAnywhere.ts。いその要望）
    // biome-ignore lint/a11y/useKeyWithClickEvents: キーボードでは［次へ］のボタン（メッセージの窓・下の札）を使う
    <main
      data-castle-talk={isBoss && view.run.areaId === 'castle' && props.storyOpen}
      className={`q-screen q-root battle ${isBoss ? 'q-boss' : ''} ${shake}`}
      style={
        cue?.ally
          ? ({ '--ally-duration': `${cue.ally.durationMs}ms` } as CSSProperties)
          : cue?.enemyScale === undefined
            ? undefined
            : ({
                '--enemy-scale': cue.enemyScale,
                '--enemy-hit': `${enemyImpact(cue)}ms`,
              } as CSSProperties)
      }
      onClick={
        prompt === null
          ? undefined
          : (e) => {
              if (tapAdvances(e.target instanceof Element ? e.target : null)) onNext()
            }
      }
    >
      <BattleScene
        view={view}
        catalog={ctx.content.art}
        backdrop={backdrop.name}
        room={room}
        focusY={backdrop.focusY}
        enemyHp={enemyHp}
        weakness={weakness}
        cue={cue}
        cueIndex={cueIndex}
        cueStartedAt={cueStartedAt}
        mode={mode}
        onSettings={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
        tip={tipOf('enemy')}
        corner={
          missions === null ? null : (
            <>
              <StageMissionsButton missions={missions} mode={mode} guard={guard} />
              <MissionToast missions={missions} stageKey={missionsKey} mode={mode} />
            </>
          )
        }
      />
      <div className={`hud ${quick ? 'hud-quick' : ''}`}>
        {/* なかまの帯：敵のすぐ下（いその要望。M19 の D11 の作り直し）。知恵比べでは、仲間に なるまで出さない */}
        {view.tutorialLeft !== null && shownMembers.length === 0 ? null : (
          <StatusWindow
            view={view}
            party={
              <PartyRow
                members={shownMembers}
                sweepComing={
                  view.sweepComing &&
                  !playing &&
                  phase !== 'won' &&
                  phase !== 'lost' &&
                  !defeatedNow
                }
                foreseen={
                  playing || phase === 'won' || phase === 'lost' || defeatedNow
                    ? null
                    : view.foreseen
                }
                catalog={ctx.content.art}
                cue={cue}
                cueIndex={cueIndex}
                mode={mode}
                onFace={(id) =>
                  guard(() => {
                    if (state.spellMenuOpen)
                      dispatch({ type: 'spellMenu', open: false, now: Date.now() })
                    setMemberOpen({ id, seq })
                  })
                }
              />
            }
            cue={cue}
            cueIndex={cueIndex}
            mode={mode}
            boss={isBoss}
            spellsGlow={highlight === 'spells'}
            onSpells={guard(() => {
              setReturnSpell(null)
              setMemberOpen(null)
              dispatch({ type: 'spellMenu', open: !state.spellMenuOpen, now: Date.now() })
            })}
            sheet={
              member !== null ? (
                <MemberSheet
                  member={member}
                  catalog={ctx.content.art}
                  mode={mode}
                  boss={isBoss}
                  onClose={guard(() => setMemberOpen(null))}
                  onUse={guard(
                    () => {
                      setMemberOpen(null)
                      sendGame(
                        dispatch,
                        save,
                        [{ type: 'useSkill', companionId: member.id }],
                        'menu',
                      )
                    },
                    { silent: true },
                  )}
                />
              ) : sheetOpen ? (
                <SpellSheet
                  view={view}
                  mode={mode}
                  boss={isBoss}
                  glow={glowSpell}
                  returnSpell={returnSpell}
                  onCast={(spell) => {
                    if (spell === 'koutai') return guard(() => setKoutaiOpen({ seq, out: null }))
                    if (spell === 'erabiboshi')
                      return guard(() => setErabiOpen({ seq, index: null }))
                    if (spell === 'wakeai') return guard(() => setWakeaiSeq(seq))
                    return guard(
                      () => sendGame(dispatch, save, [{ type: 'castSpell', spell }], 'menu'),
                      { silent: true },
                    )
                  }}
                  onClose={closeSheet}
                />
              ) : null
            }
          />
        )}
        {/* 窓と、その下の段（4択か「次へ」）。「次へ」だけのときは、窓が下の段の空きへ伸びる（battle.css の .msg-room） */}
        <div className="msg-room">
          <MessageWindow
            view={view}
            catalog={ctx.content.art}
            cue={cue}
            cueStartedAt={cueStartedAt}
            revealed={revealed}
            mode={mode}
            boss={isBoss}
            showQuestionId={showQuestionId}
            win={win}
            tip={tipOf('message')}
            carry={
              // 次へ進んだ直後の1手（ジャンル選び）の間だけ残す。何か行動したら消す
              carry !== null && carry.seq + 1 === seq && phase === 'selectGenre' && !playing
                ? carry.body
                : null
            }
            chips={{
              danger: view.danger && !playing && phase !== 'result',
              prepared: prepared?.kind ?? null,
              preparedLeft: prepared?.left ?? 0,
              preparedPlus: preparedPlusOf(prepared),
              preparedName: preparedNameOf(view.members, prepared),
              // ためている・たてが立っている（再生中は cue の値。ためる cue より先に札が出ないように）
              // 結果表示の間は、予告は「次の札」の中に出す（倒したら出さない）
              charging:
                !view.battle.shadowHide &&
                (cue?.charging ?? view.charging) &&
                phase !== 'won' &&
                phase !== 'lost' &&
                (phase !== 'result' || playing),
              // 全体攻撃の予告：予告の cue が流れ終わってから出す
              sweepComing:
                view.sweepComing &&
                !playing &&
                phase !== 'won' &&
                phase !== 'lost' &&
                phase !== 'result',
              shield: cue?.shield ?? view.shield,
              note: null,
            }}
            seq={seq}
            next={prompt === null ? null : { ...prompt, onNext }}
          />
          {card !== null ? (
            <NextCard
              card={card}
              view={view}
              catalog={ctx.content.art}
              mode={mode}
              onNext={onNext}
            />
          ) : (
            <CommandGrid
              view={view}
              playing={playing && !quick}
              changedGenres={cue?.ally?.genres}
              highlight={highlight}
              mode={mode}
              onGenre={(genre) => choose({ type: 'chooseGenre', genre })}
              onShuffle={(index) => choose({ type: 'chooseShuffle', index })}
              onAnswer={(choice) => choose({ type: 'answer', choice })}
            />
          )}
        </div>
      </div>
      {wakeai !== null ? (
        <WakeaiConfirm
          view={wakeai}
          mode={mode}
          onClose={guard(() => {
            setReturnSpell('wakeai')
            setWakeaiSeq(null)
            requestAnimationFrame(() => {
              document.querySelector<HTMLButtonElement>('.sbtn[data-spell="wakeai"]')?.focus()
            })
          })}
          onConfirm={guard(
            () => {
              setWakeaiSeq(null)
              sendGame(dispatch, save, [{ type: 'castSpell', spell: 'wakeai' }], 'menu')
            },
            { silent: true },
          )}
        />
      ) : null}
      {koutai !== null ? (
        <KoutaiPicker
          view={koutai}
          catalog={ctx.content.art}
          mode={mode}
          onOut={(out) => guard(() => setKoutaiOpen({ seq, out }))()}
          onBack={guard(() => setKoutaiOpen({ seq, out: null }))}
          onIn={(incoming) =>
            guard(
              () => {
                setKoutaiOpen(null)
                const out = koutai.stage === 'in' ? koutai.out.id : null
                if (out === null) return
                sendGame(
                  dispatch,
                  save,
                  [{ type: 'castSpell', spell: 'koutai', out, in: incoming }],
                  'menu',
                )
              },
              { silent: true },
            )()
          }
          onClose={guard(() => {
            setReturnSpell('koutai')
            setKoutaiOpen(null)
          })}
        />
      ) : null}
      {erabi !== null ? (
        <ErabiboshiPicker
          view={erabi}
          mode={mode}
          onFrom={(index) => guard(() => setErabiOpen({ seq, index }))()}
          onBack={guard(() => setErabiOpen({ seq, index: null }))}
          onTo={(genre) =>
            guard(
              () => {
                setErabiOpen(null)
                if (erabi.stage !== 'to') return
                sendGame(
                  dispatch,
                  save,
                  [{ type: 'castSpell', spell: 'erabiboshi', index: erabi.from.index, genre }],
                  'menu',
                )
              },
              { silent: true },
            )()
          }
          onClose={guard(() => {
            setReturnSpell('erabiboshi')
            setErabiOpen(null)
          })}
        />
      ) : null}
      <span className="sr-only" role="status" aria-atomic="true">
        {cue?.attack && (!cue.attack.combined || cue.landed === cue.attack.hits.length)
          ? toPlainText(
              (cue.attack.weakness ? say(BATTLE.weaknessHit) : '') +
                (cue.attack.total === 0
                  ? say(BATTLE.damageZero)
                  : (cue.attack.hits.length > 1 ? say(BATTLE.damageTotal) : '') +
                    say(BATTLE.damageValue, { n: cue.attack.total })),
            )
          : ''}
      </span>
      {/* 入力できる札（hud-quick、31）の上に描き、タップは下に通す。 */}
      {cast ? (
        <canvas
          ref={isoCanvas}
          data-iso-spell={cast.event.spell}
          className="bfx-layer"
          style={{ width: '100%', height: '100%', zIndex: 32 }}
        />
      ) : null}
      <ScreenFx cue={cue} cueIndex={cueIndex} mode={mode} />
      {/* 道中（M10 の D2）：次の戦闘の頭の cue の間は、全面に一人称の道を出す */}
      {cue !== null && isFieldCue(cue.kind) ? (
        <FieldWalk save={save} ctx={ctx} cue={cue} cueIndex={cueIndex} mode={mode} />
      ) : null}
    </main>
  )
}
