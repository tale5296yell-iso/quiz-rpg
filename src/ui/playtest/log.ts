// プレイテストの記録（M3 の 2.9・D6・D22・D28）。純粋関数。
// reducer が、操作の前後の状態と操作から記録を作る（無効な操作は reducer が同じ状態を返すので、記録されない）。
// 保存データとは別に localStorage に持つ（storage.ts）。記録の形を変えたら version を上げる。

import { normalizePlayerName } from '../../data/playerName.ts'
import type { Save } from '../../data/saveSchema.ts'
import { at } from '../../game/array.ts'
import type { GameContext } from '../../game/context.ts'
import { highestCompanionLevel, partyHpTotals } from '../../game/party.ts'
import { isHpDanger, isWeaknessKnown, runLossAdvice } from '../../game/save.ts'
import { visiblePanels } from '../../game/shufflePanel.ts'
import { canCast } from '../../game/spells.ts'
import {
  type BattlePhase,
  type Difficulty,
  type DisplayMode,
  type GenreId,
  type SpellId,
  STARS,
  type Stars,
} from '../../game/types.ts'
import type { CueKind } from '../effects/timeline.ts'
import {
  type AppAction,
  type AppState,
  currentSave,
  readyCtx,
  type Via,
} from '../state/appState.ts'
import { visibleTipIds } from '../view/battleView.ts'

/**
 * 記録の形の版（2：撤退・結果表示を読んだ秒数を加え、「じつは…」をなくした。M3 の D33。
 * 3：記録を始めたときの難易度・表示モードを加えた。M6 の D11。
 * 4：いやしのショートカットをなくし、フィールドで唱えた呪文と、大技を ためた記録を加えた。M7 の D9。
 * 家族の正式なプレイテストは M6 で終えたので上げた。公開は M12。
 * 5：仲間が戦う形（M19 の D15）。大技・MP をなくし、仲間のスキルを使った記録（skill）を加えた。
 * HP は つれている仲間の合計。危険時の案内は いやし の待ちがないか）
 */
export const LOG_VERSION = 5

/** 回答に時間がかかったとみなす秒数（集計の一覧に出す） */
export const SLOW_ANSWER_SECONDS = 20
/** 結果表示を「読まずに押した」とみなす秒数 */
export const QUICK_NEXT_SECONDS = 1

export type BattleKind = 'tutorial' | 'zako' | 'boss'

type Base = { readonly at: number; readonly starPreview: boolean }

