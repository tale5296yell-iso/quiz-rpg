// ステージ一覧の画面の判断（M13 の D4）。純粋関数。
// 地図の入り口を押すと、エリアの窓の代わりにこの画面へ切り替わる。たどり着いたステージまで選べ、最初は一番奥が選ばれている。
// ステージは縦に並べたカードで見せる（ユーザーの指摘で、道のように並べた丸い札から改めた）

import type { Save, StageRecord } from '../../data/saveSchema.ts'
import type { Area, Mission, Monster } from '../../data/schema.ts'
import type { Balance } from '../../game/balance.ts'
import type { GameContext } from '../../game/context.ts'
import { defeatExp } from '../../game/growth.ts'
import { countMet, type MissionProgress, missionProgress } from '../../game/missions.ts'
import { averageLevel, companionInfo, partyHpTotals } from '../../game/party.ts'
import { canExit, canStartWithoutParty } from '../../game/run.ts'
import {
  areaZakoIds,
  isLastStage,
  isStageClearScene,
  isTrainingClearScene,
  reachableStageIndex,
  stageAt,
  stageNumber,
  stageRecordOf,
  watchingId,
} from '../../game/stages.ts'
import { type CompanionSkillId, type GenreId, PARTY_SIZE_MAX } from '../../game/types.ts'
import { skillNameOf } from '../../text/allyArts.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { MAP, STAGE } from '../../text/screens.ts'
import { areaBestiary } from './mapView.ts'

export type StageChip = {
  readonly index: number
  /** ステージの名前（ふりがな記法つき。なければ null） */
  readonly name: string | null
  /** 最後のステージ（奥にボス） */
  readonly boss: boolean
  /** 道の絵（art.json の backdrops のキー。なければ undefined） */
  readonly field: string | undefined
  /** 選べる（たどり着いた所まで。クリア済みのエリアは全部） */
  readonly reachable: boolean
  /** クリアの旗（記録がある、またはエリアをクリア済み） */
  readonly cleared: boolean
  /** ノーダメージでクリアした */
  readonly noDamage: boolean
  /** 次に遊ぶステージ（たどり着いた一番奥で、まだクリアしていない） */
  readonly next: boolean
  readonly record: StageRecord | null
  /** ミッションの王冠3つ */
  readonly missions: readonly MissionView[]
  /** プレイヤーの難易度の目安 Lv（データに無ければ null。M25 の D6） */
  readonly guide: number | null
}

export type MissionView = {
  readonly mission: Mission
  /** 王冠を取った */
  readonly done: boolean
  /** いまのクリアで新しく取った（ステージクリア・エリアクリアの画面だけ） */
  readonly isNew: boolean
}

/**
 * ステージのミッション（M13 の 7.2。王冠3つ。テーマはステージごとにコンテンツで決める）。
 * 「○問 以内」は保存した王冠のほか、最少問題数が上限 以内でも取ったことにする（v3 から移した記録・上限を緩めたとき）。
 * 一度 取った王冠は消えない
 */
export function stageMissions(
  record: StageRecord | null,
  missions: readonly Mission[],
  newMissions: readonly number[] = [],
): readonly MissionView[] {
  const fewest = record?.fewestQuestions ?? null
  return missions.map((mission, i) => ({
    mission,
    done:
      (record?.missions[i] ?? false) ||
      (mission.kind === 'quick' && fewest !== null && fewest <= mission.questions),
    isNew: newMissions.includes(i),
  }))
}

export type StageSelectView = {
  readonly area: Area
  /** テーマのジャンル（「○○に よわい モンスターが おおい みたい」） */
  readonly theme: readonly GenreId[]
  /** テーマの一言（ふりがな記法。themeHint） */
  readonly themeHint: string
  readonly clears: number
  readonly zukan: ReturnType<typeof areaBestiary>
  readonly stages: readonly StageChip[]
  /** 最初に選んでおくステージ（このエリアに進行中の run があればそのステージ、なければ一番奥） */
  readonly defaultIndex: number
  /** このエリアに進行中の run があるときの、そのステージ */
  readonly runStageIndex: number | null
  /** このエリアの修行の途中（ステージには入れない。「修行の 続きを 終えてからね」。M21 の D5） */
  readonly runTraining: boolean
  /** ほかのエリアで修行中は、金のはねを使った修行を中断させない */
  readonly blocked: boolean
  readonly pausedRun: boolean
}

