// 戦闘画面（design.md 6.2・3.2・4.3〜4.13、M3 の 2.4〜2.6）。
// 見え方は battleView（純粋関数）が決める。演出の再生中は、cue の値（敵の HP・主人公の HP・MP）とメッセージを出す。

import type { ReactNode } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { ArtCatalog } from '../../data/schema.ts'
import { type GenreId, type SpellId, STARS, type Stars } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT, SPELL_TEXT } from '../../text/names.ts'
import { COMMON, OUTCOME } from '../../text/screens.ts'
import { Bubble } from '../components/Bubble.tsx'
import { Button } from '../components/Button.tsx'
import { HpBar } from '../components/HpBar.tsx'
import { Modal } from '../components/Modal.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { Ruby } from '../components/Ruby.tsx'
import type { CueKind } from '../effects/timeline.ts'
import { type BattleView, battleView, type Highlight } from '../view/battleView.ts'
import { nextIsBoss, type OutcomeView, outcomeView, zakoLeft } from '../view/outcomeView.ts'
import { type PlayProps, sendGame } from './shared.ts'

/** 手応えの中心の cue（大きく出す） */
const STRONG_CUES: ReadonlySet<CueKind> = new Set([
  'weaknessHit',
  'special',
  'hinotamaHit',
  'specialPrepared',
  'bossAppear',
])

/** 決着の後の cue（問題の★とジャンルの行を出さない） */
const AFTER_BATTLE: ReadonlySet<CueKind> = new Set(['defeated', 'playerDefeated'])

type SummaryPart = { readonly text: string; readonly tone: 'strong' | 'weakness' | 'plain' }

/** 結果表示に残す攻撃の要約。手応えの語は色を付けて残す（必殺技は琥珀色、効果抜群は赤） */
function attackSummary(
  attack: NonNullable<NonNullable<BattleView['result']>['attack']>,
): SummaryPart[] {
  const parts: SummaryPart[] = []
  if (attack.kind === 'special') parts.push({ text: say(BATTLE.special), tone: 'strong' })
  if (attack.kind === 'hinotama') parts.push({ text: say(BATTLE.hinotamaHit), tone: 'strong' })
  if (attack.weakness) parts.push({ text: say(BATTLE.weaknessHit), tone: 'weakness' })
  parts.push({ text: say(BATTLE.damage, { damage: attack.damage }), tone: 'plain' })
  return parts
}

const TONE_CLASS: Readonly<Record<SummaryPart['tone'], string>> = {
  strong: 'text-amber-600',
  weakness: 'text-rose-600',
  plain: '',
}

/** ひっさつ のゲージ（■ がたまった分。色だけにしない） */
function gaugeText(gauge: number, max: number): string {
  return '■'.repeat(Math.min(gauge, max)) + '□'.repeat(Math.max(0, max - gauge))
}

/** 進み具合（●○○○ → ボス）。● は倒したザコ */
function progressDots(defeated: number, stages: number): string {
  return '●'.repeat(Math.min(defeated, stages)) + '○'.repeat(Math.max(0, stages - defeated))
}

function starsText(stars: Stars): string {
  return '★'.repeat(stars) + '☆'.repeat(STARS.length - stars)
}

function genreLabel(genre: GenreId): string {
  return `${GENRE_TEXT[genre].icon} ${say(GENRE_TEXT[genre].name)}`
}

function isGenreHighlight(h: Highlight, genre: GenreId): boolean {
  return h !== null && typeof h === 'object' && h.genre === genre
}