export type LogEntry = Base &
  (
    | {
        readonly type: 'spell'
        readonly spell: SpellId
        readonly via: Via
        readonly battle: BattleKind
        /** field はフィールド（戦闘の外。いやし だけ） */
        readonly phase: 'selectGenre' | 'question' | 'field'
        /** つれている仲間の HP の合計 */
        readonly hp: number
        readonly maxHp: number
        /** 危険時の案内が出ていた */
        readonly danger: boolean
      }
    | { readonly type: 'opportunity'; readonly spell: 'miyaburu' | 'futatsukeshi' }
    /** 仲間の スキルを使った（M19） */
    | { readonly type: 'skill'; readonly companionId: string; readonly battle: BattleKind }
    /** healReady：いやし を覚えていて、待ちがなく唱えられた */
    | { readonly type: 'danger'; readonly healReady: boolean }
    | { readonly type: 'tip'; readonly tip: string }
    | {
        readonly type: 'genre'
        readonly genre: GenreId
        readonly battle: BattleKind
        readonly weaknessKnown: boolean
        readonly isWeakness: boolean
        /** 候補に弱点のジャンルがあった（弱点を分かって選んでいるかの分母） */
        readonly weaknessInOptions: boolean
        /** 候補にエリアのテーマのジャンルがあった・テーマのジャンルを選んだ（テーマの一言の効き目） */
        readonly themeInOptions: boolean
        readonly isTheme: boolean
        /** ★の先出しのときの、候補の★ */
        readonly optionStars: readonly (Stars | null)[]
        readonly stars: Stars | null
      }
    | {
        readonly type: 'question'
        readonly questionId: string
        readonly genre: GenreId
        readonly stars: Stars
      }
    | {
        readonly type: 'answer'
        readonly questionId: string
        readonly genre: GenreId
        readonly stars: Stars
        readonly correct: boolean
        readonly seconds: number | null
        readonly battle: BattleKind
      }
    /** 結果表示（正解・不正解と解説）の演出が終わった。読んでいた秒数を測る起点 */
    | {
        readonly type: 'resultShown'
        readonly correct: boolean
        /** どの問題の結果表示か（「次へ」の記録と結び付ける。再開などで別の問題と結び付かないように） */
        readonly questionId: string
      }
    /** 結果表示で「次へ」を押した。演出が終わってからの秒数（D33） */
    | { readonly type: 'resultRead'; readonly correct: boolean; readonly seconds: number }
    /** エリアを出た（撤退）。どの場面で、何体目で（D33） */
    | {
        readonly type: 'retreat'
        readonly phase: BattlePhase | 'interlude'
        readonly battle: BattleKind | null
        readonly defeatedCount: number
      }
    | { readonly type: 'spellMenuClosed' }
    | { readonly type: 'skip'; readonly cue: CueKind }
    | {
        readonly type: 'loss'
        readonly isBoss: boolean
        /** restartArea は M13 から「ステージの初めから」（記録の形を変えないよう、名前は残す。LOG_VERSION は上げない） */
        readonly choice: 'retryBoss' | 'restartArea' | 'exit'
        readonly recommendRetry: boolean
        readonly suggestRelaxed: boolean
      }
    | {
        readonly type: 'battleEnd'
        readonly result: 'won' | 'lost'
        readonly battle: BattleKind
        readonly level: number
      }
    | {
        readonly type: 'setting'
        readonly what: 'difficulty' | 'display'
        readonly value: Difficulty | DisplayMode
        /** のんびりの提案に応じた */
        readonly suggested: boolean
      }
    | { readonly type: 'areaStart'; readonly areaId: string }
    | {
        readonly type: 'areaClear'
        readonly areaId: string
        readonly newRecords: readonly string[]
        readonly damageTaken: number
        readonly questions: number
      }
    | { readonly type: 'afterClear'; readonly choice: 'again' | 'map' }
  )

export type PlayerLog = {
  readonly id: string
  readonly name: string
  readonly createdAt: number
  /**
   * 記録を始めたときの難易度・表示モード（M6 の D11）。プレイヤーを作ったときのほか、記録を消した後や
   * 読み込んだプレイヤーでも、その場で記録が始まるので「作ったとき」とは限らない。途中の変更は setting に残る
   */
  readonly start: { readonly difficulty: Difficulty; readonly display: DisplayMode }
  readonly entries: readonly LogEntry[]
  /** 最後にいた画面と時刻（途中でやめたか） */
  readonly last: { readonly screen: string; readonly at: number } | null
}

export type PlaytestLog = {
  readonly version: typeof LOG_VERSION
  readonly players: Readonly<Record<string, PlayerLog>>
}

export function emptyLog(): PlaytestLog {
  return { version: LOG_VERSION, players: {} }
}

function battleKind(save: Save): BattleKind {
  const battle = save.run?.battle
  if (battle?.isTutorial === true) return 'tutorial'
  return battle?.isBoss === true ? 'boss' : 'zako'
}

function screenName(state: AppState, save: Save | null): string {
  if (state.route !== 'play' || save === null) return state.route
  const battle = save.run?.battle
  if (save.run === null) return 'map'
  return battle === null || battle === undefined ? 'interlude' : battle.phase
}

function nowOf(action: AppAction): number | null {
  return 'now' in action ? action.now : null
}