/**
 * テーマの一言（「歴史・地理に 弱い 敵が 多いよ」）。テーマが2つ以上なら「・」でつなぐ（M17 の D4。遺跡が初めて）
 */
export function themeHint(theme: readonly GenreId[]): string {
  if (theme.length === 0) return say(MAP.mixedWeaknesses)
  return say(MAP.theme, {
    genre: theme.map((g) => say(GENRE_TEXT[g].short ?? GENRE_TEXT[g].name)).join('・'),
  })
}

/** 今の顔ぶれの平均 Lv（切り捨て。顔ぶれが空なら null。目安 Lv と並べる。M25 の D6） */
export function partyLevelNow(save: Save, balance: Balance): number | null {
  return averageLevel(save, save.progress.party, balance)
}

/**
 * カードの目安 Lv の行（M25 の D6・計画レビュー G2）：「目安 Lv 12」と「今の 仲間 Lv 10」（ふりがな記法）。
 * 目安が無いステージは null（何も出さない）。顔ぶれが空なら、今の 仲間 Lv は出さない。
 * 足りるか・足りないかは色や印で示さない（並べて見比べるだけ。Q4）
 */
export function stageGuideView(
  guide: number | null,
  partyLevel: number | null,
): { readonly guide: string; readonly party: string | null } | null {
  if (guide === null) return null
  return {
    guide: say(STAGE.guideLevel, { n: guide }),
    party: partyLevel === null ? null : say(STAGE.partyLevel, { n: partyLevel }),
  }
}

export function recommendedGenres(area: Area, ctx: GameContext): readonly GenreId[] {
  // テーマのうち道中の誰の弱点でもないものは案内しない。
  const weaknesses = new Set(areaZakoIds(area).map((id) => ctx.index.monsterById.get(id)?.weakness))
  return area.theme.filter((genre) => weaknesses.has(genre))
}

export function stageSelectView(
  save: Save,
  area: Area,
  ctx: GameContext,
  paused: readonly string[] = [],
): StageSelectView {
  const areaCleared = save.progress.clearedAreaIds.includes(area.id)
  const reachable = reachableStageIndex(save, area)
  const record = save.records[area.id]
  const runHere = save.run !== null && save.run.areaId === area.id
  const runStageIndex = runHere && save.run !== null ? stageNumber(save.run) : null
  const stages = area.stages.map((stage, index): StageChip => {
    const rec = stageRecordOf(record, area, index)
    const cleared = rec !== null || areaCleared
    return {
      index,
      name: stage.name ?? null,
      boss: isLastStage(area, index),
      field: stage.fields?.[0],
      reachable: index <= reachable,
      cleared,
      noDamage: rec?.noDamageClear ?? false,
      next: index === reachable && !cleared,
      record: rec,
      missions: stageMissions(rec, stage.missions),
      guide: stage.guide?.[save.profile.difficulty] ?? null,
    }
  })
  const theme = recommendedGenres(area, ctx)
  return {
    area,
    theme,
    themeHint: themeHint(theme),
    clears: record?.clears ?? 0,
    zukan: areaBestiary(area, save),
    stages,
    defaultIndex: runStageIndex ?? reachable,
    runStageIndex,
    runTraining: runHere && runStageIndex === null,
    pausedRun: save.run !== null && paused.includes(save.run.areaId),
    blocked: save.run?.mode === 'training' && !runHere && !paused.includes(save.run.areaId),
  }
}

/**
 * 選んだステージの主なボタン。
 * - continue：このエリアの run のステージ（［続きから］）
 * - enter：新しく入る（［行く！］）。run が別のステージにあれば、出てから入る（switch）
 * - none：押せない（まだ行けない・修行の途中・決着の結果表示で出られない）
 */
export type StageAction = 'continue' | 'enter' | 'switch' | 'none'

export function stageAction(view: StageSelectView, selected: number, save: Save): StageAction {
  const chip = view.stages[selected]
  if (chip === undefined || view.blocked || view.runTraining) return 'none'
  if (view.runStageIndex === selected) return 'continue'
  if (!chip.reachable) return 'none'
  if (save.run === null) return 'enter'
  return view.pausedRun || canExit(save) ? 'switch' : 'none'
}