export function BattleScreen(props: PlayProps) {
  const { save, ctx, dispatch, guard, cue, cueIndex, showQuestionId, state } = props
  const view = battleView(save, ctx)
  if (view === null) return null
  const mode = save.profile.display
  const playing = cue !== null
  const enemyHp = cue?.enemyHp ?? view.battle.enemyHp
  const hp = cue?.hp ?? view.player.hp
  const mp = cue?.mp ?? view.player.mp
  // 再生中は、弱点の欄も cue の値で出す（判明の cue より先に変わらないように）
  const weakness = cue === null ? view.weakness : cue.weaknessKnown ? view.monster.weakness : null
  const revealing = cue?.kind === 'weaknessRevealed' || cue?.kind === 'miyaburu'
  const phase = view.battle.phase
  const bubble = playing ? null : view.bubble
  const highlight = playing ? null : view.highlight
  // 新しい呪文の案内が出ているときは、メニューの中でもその呪文を光らせる
  const hinted: SpellId | null =
    bubble?.id === 'spellHintMiyaburu'
      ? 'miyaburu'
      : bubble?.id === 'spellHintFutatsukeshi'
        ? 'futatsukeshi'
        : null
  // ザコに勝ったら、メッセージ欄に結果をまとめて出し、［次へ 進む］を待つ（D31・10.10）
  const win = phase === 'won' && !view.battle.isBoss && !playing ? outcomeView(save, ctx) : null
  const cast = (spell: SpellId) =>
    guard(() => sendGame(dispatch, save, [{ type: 'castSpell', spell }], 'menu'))
  const special = view.special
  const charged = special.prepared === 'special'

  // 上の段の部品。高い画面ではヘッダーに、短い画面（`short:`。M6 の D6）では敵の舞台の中に置く
  const settingsButton = (
    <button
      type="button"
      onClick={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
      className="text-ui min-h-14 min-w-14 rounded-2xl border-2 border-[var(--wood)] bg-[var(--parchment)] px-2 text-sm font-bold shadow-[0_3px_0_var(--wood-dark)]"
    >
      <Ruby text={say(COMMON.settings)} mode={mode} />
    </button>
  )
  // 進み具合（T6）
  const progress = (
    <>
      {view.progress.isBoss
        ? null
        : `${progressDots(view.progress.defeated, view.progress.stages)} → `}
      <Ruby text={say(OUTCOME.boss)} mode={mode} />
    </>
  )
  const weaknessLabel =
    weakness === null ? (
      <Ruby text={say(BATTLE.weaknessUnknown)} mode={mode} />
    ) : (
      <>
        <Ruby text={say(BATTLE.weakness)} mode={mode} />：
        <Ruby text={genreLabel(weakness)} mode={mode} />
      </>
    )
  const weaknessGlow = highlight === 'weaknessField' || revealing ? 'fx-glow' : ''

  return (
    <main
      className={`relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-1 overflow-x-hidden px-3 pt-1.5 pb-2 short:gap-0.5 short:pt-1 short:pb-0 ${cue?.effect === 'playerHit' ? 'fx-shake' : ''}`}
      key={cue?.effect === 'playerHit' ? `hit-${cueIndex}` : 'battle'}
    >
      {cue?.effect === 'flash' ? (
        <div
          key={`flash-${cueIndex}`}
          className="fx-flash pointer-events-none absolute inset-0 z-20"
        />
      ) : null}

      {/* 上：せってい・敵の名前・弱点（短い画面では敵の舞台の中に置く） */}
      <header className="flex items-center gap-2 short:hidden">
        {settingsButton}
        {/* ヘッダーの高さは変えない */}
        <span className="text-ui text-sm font-bold whitespace-nowrap text-stone-700">
          {progress}
        </span>
        <div className="flex flex-1 flex-col items-end">
          <span className="text-lg font-bold">
            <Ruby text={view.monster.name} mode={mode} />
          </span>
          <span className={`text-ui rounded-lg px-1 text-sm font-bold ${weaknessGlow}`}>
            {weaknessLabel}
          </span>
        </div>
      </header>

      <EnemyPanel
        view={view}
        catalog={ctx.content.art}
        enemyHp={enemyHp}
        cue={cue}
        cueIndex={cueIndex}
        bubble={bubble}
        mode={mode}
        shortTop={{
          settingsButton,
          progress,
          weaknessLabel,
          weaknessGlow,
        }}
      />

      <MessageBox
        // 行動ごとに作り直す（長い解説を下までスクロールした位置を、次の表示に持ち越さない）
        key={save.eventSeq}
        view={view}
        cueText={cue?.text ?? null}
        cueKind={cue?.kind ?? null}
        bubble={bubble}
        mode={mode}
        showQuestionId={showQuestionId}
        win={win === null ? null : { outcome: win, left: zakoLeft(save, ctx) }}
      />

      <ChoiceGrid {...props} view={view} highlight={highlight} />

      <PlayerPanel view={view} hp={hp} mp={mp} cue={cue} cueIndex={cueIndex} mode={mode} />

      {/* 下：結果表示の間は［つぎへ］（呪文は唱えられない）。それ以外は いやし・じゅもん */}
      {phase === 'result' || phase === 'won' || phase === 'lost' ? (
        <div className="grid grid-cols-1">
          {phase === 'won' ? (
            // ザコに勝ったら、結果のまとめを読んでから次へ（D31・10.10）。送るのは next だけで、
            // フィールドで止まる理由がなければ reducer が続けて advance を当てる（M7 の D5）
            <Button onClick={guard(() => sendGame(dispatch, save, [{ type: 'next' }]))}>
              <Ruby
                text={say(nextIsBoss(save, ctx) ? OUTCOME.advanceBoss : OUTCOME.advance)}
                mode={mode}
              />
            </Button>
          ) : (
            <Button onClick={guard(() => sendGame(dispatch, save, [{ type: 'next' }]))}>
              <Ruby text={say(BATTLE.next)} mode={mode} />
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {/* ひっさつ（R1〜R3）：ジャンル選択で満タンなら押せる。出題中も見えるが押せない */}
          <Button
            variant="secondary"
            disabled={!special.canPrepare}
            glow={special.canPrepare && !playing}
            onClick={guard(() => sendGame(dispatch, save, [{ type: 'prepareSpecial' }]))}
            className="flex flex-col items-center justify-center py-1 leading-none short:py-0"
          >
            <Ruby text={say(charged ? BATTLE.specialCharged : BATTLE.specialButton)} mode={mode} />
            <span className="text-sm text-amber-600" aria-hidden="true">
              {gaugeText(cue?.gauge ?? special.gauge, special.gaugeMax)}
            </span>
          </Button>
          <Button
            variant="secondary"
            glow={highlight === 'spells'}
            onClick={guard(() => dispatch({ type: 'spellMenu', open: true, now: Date.now() }))}
          >
            <Ruby text={say(BATTLE.spells)} mode={mode} />
          </Button>
        </div>
      )}

      {state.spellMenuOpen && !playing ? (
        <Modal
          title={<Ruby text={say(BATTLE.spells)} mode={mode} />}
          onClose={guard(() => dispatch({ type: 'spellMenu', open: false, now: Date.now() }))}
          closeLabel={<Ruby text={say(COMMON.close)} mode={mode} />}
        >
          {view.spells.map((s, i) => (
            <SpellRow
              key={s.spell}
              heading={
                view.spells[i - 1]?.group !== s.group ? (
                  <Ruby
                    text={say(s.group === 'support' ? BATTLE.spellsSupport : BATTLE.spellsAttack)}
                    mode={mode}
                  />
                ) : null
              }
            >
              <Button
                variant="secondary"
                disabled={!s.castable}
                glow={
                  hinted === s.spell ||
                  (s.spell === 'iyashi' && highlight === 'spells' && view.danger)
                }
                onClick={cast(s.spell)}
                className="flex w-full items-center justify-between"
              >
                <span>
                  <Ruby text={say(SPELL_TEXT[s.spell].name)} mode={mode} />
                </span>
                <span className="text-right text-sm">
                  <Ruby text={say(BATTLE.mpCost, { mp: s.mpCost })} mode={mode} />
                  {s.reason !== null ? (
                    <span className="block text-xs font-normal">
                      <Ruby text={say(s.reason)} mode={mode} />
                    </span>
                  ) : null}
                </span>
              </Button>
            </SpellRow>
          ))}
        </Modal>
      ) : null}
    </main>
  )
}

/** 呪文の一覧の1行。段（たすける／こうげき）の最初の行には見出しを添える */
function SpellRow({
  heading,
  children,
}: {
  readonly heading: ReactNode
  readonly children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      {heading !== null ? (
        <p className="text-ui text-sm font-bold text-stone-600">{heading}</p>
      ) : null}
      {children}
    </div>
  )
}

type EnemyPanelProps = {
  readonly view: BattleView
  /** 絵の表示のデータ（art.json。M8） */
  readonly catalog: ArtCatalog
  readonly enemyHp: number
  readonly cue: PlayProps['cue']
  readonly cueIndex: number
  readonly bubble: BattleView['bubble']
  readonly mode: PlayProps['mode']
  /** 短い画面（`short:`）で、ヘッダーの代わりに舞台の中に置く部品（M6 の D6） */
  readonly shortTop: {
    readonly settingsButton: ReactNode
    readonly progress: ReactNode
    readonly weaknessLabel: ReactNode
    readonly weaknessGlow: string
  }
}

function EnemyPanel({
  view,
  catalog,
  enemyHp,
  cue,
  cueIndex,
  bubble,
  mode,
  shortTop,
}: EnemyPanelProps) {
  const hit = cue?.effect === 'enemyHit'
  const side = bubble !== null && bubble.place === 'enemy' ? bubble : null
  // HP が0なら倒れた見た目（待機の動きを止め、傾けて薄くする。T2）
  const down = enemyHp === 0 && !hit
  const hpBar = <HpBar label="HP" value={enemyHp} max={view.monster.hp} tone="enemy" />
  return (
    <section className="stage relative flex flex-col gap-1 rounded-3xl px-3 pt-1.5 pb-1 short:gap-0.5 short:px-2 short:pt-0.5 short:pb-0.5">
      <div className="relative flex min-h-16 items-center justify-center gap-2 short:min-h-14 short:justify-start">
        {/* 短い画面：左に設定のボタン（高い画面ではヘッダーにある） */}
        <div className="hidden shrink-0 short:block">{shortTop.settingsButton}</div>
        {/* 敵の絵と、その上に出すダメージの数字・「倒した！」（短い画面で絵が左に寄っても、絵の上に出す） */}
        <span className="relative shrink-0">
          {down && side === null ? (
            // とどめの一撃の後は、倒れた敵の上に「倒した！」を重ねる（T2。メッセージ欄は解説に使う）。
            // 吹き出し（チュートリアルの説明など）が出ている間は、重ねずに倒れた見た目だけにする
            <span className="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap short:left-0 short:translate-x-0">
              <span className="fx-pop text-ui inline-block rounded-xl bg-white/80 px-3 text-2xl font-black text-rose-700">
                <Ruby text={say(BATTLE.defeatedTag)} mode={mode} />
              </span>
            </span>
          ) : null}
          <span
            key={hit ? `enemy-${cueIndex}` : 'enemy'}
            // 短い画面では小さくする。ボスはザコより1段大きく（登場の「ため」を大きさでも伝える）。
            // 絵（M8）は MonsterArt の箱に収める。被弾（fx-shake）・倒れた見た目は、包む要素に付ける（M9 で作り直す）
            className={`inline-block transition-[opacity,transform] duration-500 ${hit ? 'fx-shake' : down ? 'rotate-[30deg] opacity-40' : ''}`}
          >
            <MonsterArt
              art={view.monster.art}
              catalog={catalog}
              label={toPlainText(view.monster.name)}
              still={down || hit}
              className={
                // ザコはボスより ひとまわり小さく（2026-12-09、ユーザーの指摘。高さ ボス:ザコ ≒ 1.5:1）
                view.battle.isBoss
                  ? side !== null
                    ? 'h-20 w-24 short:h-14 short:w-16'
                    : 'h-28 w-32 short:h-16 short:w-20'
                  : side !== null
                    ? 'h-16 w-18 short:h-11 short:w-12'
                    : 'h-18 w-21 short:h-11 short:w-12'
              }
              emojiClassName={`drop-shadow-[0_3px_2px_rgb(0_0_0_/_0.25)] ${view.battle.isBoss ? 'short:text-4xl' : 'short:text-3xl'} ${side !== null ? 'text-4xl' : 'text-5xl'} ${down ? 'grayscale' : ''}`}
            />
          </span>
          {hit && cue?.amount !== null && cue?.amount !== undefined ? (
            <span
              key={`dmg-${cueIndex}`}
              className="fx-float absolute top-0 left-1/2 text-2xl font-black text-rose-600"
            >
              -{cue.amount}
            </span>
          ) : null}
        </span>
        {side !== null ? (
          // 絵の横に出す（絵を隠さない）
          <Bubble
            text={side.text}
            mode={mode}
            size="sm"
            tone={side.id.startsWith('danger') ? 'danger' : 'tip'}
            className="min-w-0 flex-1"
          />
        ) : (
          // 短い画面：右に名前・弱点・進み具合と、敵の HP（吹き出しの間は吹き出しに場所を譲る）
          <div className="hidden min-w-0 flex-1 flex-col items-end leading-tight short:flex">
            <span className="flex w-full items-baseline justify-between gap-1">
              <span className="text-ui text-xs font-bold whitespace-nowrap text-stone-700">
                {shortTop.progress}
              </span>
              <span className="text-base font-bold">
                <Ruby text={view.monster.name} mode={mode} />
              </span>
            </span>
            <span className={`text-ui rounded-lg px-1 text-xs font-bold ${shortTop.weaknessGlow}`}>
              {shortTop.weaknessLabel}
            </span>
            <div className="w-full">{hpBar}</div>
          </div>
        )}
      </div>
      {/* 敵の HP。短い画面では、吹き出しが出ている間だけ下の段に出し、弱点の欄も添える
          （T3 は弱点の欄を光らせる。ほかのときは右の欄の中） */}
      <div className={`flex items-center gap-2 ${side === null ? 'short:hidden' : ''}`}>
        <div className="min-w-0 flex-1">{hpBar}</div>
        {side !== null ? (
          <span
            className={`text-ui hidden shrink-0 rounded-lg px-1 text-xs font-bold short:inline ${shortTop.weaknessGlow}`}
          >
            {shortTop.weaknessLabel}
          </span>
        ) : null}
      </div>
    </section>
  )
}

type MessageBoxProps = {
  readonly view: BattleView
  readonly cueText: string | null
  readonly cueKind: CueKind | null
  readonly bubble: BattleView['bubble']
  readonly mode: PlayProps['mode']
  readonly showQuestionId: boolean
  /** ザコに勝った結果のまとめ（勝った後で演出がないときだけ） */
  readonly win: { readonly outcome: OutcomeView; readonly left: number | null } | null
}

/** メッセージ欄。高さは固定（最長の問題文が入る行数。D17） */
function MessageBox({
  view,
  cueText,
  cueKind,
  bubble,
  mode,
  showQuestionId,
  win,
}: MessageBoxProps) {
  const question = view.question
  const result = view.result
  const summary = result?.attack ? attackSummary(result.attack) : []
  // 結果表示では、正解でも不正解でも解説を出す（D30）。★とジャンルの行を省いて解説の場所を空ける（解説は上限80字）
  const explaining = cueText === null && result !== null && question !== null
  return (
    <section
      className="relative flex h-[12.5rem] shrink-0 flex-col gap-1 overflow-y-auto overscroll-contain panel rounded-3xl px-3 py-2"
      aria-live="polite"
    >
      {explaining && showQuestionId && question !== null ? (
        // 観察用の ID は、解説の間も隅に出す（場所は取らない。D28）
        <span className="absolute top-0.5 right-3 font-mono text-[0.625rem] text-stone-400">
          {question.id}
        </span>
      ) : null}
      {question !== null &&
      !explaining &&
      win === null &&
      (cueKind === null || !AFTER_BATTLE.has(cueKind)) ? (
        <div className="flex items-center justify-between text-sm font-bold text-stone-600">
          <span>
            <span className="text-amber-500">{starsText(question.stars)}</span>{' '}
            <Ruby text={genreLabel(question.genre)} mode={mode} />
          </span>
          {showQuestionId ? (
            <span className="font-mono text-xs text-stone-400">{question.id}</span>
          ) : null}
        </div>
      ) : null}
      {cueText !== null ? (
        <p className="text-ui ruby-lines text-xl font-bold">
          {cueKind !== null && STRONG_CUES.has(cueKind) ? (
            // 手応えの中心の cue は、大きく、色を付けて、ポンと出す（reduced-motion でも大きさと色は残す）
            <span
              key={cueKind}
              className={`fx-pop text-3xl ${cueKind === 'weaknessHit' ? 'text-rose-600' : 'text-amber-600'}`}
            >
              <Ruby text={cueText} mode={mode} />
            </span>
          ) : (
            <Ruby text={cueText} mode={mode} />
          )}
        </p>
      ) : win !== null ? (
        <WinSummary outcome={win.outcome} left={win.left} mode={mode} />
      ) : explaining && result !== null && question !== null ? (
        <div className="flex flex-col">
          {result.correct ? (
            // 正解：〇と攻撃の要約を1行で。手応えの語は色付きで残す。必殺技や効果抜群が出たときは
            // 「正解！」を省いて〇だけにする（1行に収め、解説80字と合わせて欄に入れるため）
            <p className="text-ui ruby-lines text-base font-bold">
              <Ruby
                text={say(
                  summary.some((part) => part.tone !== 'plain')
                    ? BATTLE.correctMark
                    : BATTLE.correct,
                )}
                mode={mode}
              />
              {summary.length > 0
                ? summary.map((part) => (
                    <span key={part.text} className={TONE_CLASS[part.tone]}>
                      {' '}
                      <Ruby text={part.text} mode={mode} />
                    </span>
                  ))
                : null}
            </p>
          ) : (
            <p className="text-ui ruby-lines text-base font-bold">
              <Ruby
                text={say(BATTLE.wrongAnswerIs, { choice: result.correctChoice })}
                mode={mode}
              />
            </p>
          )}
          {/* 解説（上限80字）が問題欄に収まるよう、少し小さい字にする。収まらなければ欄の中でスクロールする */}
          <p className="text-content ruby-lines text-[0.9375rem]">
            <Ruby text={question.explanation} mode={mode} />
          </p>
        </div>
      ) : question !== null ? (
        <p className="text-content ruby-lines text-lg font-bold">
          <Ruby text={question.text} mode={mode} />
        </p>
      ) : bubble !== null && bubble.place === 'message' ? (
        <Bubble
          text={bubble.text}
          mode={mode}
          tone={bubble.id.startsWith('danger') ? 'danger' : 'tip'}
        />
      ) : (
        <p className="text-ui ruby-lines text-xl font-bold">
          <Ruby text={say(BATTLE.chooseGenre)} mode={mode} />
        </p>
      )}
    </section>
  )
}

/**
 * ザコに勝った結果のまとめ（D31・10.10）。倒した → 経験値 →（上がれば）レベルアップと増えた最大値 →
 * 次のレベルまで → ボスまでの残り。1つずつ流さず一度に見せ、［次へ 進む］で進む
 */
function WinSummary({
  outcome,
  left,
  mode,
}: {
  readonly outcome: OutcomeView
  readonly left: number | null
  readonly mode: PlayProps['mode']
}) {
  return (
    <div className="text-ui ruby-lines flex flex-col gap-0.5">
      <p className="text-lg font-bold">
        <Ruby text={say(OUTCOME.defeated, { monster: outcome.monster.name })} mode={mode} />
      </p>
      {outcome.exp > 0 ? (
        <p className="text-base font-bold">
          <Ruby text={say(OUTCOME.exp, { exp: outcome.exp })} mode={mode} />
        </p>
      ) : null}
      {outcome.levelUp !== null ? (
        <p className="fx-pop text-lg font-black text-emerald-700">
          <Ruby text={say(OUTCOME.levelUp, { level: outcome.levelUp.to })} mode={mode} />
          <span className="block text-sm font-bold">
            <Ruby
              text={say(OUTCOME.growth, {
                hp: outcome.levelUp.maxHpGain,
                mp: outcome.levelUp.maxMpGain,
              })}
              mode={mode}
            />
          </span>
        </p>
      ) : null}
      <p className="text-sm text-stone-600">
        <Ruby
          text={
            outcome.toNextLevel === null
              ? say(OUTCOME.maxLevel)
              : say(OUTCOME.nextLevel, { exp: outcome.toNextLevel })
          }
          mode={mode}
        />
      </p>
      {left !== null ? (
        <p className="text-base font-bold text-amber-700">
          <Ruby
            text={left > 0 ? say(BATTLE.bossAhead, { n: left }) : say(BATTLE.bossNext)}
            mode={mode}
          />
        </p>
      ) : null}
    </div>
  )
}

type ChoiceGridProps = PlayProps & { readonly view: BattleView; readonly highlight: Highlight }

/** 4択（ジャンル選択中はジャンル、出題中・結果表示は選択肢）。候補が1〜3個でも崩れない */
function ChoiceGrid({ save, dispatch, guard, view, highlight, cue }: ChoiceGridProps) {
  const mode = save.profile.display
  const phase = view.battle.phase
  if (phase === 'selectGenre') {
    return (
      <div className="grid min-h-[7.5rem] grid-cols-2 gap-2">
        {view.genres.map((g) => (
          <Button
            key={g.genre}
            variant="secondary"
            disabled={cue !== null}
            glow={isGenreHighlight(highlight, g.genre)}
            onClick={guard(() =>
              sendGame(dispatch, save, [{ type: 'chooseGenre', genre: g.genre }]),
            )}
            className="flex flex-col items-center justify-center px-2 text-base leading-tight"
          >
            <span>
              <Ruby text={genreLabel(g.genre)} mode={mode} />
            </span>
            {g.stars !== null || g.isWeakness ? (
              <span className="text-sm">
                {g.stars !== null ? <span className="text-amber-500">★{g.stars}</span> : null}
                {g.isWeakness ? (
                  <span className="ml-1 rounded bg-rose-100 px-1 text-rose-700">
                    <Ruby text={say(BATTLE.weakness)} mode={mode} />
                  </span>
                ) : null}
              </span>
            ) : null}
          </Button>
        ))}
      </div>
    )
  }
  const answered = phase !== 'question'
  return (
    <div className="grid min-h-[7.5rem] grid-cols-2 gap-2">
      {view.choices.map((c) => (
        <button
          key={c.text}
          type="button"
          disabled={answered || c.removed || cue !== null}
          onClick={guard(() => sendGame(dispatch, save, [{ type: 'answer', choice: c.text }]))}
          className={`text-content relative min-h-14 rounded-2xl border-2 py-1 text-base leading-snug font-bold ${c.mark !== null ? 'pr-2 pl-6' : 'px-2'} ${
            c.mark === 'correct'
              ? 'border-emerald-600 bg-emerald-50'
              : c.mark === 'wrong'
                ? 'border-rose-500 bg-rose-50'
                : c.removed
                  ? 'border-stone-200 bg-stone-100 text-stone-400 line-through'
                  : 'border-[var(--wood)] bg-[var(--parchment)] shadow-[0_3px_0_var(--wood-dark)]'
          } disabled:cursor-default`}
        >
          {c.mark !== null ? (
            <span aria-hidden="true" className="absolute top-0 left-1 text-lg">
              {c.mark === 'correct' ? '〇' : '×'}
            </span>
          ) : null}
          <Ruby text={c.text} mode={mode} />
        </button>
      ))}
    </div>
  )
}

type PlayerPanelProps = {
  readonly view: BattleView
  readonly hp: number
  readonly mp: number
  readonly cue: PlayProps['cue']
  readonly cueIndex: number
  readonly mode: PlayProps['mode']
}

function PlayerPanel({ view, hp, mp, cue, cueIndex, mode }: PlayerPanelProps) {
  const p = view.player
  // 再生中は cue の値（コンボ・ゲージ・レベル・最大値）を出す
  const combo = cue?.combo ?? view.combo
  const gauge = cue?.gauge ?? view.special.gauge
  const level = cue?.level ?? p.level
  const maxHp = cue?.maxHp ?? p.maxHp
  const maxMp = cue?.maxMp ?? p.maxMp
  return (
    <section className="panel relative flex flex-col gap-1 rounded-2xl px-3 py-1 short:gap-0.5 short:py-0.5">
      {(cue?.effect === 'playerHit' || cue?.effect === 'heal') && cue.amount !== null ? (
        <span
          key={`p-${cueIndex}`}
          className={`fx-float absolute top-0 left-1/2 text-xl font-black ${cue.effect === 'playerHit' ? 'text-rose-600' : 'text-emerald-600'}`}
        >
          {cue.effect === 'playerHit' ? '-' : '+'}
          {cue.amount}
        </span>
      ) : null}
      {/* 短い画面では1段目を折り返さない。長い名前は省略して、コンボとゲージを残す */}
      <div className="flex items-baseline justify-between gap-1 text-sm font-bold short:whitespace-nowrap">
        <span className="min-w-0 short:truncate">
          {p.name} <Ruby text={say(COMMON.level, { level })} mode={mode} />
        </span>
        <span className="text-ui short:shrink-0">
          <Ruby text={say(BATTLE.combo, { n: combo })} mode={mode} />
          <span className="ml-2 text-amber-600">
            <Ruby text={say(BATTLE.gauge)} mode={mode} />{' '}
            <span role="img" aria-label={`${gauge}/${view.special.gaugeMax}`}>
              {gaugeText(gauge, view.special.gaugeMax)}
            </span>
          </span>
        </span>
      </div>
      {/* 短い画面では HP と MP を横に並べて1段にする（M6 の D6。HP の方を広く） */}
      <div className="flex flex-col gap-1 short:flex-row short:gap-2">
        <div className="min-w-0 short:flex-[3]">
          <HpBar
            label="HP"
            value={hp}
            max={maxHp}
            tone="hp"
            danger={view.danger && cue === null}
            dangerLabel={<Ruby text={say(BATTLE.dangerLabel)} mode={mode} />}
            compactOnShort
          />
        </div>
        <div className="min-w-0 short:flex-[2]">
          <HpBar label="MP" value={mp} max={maxMp} tone="mp" compactOnShort />
        </div>
      </div>
    </section>
  )
}