/** 記録の本体（どの操作で、何を記録するか） */
function entriesFor(
  prev: AppState,
  action: AppAction,
  next: AppState,
  ctx: GameContext,
  base: Base,
): LogEntry[] {
  const before = currentSave(prev)
  const after = currentSave(next)
  const out: LogEntry[] = []
  switch (action.type) {
    case 'game': {
      if (before === null || after === null || before === after) return out
      // 中断中の笛は、再開画面用に残した戦闘の出来事をもう一度記録しない。
      if (action.bodies[0]?.type === 'blowWhistle') return out
      const prevBattle = before.run?.battle ?? null
      // 実際に通った行動だけを記録する（2つ目が無効なら、1つ目だけ。通った数は eventSeq の差）
      const passed = action.bodies.slice(0, after.eventSeq - before.eventSeq)
      for (const body of passed) {
        switch (body.type) {
          case 'startStage':
            out.push({ ...base, type: 'areaStart', areaId: body.areaId })
            if (prev.route === 'afterClear')
              out.push({ ...base, type: 'afterClear', choice: 'again' })
            break
          case 'useSkill':
            out.push({
              ...base,
              type: 'skill',
              companionId: body.companionId,
              battle: battleKind(before),
            })
            break
          case 'castSpell': {
            const phase =
              prevBattle === null
                ? 'field'
                : prevBattle.phase === 'selectGenre' || prevBattle.phase === 'question'
                  ? prevBattle.phase
                  : null
            if (before.run !== null && phase !== null) {
              const totals = partyHpTotals(before, before.run.members, ctx)
              out.push({
                ...base,
                type: 'spell',
                spell: body.spell,
                via: action.via,
                battle: battleKind(before),
                phase,
                hp: totals.hp,
                maxHp: totals.maxHp,
                danger: isHpDanger(before, ctx),
              })
            }
            break
          }
          case 'chooseShuffle':
          case 'chooseGenre':
            if (prevBattle !== null) {
              const monster = ctx.index.monsterById.get(prevBattle.monsterId)
              const known = isWeaknessKnown(before, prevBattle.monsterId)
              const areaId = before.run?.areaId
              const theme =
                areaId === undefined ? undefined : ctx.index.areaById.get(areaId)?.theme[0]
              const options = visiblePanels(prevBattle)
              const genre =
                body.type === 'chooseGenre'
                  ? body.genre
                  : after.run?.battle?.current?.question.genre
              if (genre === undefined) break
              const optionGenres = options.map((o) => o.genre)
              out.push({
                ...base,
                type: 'genre',
                genre,
                battle: battleKind(before),
                weaknessKnown: known,
                isWeakness: monster?.weakness === genre,
                weaknessInOptions: monster !== undefined && optionGenres.includes(monster.weakness),
                themeInOptions: theme !== undefined && optionGenres.includes(theme),
                isTheme: theme === genre,
                optionStars: options.map((o) => o.stars ?? null),
                stars:
                  options.find((o) => o.genre === (body.type === 'chooseShuffle' ? null : genre))
                    ?.stars ?? null,
              })
            }
            break
          case 'answer': {
            const current = prevBattle?.current
            if (current !== null && current !== undefined) {
              const q = current.question
              const shown = [...(prev.playtestLog.players[before.id]?.entries ?? [])]
                .reverse()
                .find((e) => e.type === 'question' && e.questionId === q.id)
              out.push({
                ...base,
                type: 'answer',
                questionId: q.id,
                genre: q.genre,
                stars: q.stars,
                correct: body.choice === q.correct,
                seconds:
                  shown === undefined ? null : Math.round((action.now - shown.at) / 100) / 10,
                battle: battleKind(before),
              })
            }
            break
          }
          case 'retryBoss':
          case 'restartStage':
          case 'exit':
            if (body.type === 'exit') {
              out.push({
                ...base,
                type: 'retreat',
                phase: prevBattle?.phase ?? 'interlude',
                battle: prevBattle === null ? null : battleKind(before),
                defeatedCount: before.run?.defeatedCount ?? 0,
              })
            }
            if (prevBattle?.phase === 'lost') {
              const advice = runLossAdvice(before, ctx.balance)
              out.push({
                ...base,
                type: 'loss',
                isBoss: prevBattle.isBoss,
                choice: body.type === 'restartStage' ? 'restartArea' : body.type,
                recommendRetry: advice.recommendRetry,
                suggestRelaxed: advice.suggestRelaxed,
              })
            }
            break
          case 'next':
            if (prevBattle?.phase === 'result') {
              const shown = [...(prev.playtestLog.players[before.id]?.entries ?? [])]
                .reverse()
                .find((x) => x.type === 'resultShown')
              // 同じ問題の結果表示のときだけ（演出が終わらないまま再開した場合などに、前の問題と結び付けない）
              if (
                shown !== undefined &&
                shown.type === 'resultShown' &&
                shown.questionId === prevBattle.current?.question.id
              ) {
                out.push({
                  ...base,
                  type: 'resultRead',
                  correct: shown.correct,
                  seconds: Math.round((base.at - shown.at) / 100) / 10,
                })
              }
              const phase = after.run?.battle?.phase
              if (phase === 'won' || phase === 'lost') {
                out.push({
                  ...base,
                  type: 'battleEnd',
                  result: phase,
                  battle: battleKind(before),
                  level: highestCompanionLevel(after, ctx.balance) ?? 1,
                })
              }
            }
            break
          default:
            break
        }
      }
      for (const event of after.events) {
        if (event.type === 'questionShown') {
          const q = after.run?.battle?.current?.question
          if (q !== undefined) {
            out.push({
              ...base,
              type: 'question',
              questionId: q.id,
              genre: q.genre,
              stars: q.stars,
            })
            if (canCast(after, 'futatsukeshi', ctx)) {
              out.push({ ...base, type: 'opportunity', spell: 'futatsukeshi' })
            }
          }
        }
        if (event.type === 'battleStart' && canCast(after, 'miyaburu', ctx)) {
          out.push({ ...base, type: 'opportunity', spell: 'miyaburu' })
        }
        if (event.type === 'areaCleared') {
          out.push({
            ...base,
            type: 'areaClear',
            areaId: event.areaId,
            newRecords: event.newRecords,
            damageTaken: after.run?.damageTaken ?? 0,
            questions: after.run?.questionsAnswered ?? 0,
          })
        }
      }
      // 危険時の案内：ジャンル選択に入ったターンごとに数える
      const afterBattle = after.run?.battle
      const newTurn =
        afterBattle?.phase === 'selectGenre' &&
        (prevBattle === null ||
          prevBattle.phase !== 'selectGenre' ||
          prevBattle.monsterId !== afterBattle.monsterId)
      if (newTurn && isHpDanger(after, ctx)) {
        out.push({
          ...base,
          type: 'danger',
          healReady: canCast(after, 'iyashi', ctx),
        })
      }
      for (const tip of visibleTipIds(before, ctx)) out.push({ ...base, type: 'tip', tip })
      return out
    }
    case 'setDifficulty':
    case 'setDisplay': {
      if (before === null || after === null || before === after) return out
      const lost = before.run?.battle?.phase === 'lost'
      const advice = lost ? runLossAdvice(before, ctx.balance) : null
      out.push(
        action.type === 'setDifficulty'
          ? {
              ...base,
              type: 'setting',
              what: 'difficulty',
              value: action.difficulty,
              suggested: advice?.suggestRelaxed === true && action.difficulty === 'relaxed',
            }
          : { ...base, type: 'setting', what: 'display', value: action.display, suggested: false },
      )
      return out
    }
    case 'spellMenu':
      if (prev.spellMenuOpen && !action.open) out.push({ ...base, type: 'spellMenuClosed' })
      return out
    case 'playbackDone': {
      // 結果表示の演出が終わった（ここから「次へ」までを、読んでいた時間とみなす）
      const battle = after?.run?.battle
      const questionId = battle?.current?.question.id
      if (battle?.phase === 'result' && after !== null && questionId !== undefined) {
        const picked = after.events.find((x) => x.type === 'answered')
        out.push({
          ...base,
          type: 'resultShown',
          correct: picked?.type === 'answered' ? picked.correct : false,
          questionId,
        })
      }
      return out
    }
    case 'cueSkipped':
      out.push({ ...base, type: 'skip', cue: action.cue })
      return out
    case 'navigate':
      if (prev.route === 'afterClear' && action.route === 'map')
        out.push({ ...base, type: 'afterClear', choice: 'map' })
      return out
    default:
      return out
  }
}