/** ステージクリアの画面のまとめ（倒した数と、このステージでもらった経験値。ステージクリアの場面でなければ null） */
export function stageClearSummary(
  save: Save,
  ctx: GameContext,
): { readonly defeated: number; readonly exp: number } | null {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  if (run === null || area === undefined) return null
  if (!isStageClearScene(save, area) && !isTrainingClearScene(save)) return null
  // ザコの経験値は倒せば必ず付くので、このステージのザコの経験値の和（M13 の D4）
  const exp = run.zakoIds.reduce((sum, id) => {
    const m = ctx.index.monsterById.get(id)
    return sum + (m === undefined ? 0 : defeatExp(m, area, ctx.balance))
  }, 0)
  return { defeated: run.defeatedCount, exp }
}

/**
 * クリアした直後のミッション（ステージクリア・エリアクリアの画面）。いまのクリアで新しく取った王冠に印。
 * クリアの場面でなければ null
 */
export function missionsAfterClear(save: Save, ctx: GameContext): readonly MissionView[] | null {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  const index = run === null ? null : stageNumber(run)
  const stage = area === undefined || index === null ? undefined : stageAt(area, index)
  if (
    run === null ||
    area === undefined ||
    index === null ||
    stage === undefined ||
    run.battle?.phase !== 'won'
  ) {
    return null
  }
  const event = save.events.find((e) => e.type === 'stageCleared' || e.type === 'areaCleared')
  if (event === undefined || (event.type !== 'stageCleared' && event.type !== 'areaCleared')) {
    return null
  }
  const rec = stageRecordOf(save.records[area.id], area, index)
  return stageMissions(rec, stage.missions, event.newMissions)
}

export type MissionNow = MissionView & {
  /** いまの挑戦での進み具合 */
  readonly progress: MissionProgress
  /** 回数を数えるミッションを、この挑戦で もう満たした */
  readonly met: boolean
}

/**
 * ステージの途中のミッション（戦闘・フィールドの王冠の札。M13 の 7.2）。王冠は保存したもの、進み具合はいまの挑戦。
 * run がなければ null
 */
export function missionsNow(save: Save, ctx: GameContext): readonly MissionNow[] | null {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  // 修行には王冠がない（null なら、画面は王冠の札を出さない。M21 の D2）
  const index = run === null ? null : stageNumber(run)
  const stage = area === undefined || index === null ? undefined : stageAt(area, index)
  if (run === null || area === undefined || index === null || stage === undefined) return null
  const rec = stageRecordOf(save.records[area.id], area, index)
  const party = partyHpTotals(save, run.members, ctx)
  return stageMissions(rec, stage.missions).map((m) => {
    const progress = missionProgress(m.mission, run, party)
    return { ...m, progress, met: countMet(progress) }
  })
}

/**
 * 「ミッション たっせい！」を出すミッションの番号：前は満たしていなかった、まだ王冠を取っていない、数えるもの。
 * before・after は missionsNow の met（同じステージの続き。ステージが変わったら呼ばない）
 */
export function newlyMet(
  before: readonly MissionNow[] | null,
  after: readonly MissionNow[] | null,
): number[] {
  if (before === null || after === null || before.length !== after.length) return []
  return after.flatMap((m, i) => (m.met && !m.done && before[i]?.met === false ? [i] : []))
}

/** ステージの札の「つれていく 仲間」の1匹（M19 の D10） */
export type PartyPick = {
  readonly id: string
  readonly name: string
  readonly art: Monster['art']
  readonly level: number
  readonly favorite: GenreId
  readonly skill: CompanionSkillId
  /** スキルが進化した（M20 の K9。名前を変えて見せる） */
  readonly evolved: boolean
  /** スキルの段（進化した名前の数を選ぶ。M24 の D3） */
  readonly tier: number
  readonly legacySkill?: boolean
  readonly skillName: string
  readonly picked: boolean
  /** 仲よし★（M20 の D4） */
  readonly bond: 1 | 2 | 3
  /** おすすめ：エリアのテーマ（見出しの一言のジャンル）を得意にしている（M20 の D8） */
  readonly recommended: boolean
  /** まだ よわい：顔ぶれ（いなければ仲間）のいちばん高い Lv の半分より下（M20 の D8） */
  readonly weak: boolean
  /** きょうは みてるよ：このステージの ぬし本人。連れていけない（story.md 14.3 の T1） */
  readonly watching: boolean
}

/** 顔ぶれを選ぶ窓の並べ方（M20 の D8）：レベルの高い順・おすすめ（得意が合う子が先、その中は Lv の高い順） */
export type PickOrder = 'level' | 'recommend'

