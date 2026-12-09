// 戦闘画面（design.md 6.2・3.2・4.3〜4.13、M9 の D2〜D10）。
// 上の舞台（背景・敵）が残りの高さを全部使い、下の HUD（メッセージの窓・4択・主人公の欄）は高さを固定する。
// 見え方は battleView・sceneView（純粋関数）が決める。演出の再生中は、cue の値（敵の HP・主人公の HP・MP）を出す。

import { useEffect, useRef, useState } from 'react'
import type { GenreId, SpellId } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { isFieldCue } from '../../effects/timeline.ts'
import { battleBackdrop } from '../../view/artView.ts'
import { battleView, hinotamaBoost } from '../../view/battleView.ts'
import {
  inLastStage,
  nextIsBoss,
  nextPrompt,
  outcomeView,
  zakoLeft,
} from '../../view/outcomeView.ts'
import { canAutoNext } from '../../view/sceneView.ts'
import { missionsNow } from '../../view/stageView.ts'
import { FieldWalk } from '../field/FieldWalk.tsx'
import { type PlayProps, sendGame } from '../shared.ts'
import { MissionToast, StageMissionsButton } from '../stage/Missions.tsx'
import { ScreenFx } from './BattleFx.tsx'
import { BattleScene } from './BattleScene.tsx'
import { CommandGrid } from './CommandGrid.tsx'
import { MessageWindow } from './MessageWindow.tsx'
import { SpellSheet } from './SpellSheet.tsx'
import { StatusWindow } from './StatusWindow.tsx'