/** 操作の後の記録。記録の対象の操作でなければ、受け取った記録をそのまま返す */
export function updateLog(prev: AppState, action: AppAction, next: AppState): PlaytestLog {
  const log = next.playtestLog
  const now = nowOf(action)
  if (action.type === 'createPlayer') {
    return {
      ...log,
      players: {
        ...log.players,
        [action.id]: {
          id: action.id,
          name: normalizePlayerName(action.name) ?? action.name,
          createdAt: action.now,
          start: { difficulty: action.difficulty, display: action.display },
          entries: [],
          last: null,
        },
      },
    }
  }
  const ctx = readyCtx(next)
  // タイトルへ戻ったときは、戻る前のプレイヤーに「最後にいた画面」を書く（途中でやめたかの判定のため）
  const save = currentSave(next) ?? currentSave(prev)
  if (ctx === null || save === null || now === null) return log
  const player = log.players[save.id] ?? {
    id: save.id,
    name: save.profile.name,
    createdAt: save.profile.createdAt,
    start: { difficulty: save.profile.difficulty, display: save.profile.display },
    entries: [],
    last: null,
  }
  const entries = entriesFor(prev, action, next, ctx, {
    at: now,
    starPreview: next.device.starPreview,
  })
  const last = { screen: screenName(next, save), at: now }
  return {
    ...log,
    players: {
      ...log.players,
      [save.id]: {
        ...player,
        name: save.profile.name,
        entries: [...player.entries, ...entries],
        last,
      },
    },
  }
}