export function sortPicks(list: readonly PartyPick[], order: PickOrder): PartyPick[] {
  const byLevel = (a: PartyPick, b: PartyPick) => b.level - a.level
  return [...list].sort((a, b) =>
    order === 'recommend' && a.recommended !== b.recommended
      ? a.recommended
        ? -1
        : 1
      : byLevel(a, b),
  )
}

/**
 * ステージの札の顔ぶれ（M19 の D10）：仲間（なった順）と、選んでいるか。picked が null なら前回の顔ぶれ
 * （`progress.party`。持っていない子は外す）。仲間が1匹だけで空なら、その子を入れる。
 * 仲間が0匹なら欄を出さない（list が空）。canStart は［スタート！］を押せるか（空でも知恵比べなら押せる）
 */
export function partyPickView(
  save: Save,
  area: Area,
  /** 修行の札なら null（ぬしも連れていける。M21 の D2） */
  stageIndex: number | null,
  picked: readonly string[] | null,
  ctx: GameContext,
): {
  readonly list: readonly PartyPick[]
  readonly party: readonly string[]
  readonly max: number
  readonly canStart: boolean
  /** そのステージで見ている ぬし（選べない子。いなければ null） */
  readonly watching: string | null
} {
  const owned = save.progress.companions.map((c) => c.id)
  const watching = watchingId(area, stageIndex)
  const base = (picked ?? save.progress.party).filter((id) => owned.includes(id) && id !== watching)
  const party = base.length === 0 && owned.length === 1 ? owned.slice(0, 1) : base
  const infos = owned.flatMap((id) => {
    const info = companionInfo(save, id, ctx)
    return info === null ? [] : [info]
  })
  const levels = infos.filter((i) => party.includes(i.id)).map((i) => i.level)
  const top = Math.max(1, ...(levels.length > 0 ? levels : infos.map((i) => i.level)))
  const theme = recommendedGenres(area, ctx)
  const list = infos.map((info) => ({
    id: info.id,
    name: info.monster.name,
    art: info.monster.art,
    level: info.level,
    favorite: info.monster.favorite,
    skill: info.monster.skill,
    evolved: info.evolved,
    tier: info.tier,
    legacySkill: info.art === null,
    skillName: skillNameOf(info),
    picked: party.includes(info.id),
    bond: info.bond,
    recommended: theme.includes(info.monster.favorite),
    weak: info.level * 2 < top,
    watching: info.id === watching,
  }))
  return {
    watching,
    list,
    party,
    max: PARTY_SIZE_MAX,
    canStart:
      party.length > 0 || (stageIndex !== null && canStartWithoutParty(save, area, stageIndex)),
  }
}

/** 顔を押したときの次の顔ぶれ（選んでいれば外す。満員なら足さない） */
export function togglePick(party: readonly string[], id: string): string[] {
  if (party.includes(id)) return party.filter((x) => x !== id)
  return party.length >= PARTY_SIZE_MAX ? [...party] : [...party, id]
}

/** 顔ぶれが満員で、まだ入っていない子を押した（入れられない。知らせを出す。いその指摘） */
export function pickRefused(party: readonly string[], id: string): boolean {
  return !party.includes(id) && party.length >= PARTY_SIZE_MAX
}

/** run の仲間（フィールドの画面の顔と HP。M19 の D12）。run がなければ空 */
export function runMembers(
  save: Save,
  ctx: GameContext,
): readonly {
  readonly id: string
  readonly monster: Monster
  readonly level: number
  readonly hp: number
  readonly maxHp: number
  readonly evolved: boolean
}[] {
  return (save.run?.members ?? []).flatMap((m) => {
    const info = companionInfo(save, m.id, ctx)
    return info === null
      ? []
      : [
          {
            id: m.id,
            monster: info.monster,
            level: info.level,
            hp: m.hp,
            maxHp: info.maxHp,
            evolved: info.evolved,
          },
        ]
  })
}

/**
 * ステージ一覧で選び直した顔ぶれを、いつもの顔ぶれ（progress.party）として書く形にする（M25）。
 * ぬしのステージでは、見ている ぬしは選べない（一覧に出ない）。前の顔ぶれにいた ぬしは、空きがあれば残す
 * （ぬしのステージで選び直しただけで、ぬしが顔ぶれから消えないように）
 */
export function partyToSave(
  saved: readonly string[],
  picked: readonly string[],
  watching: string | null,
): readonly string[] {
  if (watching === null || !saved.includes(watching) || picked.includes(watching)) return picked
  return picked.length < PARTY_SIZE_MAX ? [...picked, watching] : picked
}