/** ［ひっさつ］を押せないときの一言を出しておく長さ（M9 の D8） */
const NOTE_MS = 2000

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
    autoNextMs,
    showQuestionId,
    state,
  } = props
  const view = battleView(save, ctx)
  // ［ひっさつ］を押せないときの一言（表示だけの一時的な状態。ゲームの状態は変えない）
  const [note, setNote] = useState<{ readonly text: string; readonly seq: number } | null>(null)
  const seq = save.eventSeq
  const playing = cue !== null
  const autoNext = view !== null && autoNextMs !== null && canAutoNext(view, playing)
  // ミッションの王冠の札と「たっせい！」の知らせ（M13 の 7.2）。演出の再生中は前の値のまま出す
  // （弱点の判明・ひっさつの斬撃より先に「たっせい！」が出ないように。実装レビューの必須）
  const missionsLive = {
    missions: missionsNow(save, ctx),
    key: save.run === null ? '' : `${save.run.areaId}-${save.run.stageIndex}`,
  }
  const shownMissions = useRef(missionsLive)
  if (!playing) shownMissions.current = missionsLive
  const { missions, key: missionsKey } = shownMissions.current

  useEffect(() => {
    if (note === null) return
    const timer = setTimeout(() => setNote(null), NOTE_MS)
    return () => clearTimeout(timer)
  }, [note])

  // 開発用の ?autonext：正解の結果表示を、演出が終わって N ミリ秒で自動で［次へ］（M9 の D6 の試し）
  useEffect(() => {
    if (!autoNext || autoNextMs === null) return
    const timer = setTimeout(
      () =>
        dispatch({ type: 'game', seq, bodies: [{ type: 'next' }], via: 'button', now: Date.now() }),
      autoNextMs,
    )
    return () => clearTimeout(timer)
  }, [autoNext, autoNextMs, dispatch, seq])

  if (view === null) return null
  const mode = save.profile.display
  const isBoss = view.battle.isBoss
  const phase = view.battle.phase
  const enemyHp = cue?.enemyHp ?? view.battle.enemyHp
  // 再生中は、弱点の欄も cue の値で出す（判明の cue より先に変わらないように）
  const weakness = cue === null ? view.weakness : cue.weaknessKnown ? view.monster.weakness : null
  const bubble = playing ? null : view.bubble
  const highlight = playing ? null : view.highlight
  const tipOf = (place: 'message' | 'enemy') =>
    bubble !== null && bubble.place === place
      ? { text: bubble.text, danger: bubble.id.startsWith('danger') }
      : null
  // 新しい呪文の案内が出ているときは、シートの中でもその呪文を光らせる。危険時は いやし
  const glowSpell: SpellId | null =
    bubble?.id === 'spellHintMiyaburu'
      ? 'miyaburu'
      : bubble?.id === 'spellHintFutatsukeshi'
        ? 'futatsukeshi'
        : bubble?.id === 'spellHintHinotama'
          ? 'hinotama'
          : highlight === 'spells' && view.danger
            ? 'iyashi'
            : null
  // ザコに勝ったら、メッセージの窓に結果をまとめて出し、［次へ 進む］を待つ（M3 の D31）
  const won = phase === 'won' && !isBoss && !playing
  const win = won ? outcomeView(save, ctx) : null
  const area = ctx.index.areaById.get(view.run.areaId)
  const backdrop = battleBackdrop(area, isBoss, ctx.content.art)
  const sheetOpen = state.spellMenuOpen && !playing

  const closeSheet = guard(() => dispatch({ type: 'spellMenu', open: false, now: Date.now() }))
  const onSpecial = guard(() => {
    if (view.special.button === 'ready') {
      sendGame(dispatch, save, [{ type: 'prepareSpecial' }])
    } else if (view.special.reason !== null) {
      setNote({ text: say(view.special.reason), seq })
    }
  })
  // ゆれ：相手の攻撃（敵が前に出た後）と、ひっさつの斬撃
  const shake =
    cue?.effect === 'playerHit'
      ? 'bfx-shake-late'
      : cue?.kind === 'attack' && cue.attackKind === 'special'
        ? 'bfx-shake-big'
        : ''

  return (
    <main className={`q-screen q-root battle ${isBoss ? 'q-boss' : ''} ${shake}`}>
      <BattleScene
        view={view}
        catalog={ctx.content.art}
        backdrop={backdrop.name}
        focusY={backdrop.focusY}
        enemyHp={enemyHp}
        weakness={weakness}
        cue={cue}
        cueIndex={cueIndex}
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
      <div className="hud">
        <MessageWindow
          view={view}
          cue={cue}
          cueStartedAt={cueStartedAt}
          revealed={revealed}
          mode={mode}
          boss={isBoss}
          showQuestionId={showQuestionId}
          win={win}
          tip={tipOf('message')}
          chips={{
            danger: view.danger && !playing && phase !== 'result',
            prepared: view.special.prepared,
            // 行動が進んだら消す
            note: note !== null && note.seq === seq ? note.text : null,
          }}
          seq={seq}
          next={
            (phase === 'result' || phase === 'won' || phase === 'lost') && !playing
              ? {
                  ...nextPrompt(
                    won
                      ? {
                          bossNext: nextIsBoss(save, ctx),
                          left: zakoLeft(save, ctx),
                          lastStage: inLastStage(save, ctx),
                        }
                      : null,
                  ),
                  onNext: guard(() => sendGame(dispatch, save, [{ type: 'next' }])),
                }
              : null
          }
        />
        <CommandGrid
          view={view}
          playing={playing}
          highlight={highlight}
          mode={mode}
          onGenre={(genre: GenreId) =>
            guard(() => sendGame(dispatch, save, [{ type: 'chooseGenre', genre }]), {
              silent: true,
            })
          }
          onAnswer={(choice: string) =>
            guard(() => sendGame(dispatch, save, [{ type: 'answer', choice }]), { silent: true })
          }
        />
        <StatusWindow
          view={view}
          cue={cue}
          cueIndex={cueIndex}
          mode={mode}
          boss={isBoss}
          spellsGlow={highlight === 'spells'}
          specialGlow={highlight === 'special'}
          onSpells={guard(() =>
            dispatch({ type: 'spellMenu', open: !state.spellMenuOpen, now: Date.now() }),
          )}
          onSpecial={onSpecial}
          sheet={
            sheetOpen ? (
              <SpellSheet
                view={view}
                mode={mode}
                boss={isBoss}
                glow={glowSpell}
                boost={hinotamaBoost(ctx.balance)}
                onCast={(spell) =>
                  guard(() => sendGame(dispatch, save, [{ type: 'castSpell', spell }], 'menu'), {
                    silent: true,
                  })
                }
                onClose={closeSheet}
              />
            ) : null
          }
        />
      </div>
      <ScreenFx cue={cue} cueIndex={cueIndex} mode={mode} />
      {/* 道中（M10 の D2）：次の戦闘の頭の cue の間は、全面に一人称の道を出す */}
      {cue !== null && isFieldCue(cue.kind) ? (
        <FieldWalk save={save} ctx={ctx} cue={cue} cueIndex={cueIndex} mode={mode} />
      ) : null}
    </main>
  )
}