// ── 集計（観察シートの項目の順。M3 の 2.9） ──

const SPELL_NAMES: Readonly<Record<SpellId, string>> = {
  iyashi: 'いやし',
  miyaburu: 'みやぶる',
  futatsukeshi: 'ふたつけし',
  yobinaoshi: 'よびなおし',
  mamorinotate: 'まもりのたて',
  betsunomichi: 'べつのみち',
  attakasupu: 'あったか スープ',
  saabisu: 'サービス もんだい',
  koutai: 'こうたい',
  erabiboshi: 'えらびぼし',
  mitooshi: 'みとおし',
  wakeai: 'わけあい',
  shionoaizu: 'しおのあいず',
}

function percent(part: number, whole: number): string {
  return whole === 0 ? '—' : `${Math.round((part / whole) * 100)}%`
}

const BATTLE_NAMES: Readonly<Record<BattleKind, string>> = {
  tutorial: 'チュートリアル戦',
  zako: 'ザコ戦',
  boss: 'ボス戦',
}

const PHASE_NAMES: Readonly<Record<BattlePhase | 'interlude', string>> = {
  selectGenre: 'ジャンル選択',
  question: '出題中',
  result: '結果表示',
  won: '勝った後',
  lost: '負けた後',
  interlude: '戦闘の間',
}

const DIFFICULTY_NAMES: Readonly<Record<Difficulty, string>> = {
  relaxed: 'のんびり',
  normal: 'ふつう',
  challenge: '挑戦',
}

const DISPLAY_NAMES: Readonly<Record<DisplayMode, string>> = {
  furigana: 'ふりがな',
  kanji: '漢字だけ',
}

type AnswerEntry = Extract<LogEntry, { type: 'answer' }>

/** 回答ごとに、その問題の出題中に ふたつけし を使ったか（同じ問題の question の記録の後の spell で分かる） */
function answersWithFutatsukeshi(
  entries: readonly LogEntry[],
): { readonly answer: AnswerEntry; readonly futatsukeshi: boolean }[] {
  const out: { readonly answer: AnswerEntry; readonly futatsukeshi: boolean }[] = []
  let used = false
  for (const entry of entries) {
    if (entry.type === 'question') used = false
    else if (entry.type === 'spell' && entry.spell === 'futatsukeshi' && entry.phase === 'question')
      used = true
    else if (entry.type === 'answer') {
      out.push({ answer: entry, futatsukeshi: used })
      used = false
    }
  }
  return out
}

/**
 * ジャンル×★の「正解数/出題数」の表（M6 の D11。なぞなぞの★ごとの正答率や、★とずれる問題の見直しに使う）。
 * 出題のあったジャンルだけを、出題の多い順に並べる。ふたつけし を使った問題は2択になって正答率が高く出るので、
 * 表に入れず、数だけを添える（ゲームデザイナー役の実装レビューの推奨2）
 */
export function genreStarTable(entries: readonly LogEntry[]): string[] {
  const all = answersWithFutatsukeshi(entries)
  if (all.length === 0) return ['- ジャンル×★の正解数/出題数：回答なし']
  const answers = all.filter((a) => !a.futatsukeshi).map((a) => a.answer)
  const excluded = all.length - answers.length
  const genres = [...new Set(answers.map((a) => a.genre))]
  const count = (genre: GenreId) => answers.filter((a) => a.genre === genre).length
  genres.sort((a, b) => count(b) - count(a))
  const rows = genres.map((genre) => {
    const cells = STARS.map((star) => {
      const asked = answers.filter((a) => a.genre === genre && a.stars === star)
      return asked.length === 0 ? '—' : `${asked.filter((a) => a.correct).length}/${asked.length}`
    })
    return `| ${genre} | ${cells.join(' | ')} |`
  })
  return [
    `- ジャンル×★の正解数/出題数（ふたつけしを使った ${excluded}問は入れていない）：`,
    '',
    `| ジャンル | ${STARS.map((star) => `★${star}`).join(' | ')} |`,
    `|---|${STARS.map(() => '---|').join('')}`,
    ...rows,
  ]
}

function median(values: readonly number[]): string {
  if (values.length === 0) return '—'
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const value =
    sorted.length % 2 === 1 ? at(sorted, mid) : (at(sorted, mid - 1) + at(sorted, mid)) / 2
  return `${Math.round(value * 10) / 10}秒`
}

function minutes(ms: number): string {
  return `${Math.round(ms / 6000) / 10}分`
}

function pick<T extends LogEntry['type']>(
  entries: readonly LogEntry[],
  type: T,
): Extract<LogEntry, { type: T }>[] {
  return entries.filter((e): e is Extract<LogEntry, { type: T }> => e.type === type)
}

/** 1人分の集計を、観察シートに貼れる文章にする（時刻の書き方は呼ぶ側が渡す。このファイルは時刻の API を使わない） */
export function summarizeLog(player: PlayerLog, formatTime: (at: number) => string): string {
  const e = player.entries
  const lines: string[] = [`### ${player.name}（記録 ${formatTime(player.createdAt)} から）`, '']
  const lastEnd = pick(e, 'battleEnd').at(-1)
  lines.push(
    `- 記録を始めたとき：${DIFFICULTY_NAMES[player.start.difficulty]}・${DISPLAY_NAMES[player.start.display]}、最後の戦闘の後の Lv：${lastEnd === undefined ? '—' : lastEnd.level}`,
  )
  lines.push('')

  // チュートリアル
  const tutorialGenres = pick(e, 'genre').filter((g) => g.battle === 'tutorial')
  const firstTutorial = tutorialGenres[0]
  lines.push('**チュートリアル**')
  lines.push(
    `- 1問目に弱点を選んだ：${firstTutorial === undefined ? '—' : firstTutorial.isWeakness ? 'はい' : 'いいえ'}` +
      `（チュートリアル戦のジャンル選択 ${tutorialGenres.length}回、うち弱点 ${tutorialGenres.filter((g) => g.isWeakness).length}回）`,
  )
  // チュートリアルの後の選び方（弱点の意味が伝わったか、テーマの一言が効いたか）
  const laterGenres = pick(e, 'genre').filter((g) => g.battle !== 'tutorial')
  const knownChoices = laterGenres.filter((g) => g.weaknessKnown && g.weaknessInOptions)
  const unknownChoices = laterGenres.filter((g) => !g.weaknessKnown && g.themeInOptions)
  lines.push(
    `- チュートリアルの後、弱点が分かっていて候補にあるとき、弱点を選んだ：${percent(knownChoices.filter((g) => g.isWeakness).length, knownChoices.length)}（${knownChoices.length}回中）`,
  )
  lines.push(
    `- チュートリアルの後、弱点が「？」でテーマのジャンルが候補にあるとき、テーマを選んだ：${percent(unknownChoices.filter((g) => g.isTheme).length, unknownChoices.length)}（${unknownChoices.length}回中）`,
  )
  lines.push('')

  // 呪文（救済）
  const spells = pick(e, 'spell')
  const opp = pick(e, 'opportunity')
  const dangers = pick(e, 'danger')
  const iyashi = spells.filter((s) => s.spell === 'iyashi')
  lines.push('**スキル**')
  lines.push(
    `- いやし：${iyashi.length}回（フィールド ${iyashi.filter((s) => s.phase === 'field').length}）、` +
      `危険時に唱えた ${iyashi.filter((s) => s.danger).length}回、HP 満タンの半分より上で唱えた ${iyashi.filter((s) => s.hp * 2 > s.maxHp).length}回`,
  )
  for (const spell of ['miyaburu', 'futatsukeshi'] as const) {
    lines.push(
      `- ${SPELL_NAMES[spell]}：${spells.filter((s) => s.spell === spell).length}回 / 機会 ${opp.filter((o) => o.spell === spell).length}`,
    )
  }
  // v0.3 のスキル（M15）は回数だけ
  for (const spell of ['yobinaoshi', 'mamorinotate'] as const) {
    lines.push(`- ${SPELL_NAMES[spell]}：${spells.filter((s) => s.spell === spell).length}回`)
  }
  lines.push(`- 仲間の スキルを使った：${pick(e, 'skill').length}回`)
  lines.push(`- スキルの窓を開いて、使わずに閉じた：${pick(e, 'spellMenuClosed').length}回`)
  lines.push(
    `- 危険時の案内：${dangers.length}ターン（いやし を唱えられた ${dangers.filter((d) => d.healReady).length}）、` +
      `案内の後にいやし ${iyashi.filter((s) => s.danger).length}回`,
  )
  const tips = pick(e, 'tip').map((t) => t.tip)
  lines.push(`- 出した説明：${tips.length === 0 ? 'なし' : tips.join('、')}`)
  lines.push('')

  // 詰まり
  const ends = pick(e, 'battleEnd')
  const losses = pick(e, 'loss')
  const bossLosses = ends.filter((b) => b.battle === 'boss' && b.result === 'lost')
  lines.push('**詰まり**')
  lines.push(
    `- ボスに負けた：${bossLosses.length}回（Lv ${bossLosses.map((b) => b.level).join('・') || '—'}）、ザコに負けた：${ends.filter((b) => b.battle !== 'boss' && b.result === 'lost').length}回`,
  )
  lines.push(
    `- 負けた後の選択：${losses.map((l) => `${l.isBoss ? 'ボス' : 'ザコ'}→${l.choice === 'retryBoss' ? 'もういちど' : l.choice === 'restartArea' ? 'ステージの初めから' : '出る'}${l.recommendRetry ? '（おすすめ表示）' : ''}`).join('、') || '—'}`,
  )
  const retreats = pick(e, 'retreat')
  lines.push(
    `- エリアを出た：${retreats.map((r) => `${r.battle === null ? '戦闘の間' : `${BATTLE_NAMES[r.battle]}の${PHASE_NAMES[r.phase]}`}（${r.defeatedCount}体を倒した後）`).join('、') || 'なし'}`,
  )
  const suggested = losses.filter((l) => l.suggestRelaxed).length
  const accepted = pick(e, 'setting').filter((s) => s.suggested).length
  lines.push(`- のんびりの提案：${suggested}回出て、応じた ${accepted}回`)
  lines.push('')

  // テンポ
  const answers = pick(e, 'answer')
  const correct = answers.filter((a) => a.correct)
  const starts = pick(e, 'areaStart')
  const clears = pick(e, 'areaClear')
  const firstStart = starts[0]
  const clearEntries = e.filter((x) => x.type === 'areaClear')
  const firstClear = clearEntries[0]
  lines.push('**テンポ**')
  lines.push(
    `- 森の初クリアまで：${firstStart !== undefined && firstClear !== undefined ? minutes(firstClear.at - firstStart.at) : '—'}、クリア ${clears.length}回`,
  )
  lines.push(
    `- 回答：${answers.length}問（正解 ${correct.length}・${percent(correct.length, answers.length)}）`,
  )
  // 結果表示（解説）を読んでいた秒数（D30 の効き目。正解でも解説を出す）
  const reads = pick(e, 'resultRead')
  for (const isCorrect of [true, false]) {
    const r = reads.filter((x) => x.correct === isCorrect)
    lines.push(
      `- ${isCorrect ? '正解' : '不正解'}の結果表示を見ていた秒数：中央値 ${median(r.map((x) => x.seconds))}、` +
        `${QUICK_NEXT_SECONDS}秒未満で次へ ${percent(r.filter((x) => x.seconds < QUICK_NEXT_SECONDS).length, r.length)}（${r.length}回）`,
    )
  }
  const skips = pick(e, 'skip')
  const skipCounts = new Map<string, number>()
  for (const s of skips) skipCounts.set(s.cue, (skipCounts.get(s.cue) ?? 0) + 1)
  lines.push(
    `- 演出を飛ばした：${skips.length === 0 ? 'なし' : [...skipCounts].map(([k, n]) => `${k} ${n}`).join('、')}`,
  )
  for (const c of clears) {
    lines.push(
      `- クリア：${c.questions}問、被ダメージ ${c.damageTaken}${c.newRecords.length > 0 ? `、しんきろく（${c.newRecords.join('・')}）` : ''}`,
    )
  }
  const after = pick(e, 'afterClear')
  lines.push(
    `- クリア後の選択：${after.map((a) => (a.choice === 'again' ? 'もういちど' : 'ちずへ')).join('、') || '—'}`,
  )
  lines.push('')

  // ★の先出し
  const genres = pick(e, 'genre')
  // チュートリアル戦は案内でいきもの（★1）を選ぶので、★の先出しの比べ方からは除く
  const previewed = genres.filter((g) => g.stars !== null && g.battle !== 'tutorial')
  if (previewed.length > 0) {
    const star1 = previewed.filter((g) => g.stars === 1).length
    lines.push('**★の先出し**')
    lines.push(
      `- 先出しで選んだ ${previewed.length}回のうち ★1 ${star1}回（${percent(star1, previewed.length)}）、` +
        `選んだ★の平均 ${(previewed.reduce((s, g) => s + (g.stars ?? 0), 0) / previewed.length).toFixed(1)}`,
    )
    lines.push('')
  }

  // 問題（M5 の★の見直しと書き方の決まりに戻す。D28）
  const wrong = answers.filter((a) => !a.correct)
  const slow = answers.filter((a) => a.seconds !== null && a.seconds >= SLOW_ANSWER_SECONDS)
  const format = (a: Extract<LogEntry, { type: 'answer' }>) =>
    `${a.questionId} ★${a.stars} ${a.genre}${a.seconds === null ? '' : ` ${a.seconds}秒`}`
  lines.push('**問題**')
  lines.push(`- 不正解だった問題：${wrong.length === 0 ? 'なし' : wrong.map(format).join(' / ')}`)
  lines.push(
    `- 回答に ${SLOW_ANSWER_SECONDS}秒以上かかった問題：${slow.length === 0 ? 'なし' : slow.map(format).join(' / ')}`,
  )
  lines.push(...genreStarTable(e))
  lines.push('')

  // 設定と最後
  const settings = pick(e, 'setting')
  lines.push('**設定と最後**')
  lines.push(`- 設定の変更：${settings.map((s) => `${s.what}=${s.value}`).join('、') || 'なし'}`)
  lines.push(
    `- 最後にいた画面：${player.last === null ? '—' : `${player.last.screen}（${formatTime(player.last.at)}）`}`,
  )
  return lines.join('\n')
}
