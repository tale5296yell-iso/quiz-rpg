// 勝利・敗北の画面に出すもの（design.md 4.7・4.9・4.10・4.15、M3 の 2.4、M19 の D12）。勝利と敗北で共通。
// 経験値は仲間がもらう。ボスに負けても経験値が付き、レベルアップが起きうる（「負けても育った」を見せる）。
// いそ の スキルは ぬしに勝ったときに覚える（N7）。

import type { GameEvent, RecordField, Save } from '../../data/saveSchema.ts'
import type { Area, Content, Monster } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { retryBoostNext } from '../../game/damage.ts'
import { battleMaxHp } from '../../game/enemy.ts'
import { bossLossExp, defeatExp } from '../../game/growth.ts'
import {
  companionExp,
  companionInfo,
  companionLevel,
  type VictoryGain,
  victoryGains,
  victoryRewards,
} from '../../game/party.ts'
import { levelProgress, nextLevelExp } from '../../game/progression.ts'
import {
  bestiarySummary,
  isWeaknessKnown,
  type LossAdvice,
  runLossAdvice,
  spellsLearnedOnWin,
} from '../../game/save.ts'
import { EVOLVING_SPELLS } from '../../game/spells.ts'
import {
  isRareMonster,
  isStageClearScene,
  isTrainingClearScene,
  runHasBoss,
  stageNumber,
  zakoLeftInRun,
} from '../../game/stages.ts'
import type { GenreId, SpellId } from '../../game/types.ts'
import { whistleBlock } from '../../game/whistle.ts'
import { skillNameOf } from '../../text/allyArts.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'
import { skillGrowth } from '../../text/skillGrowth.ts'
import {
  type AttackRise,
  appendBattleRise,
  attackRise,
  type BattleAttackRise,
  rateText,
} from './attackView.ts'

/** クリア時の横並び。ぬしは呼び笛と同じ大きさ、ほかの仲間は戦闘用の倍率を使う。 */
export function celebrationParty(
  members: readonly { readonly id: string; readonly monster: Monster }[],
  content: Pick<Content, 'art' | 'areas'>,
) {
  return members.map(({ id, monster }) => {
    const image = monster.art.image
    const art = image === undefined ? undefined : content.art.monsters[image]
    const boss = content.areas.some((area) => area.bossId === id)
    const scale = boss ? 1.75 : Math.min(1.6, art?.battleScale ?? art?.scale ?? 1)
    return { id, monster, scale, aspect: art?.aspect ?? 1 }
  })
}

export type OutcomeView = {
  readonly result: 'won' | 'lost'
  readonly monster: Monster
  /** 倒したのがエリアのレアモンスター（M16 の D3。「めずらしい モンスターを たおした！」と札） */
  readonly rare: boolean
  readonly area: Area
  readonly isBoss: boolean
  /** つれている仲間が もらった経験値 */
  readonly exp: number
  readonly expText?: string
  /** このステージで もらった ほしのかけら（クリア・負けの画面に出す。M20 の D2） */
  readonly stageShards: number
  /** 今回のクリアで もらった 金の はね（なければ 0。M21 の D4） */
  readonly feathers: number
  /** 連れている仲間のレベルアップ（クリア時は面全体、それ以外は直前の戦闘だけ） */
  readonly levelUps: readonly {
    readonly id: string
    readonly name: string
    /** その子（レベルアップの行に絵を出す。いその要望） */
    readonly monster: Monster | null
    readonly to: number
    readonly attack: BattleAttackRise
    readonly maxHpGain: number
    /** スキルが つよく なった（仲間の進化レベルを通過） */
    readonly evolved: boolean
    /** スキルの段（進化した名前の数を選ぶ。M24 の D3） */
    readonly tier: number
    readonly artName: string | null
    readonly growthNote?: string | undefined
  }[]
  /** 知恵比べに勝って仲間になった子（なければ null。M19 の D9） */
  readonly joined: Monster | null
  readonly spellsLearned: readonly SpellId[]
  readonly spellUpgrade?: { readonly spell: SpellId; readonly note: string }
  /** つれている仲間（HP・Lv・次のレベルまで。上限なら toNext・progress は null。M15 の D8） */
  readonly members: readonly {
    readonly id: string
    readonly monster: Monster
    readonly level: number
    readonly hp: number
    readonly maxHp: number
    readonly toNext: number | null
    readonly progress: number | null
  }[]
  /** 判明している弱点（判明していなければ null。4.9） */
  readonly weakness: GenreId | null
  /** 負けたときの、敵の残り HP */
  readonly enemyHpLeft: number | null
  /** 負けたときに、敵の HP を削った割合（0〜1。敗北の画面の主役のバー。M15 の D8） */
  readonly dealtRatio: number | null
  /** 今のステージ（0 始まり。修行なら null）と、そのステージで倒したザコの数・ザコの数 */
  readonly stageIndex: number | null
  readonly progress: { readonly defeated: number; readonly stages: number }
  readonly cleared: {
    readonly firstClear: boolean
    readonly newRecords: readonly RecordField[]
    /** この挑戦の値（記録を更新した項目に「しんきろく！」を添える） */
    readonly combo: number
    readonly questions: number
    readonly noDamage: boolean
  } | null
  readonly bestiary: { readonly met: number; readonly total: number; readonly known: number }
  readonly advice: LossAdvice
  readonly partyHint: 'partyHint' | 'whistleHint' | 'levelHint' | null
  readonly retryRate: string | null
}

function eventsOf<T extends GameEvent['type']>(
  events: readonly GameEvent[],
  type: T,
): Extract<GameEvent, { type: T }>[] {
  return events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type)
}

/** 倒したときの見出し（レアなら「めずらしい モンスターを たおした！」。M16 の D3） */
export function defeatedHeadline(view: Pick<OutcomeView, 'monster' | 'rare'>): string {
  return view.rare
    ? say(OUTCOME.rareDefeated)
    : say(OUTCOME.defeated, { monster: view.monster.name })
}

type LevelUp = OutcomeView['levelUps'][number]

// 決着後に笛で育った仲間だけ、表示用に戦闘終了時の値へ戻す。
// 報酬の倍率・巣立ちの対象・昇級・HP増加を、後から変わったレベルや★で計算しない。
export function battleResultSave(save: Save): Save {
  const run = save.run
  if (!run || (run.battle?.phase !== 'won' && run.battle?.phase !== 'lost')) return save
  const gains = new Map<string, { exp: number; visits: number }>()
  // 戦闘を再開した後は、以前の笛は勝敗イベントより前にある。巻き戻すのは決着後だけ。
  const end = save.events.findLastIndex((e) => e.type !== 'whistleBlown') + 1
  for (const e of save.events.slice(end)) {
    if (
      e.type !== 'whistleBlown' ||
      e.first ||
      e.isNew ||
      !run.members.some((m) => m.id === e.companionId)
    )
      continue
    const gain = gains.get(e.companionId) ?? { exp: 0, visits: 0 }
    gain.exp += e.expGained
    gain.visits++
    gains.set(e.companionId, gain)
  }
  if (!gains.size) return save
  const companions = save.progress.companions.map((c) => {
    const gain = gains.get(c.id)
    return gain
      ? { ...c, exp: Math.max(0, c.exp - gain.exp), visits: Math.max(1, c.visits - gain.visits) }
      : c
  })
  const startExp = run.startExp.map((c) => ({
    ...c,
    exp: Math.max(0, c.exp - (gains.get(c.id)?.exp ?? 0)),
  }))
  return {
    ...save,
    progress: { ...save.progress, companions },
    run: { ...run, startExp },
    events: save.events.slice(0, end),
  }
}

/**
 * このステージで上がったレベル（ステージクリアの画面。途中の戦闘で上がった子も出す。いその指摘）。
 * ステージの頭の経験値（run.startExp）と今を比べる。頭の記録が無ければ null（最後の戦闘の分だけ出す）
 */
export function stageLevelUps(current: Save, ctx: GameContext): readonly LevelUp[] | null {
  const save = battleResultSave(current)
  const run = save.run
  if (run === null || run.startExp.length === 0) return null
  const start = new Map(run.startExp.map((c) => [c.id, c.exp]))
  const whistles = eventsOf(save.events, 'whistleBlown').filter((e) => !e.first && !e.isNew)
  const taken = new Set(run.members.map((m) => m.id))
  return save.progress.companions.flatMap((c): LevelUp[] => {
    const initial = start.get(c.id)
    if (!taken.has(c.id) || initial === undefined) return []
    const mine = whistles.filter((e) => e.companionId === c.id)
    // startExp は経験値合計のため笛の分だけ進めてある。昇級は実際に境界を越えた順に見る。
    const info = (exp: number, visits: number) =>
      companionInfo(
        {
          ...save,
          progress: { ...save.progress, companions: [{ ...c, exp, visits }] },
        },
        c.id,
        ctx,
      )
    let visits = Math.max(1, c.visits - mine.length)
    let was = info(initial - mine.reduce((sum, e) => sum + e.expGained, 0), visits)
    let up: LevelUp | undefined
    // 笛の直前までと直後からを別々に比較。HP増加と進化は戦闘分だけを積み上げる。
    for (const e of [...mine, null]) {
      const now = e
        ? info(ctx.balance.expTable[e.levelFrom - 1] ?? c.exp, visits)
        : companionInfo(save, c.id, ctx)
      if (was && now && now.level > was.level) {
        up = {
          id: c.id,
          name: now.monster.name,
          monster: now.monster,
          to: now.level,
          attack: appendBattleRise(up?.attack, attackRise(was.level, now.level, ctx.balance)),
          maxHpGain: (up?.maxHpGain ?? 0) + now.maxHp - was.maxHp,
          evolved: (up?.evolved ?? false) || (now.evolved && !was.evolved),
          tier: now.tier,
          artName: now.art ? skillNameOf(now) : null,
          growthNote:
            up?.growthNote ??
            (now.evolved && !was.evolved && now.art ? skillGrowth(now, ctx) : undefined),
        }
      }
      if (e) was = info(ctx.balance.expTable[e.levelTo - 1] ?? c.exp, ++visits)
    }
    return up ? [up] : []
  })
}

/**
 * ステージ合計。巣立ちの対象は戦闘ごとに変わるので、出発時からの実際の増加量を顔の並び順で出す。
 * 出発時の記録がない古いデータでは元の表示に戻す。
 */
export function stageExpText(save: Save, fallback: number): string {
  const run = save.run
  const original = say(OUTCOME.exp, { exp: fallback })
  if (run === null || run.members.length === 0) return original
  const gains: number[] = []
  for (const { id } of run.members) {
    const before = run.startExp.find((c) => c.id === id)
    if (!before) return original
    gains.push(companionExp(save, id) - before.exp)
  }
  if (gains.some((n) => n <= 0)) return original
  return formatGains(gains, fallback)
}

function formatGains(gains: number[], fallback: number): string {
  return say(OUTCOME.exp, {
    exp: new Set(gains).size === 1 ? (gains[0] ?? fallback) : gains.join(' / +'),
  })
}

/** 勝利・敗北の画面の見え方（決着の場面でなければ null） */
export function outcomeView(current: Save, ctx: GameContext): OutcomeView | null {
  const save = battleResultSave(current)
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return null
  if (battle.phase !== 'won' && battle.phase !== 'lost') return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  const area = ctx.index.areaById.get(run.areaId)
  if (monster === undefined || area === undefined) return null
  const events = save.events
  // レベルアップは連れている子だけ（控えの子も経験値の半分で上がるが、ステージの中では入れ替えられないので出さない。いその指摘 2026-12-12）
  const taken = new Set(run.members.map((m) => m.id))
  const levelUps = eventsOf(events, 'levelUp').filter((e) => taken.has(e.companionId))
  const commonExp = eventsOf(events, 'expGained').reduce((sum, e) => sum + e.amount, 0)
  let exp = commonExp
  let expText: string | undefined
  // 旧ステージでは移行時に確定した経験値を尊重する。新しい戦闘は配布直前のレベルで
  // 巣立ちの対象と倍率を決める。加算後のレベルだと進化や最年少の交代で表示がずれる。
  if (commonExp > 0 && !run.legacySkills && run.members.length > 0) {
    const companions = save.progress.companions.map((c) => {
      const up = levelUps.find((e) => e.companionId === c.id)
      return up ? { ...c, exp: ctx.balance.expTable[up.from - 1] ?? c.exp } : c
    })
    const before = { ...save, progress: { ...save.progress, companions } }
    const amount =
      battle.phase === 'lost'
        ? bossLossExp(monster, battle, ctx.balance)
        : defeatExp(monster, area, ctx.balance)
    const rewards = victoryRewards(before, run.members, amount, ctx)
    if (rewards.full === commonExp) {
      const gains = run.members.map((m) => rewards.forId(m.id))
      exp = new Set(gains).size === 1 ? (gains[0] ?? commonExp) : commonExp
      expText = formatGains(gains, commonExp)
    }
  }
  const joinedId = eventsOf(events, 'companionJoined')[0]?.companionId
  const enemyMaxHp = battleMaxHp(monster, battle, ctx.balance)
  const nameOf = (id: string) => ctx.index.monsterById.get(id)?.name ?? ''
  // ボスならエリアのクリア、ボスのいないステージの最後のザコならステージクリア（記録の欄は同じ形）
  const cleared = eventsOf(events, 'areaCleared')[0] ?? eventsOf(events, 'stageCleared')[0]
  // クリアのまとめでは、ぬしの面も修行も、経験値と同じく面全体で成長を示す。
  const stageUps =
    battle.phase === 'won' &&
    (battle.isBoss || isStageClearScene(save, area) || isTrainingClearScene(save))
      ? stageLevelUps(save, ctx)
      : null
  const upgrade = EVOLVING_SPELLS.find((id) => ctx.balance.spells[id].evolveArea === area.id)
  const summary = bestiarySummary(save, ctx.content)
  const advice = runLossAdvice(save, ctx.balance)
  let partyHint: OutcomeView['partyHint'] = null
  if (
    battle.phase === 'lost' &&
    battle.isBoss &&
    advice.recommendRetry &&
    save.profile.difficulty === 'relaxed'
  ) {
    if (save.progress.companions.length > save.progress.party.length) partyHint = 'partyHint'
    else if (ctx.content.areas.some((a) => whistleBlock(save, a, ctx) === null))
      partyHint = 'whistleHint'
    else partyHint = 'levelHint'
  }
  return {
    result: battle.phase,
    monster,
    rare: battle.phase === 'won' && isRareMonster(area, monster.id),
    area,
    isBoss: battle.isBoss,
    exp,
    ...(expText ? { expText } : {}),
    stageShards: run.stageShards,
    feathers: eventsOf(events, 'featherGained').reduce((sum, e) => sum + e.amount, 0),
    levelUps:
      stageUps ??
      [...new Set(levelUps.map((e) => e.companionId))].map((id) => {
        const mine = levelUps.filter((e) => e.companionId === id)
        const info = companionInfo(save, id, ctx)
        return {
          id,
          name: nameOf(id),
          monster: ctx.index.monsterById.get(id) ?? null,
          to: mine.at(-1)?.to ?? 1,
          attack: attackRise(mine[0]?.from ?? 1, mine.at(-1)?.to ?? 1, ctx.balance),
          maxHpGain: mine.reduce((sum, e) => sum + e.maxHpGain, 0),
          evolved: mine.some((e) => e.evolved),
          tier: info?.tier ?? 1,
          artName: info?.art ? skillNameOf(info) : null,
          growthNote: info?.art && mine.some((e) => e.evolved) ? skillGrowth(info, ctx) : undefined,
        }
      }),
    joined: joinedId === undefined ? null : (ctx.index.monsterById.get(joinedId) ?? null),
    spellsLearned: spellsLearnedOnWin(save),
    ...(cleared?.type === 'areaCleared' && cleared.firstClear && upgrade
      ? {
          spellUpgrade: {
            spell: upgrade,
            note: say(OUTCOME.fasterSpell, {
              from: ctx.balance.spells[upgrade].cooldown,
              to: ctx.balance.spells[upgrade].evolvedCooldown,
            }),
          },
        }
      : {}),
    members: run.members.flatMap((m) => {
      const info = companionInfo(save, m.id, ctx)
      if (info === null) return []
      const exp = companionExp(save, m.id)
      const next = nextLevelExp(info.level, ctx.balance)
      return [
        {
          id: m.id,
          monster: info.monster,
          level: info.level,
          hp: m.hp,
          maxHp: info.maxHp,
          toNext: next === null ? null : next - exp,
          progress: next === null ? null : levelProgress(exp, ctx.balance),
        },
      ]
    }),
    weakness: isWeaknessKnown(save, monster.id) ? monster.weakness : null,
    enemyHpLeft: battle.phase === 'lost' ? battle.enemyHp : null,
    dealtRatio:
      battle.phase === 'lost' && enemyMaxHp > 0 ? (enemyMaxHp - battle.enemyHp) / enemyMaxHp : null,
    stageIndex: stageNumber(run),
    progress: {
      defeated: run.defeatedCount,
      stages: run.zakoIds.length,
    },
    cleared:
      cleared === undefined
        ? null
        : {
            firstClear: cleared.firstClear,
            newRecords: cleared.newRecords,
            combo: run.bestComboInRun,
            questions: run.questionsAnswered,
            noDamage: run.damageTaken === 0,
          },
    bestiary: { met: summary.met, total: summary.total, known: summary.weaknessKnown },
    advice,
    partyHint,
    retryRate: retryBoostNext(save, ctx.balance)
      ? rateText(ctx.balance.relief.retryAttackPercent)
      : null,
  }
}

/** ステージの中で、ボスかステージクリアまでに残っているザコの数（run かエリアがなければ null） */
export function zakoLeft(save: Save, ctx: GameContext): number | null {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  if (run === null || area === undefined) return null
  return zakoLeftInRun(run)
}

/** 今が最後のステージ（奥にボスがいる）か */
export function inLastStage(save: Save, ctx: GameContext): boolean {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  return run !== null && area !== undefined && runHasBoss(area, run)
}

/** 次の戦闘がボスか（最後のステージでザコをすべて倒した後。［ボスに 挑む］の文言に使う） */
export function nextIsBoss(save: Save, ctx: GameContext): boolean {
  return inLastStage(save, ctx) && zakoLeft(save, ctx) === 0
}

/**
 * 結果表示・決着の後の［次へ］（メッセージの窓をタップ。ユーザーの指摘でボタンをなくした）。
 * label は窓の右下（▼ の横）の文言、info は左下の一言（ザコに勝ったときの、ボスまでの残り。M3 の D31）。
 * zakoWin はザコに勝ったときだけ渡す
 */
export function nextPrompt(
  zakoWin: {
    readonly bossNext: boolean
    readonly left: number | null
    /** 最後のステージか（ほかのステージでは「あと N匹で ステージ クリア！」。M13 の D4） */
    readonly lastStage?: boolean
  } | null,
): { readonly label: string; readonly info: string | null } {
  if (zakoWin === null) return { label: say(BATTLE.next), info: null }
  const last = zakoWin.lastStage ?? true
  const info =
    zakoWin.left === null
      ? null
      : zakoWin.bossNext || (last && zakoWin.left === 0)
        ? say(BATTLE.bossNext)
        : zakoWin.left === 0
          ? null
          : say(last ? BATTLE.bossAhead : BATTLE.stageAhead, { n: zakoWin.left })
  return { label: say(zakoWin.bossNext ? OUTCOME.advanceBoss : OUTCOME.advance), info }
}

export type VictoryGainView = VictoryGain & { readonly attack: AttackRise | null }

/**
 * ザコへの とどめの結果表示で、次の札に出す見込み（いその案 2026-12-11：倒した後のまとめを出さず、1回の［次へ］で進む）。
 * gains はつれている子ごとの経験値と上がる Lv（勝ちの処理と同じ式）、left は倒した後のステージの残り。
 * skipSummary は、倒した後のまとめを飛ばして次の場面へ進んでよいか（ステージクリアになるときは、
 * ［次へ］の2回目でステージクリアの画面が出るので飛ばさない）。ボス・知恵比べ・とどめでないときは null
 */
export function zakoWinPreview(
  save: Save,
  ctx: GameContext,
): {
  readonly gains: readonly VictoryGainView[]
  readonly left: number
  readonly lastStage: boolean
  readonly skipSummary: boolean
  /** この戦闘で もらう ほしのかけら（正解の分と、レアならその分。とどめの札に出す。M20 の D2） */
  readonly shards: number
} | null {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return null
  if (battle.phase !== 'result' || battle.enemyHp !== 0 || battle.isBoss || battle.isTutorial) {
    return null
  }
  const monster = ctx.index.monsterById.get(battle.monsterId)
  const area = ctx.index.areaById.get(run.areaId)
  if (monster === undefined || area === undefined) return null
  const left = zakoLeftInRun(run, run.defeatedCount + 1)
  const lastStage = runHasBoss(area, run)
  return {
    gains: victoryGains(save, run.members, defeatExp(monster, area, ctx.balance), ctx).map(
      (gain) => ({
        ...gain,
        attack:
          gain.levelTo === null
            ? null
            : attackRise(companionLevel(save, gain.id, ctx.balance), gain.levelTo, ctx.balance),
      }),
    ),
    left,
    lastStage,
    skipSummary: lastStage || left > 0,
    shards:
      battle.shardsGained +
      (isRareMonster(area, monster.id) ? ctx.balance.whistle.shardsRareWin : 0),
  }
}

/** 仲間の列の1マス（ステージクリア。つれている子ごと。上がった子には上がった分） */
export type PartyColumn = {
  readonly member: OutcomeView['members'][number]
  readonly up: OutcomeView['levelUps'][number] | null
}

/**
 * ステージクリアの「仲間の列」：2匹以上つれていて、だれかのレベルが上がったら、つれている子を全員1列に並べる
 * （レベルアップの箱と次のレベルまでのバーを1段にまとめ、1画面に収める。いその指摘 2026-12-12 と UI レビュー）。
 * 当たらない（1匹だけ・だれも上がらない・つれていない子が上がった）なら null（今までの行）
 */
export function partyColumns(
  view: Pick<OutcomeView, 'members' | 'levelUps'>,
): readonly PartyColumn[] | null {
  if (view.members.length < 2 || view.levelUps.length === 0) return null
  if (!view.levelUps.every((u) => view.members.some((m) => m.id === u.id))) return null
  return view.members.map((member) => ({
    member,
    up: view.levelUps.find((u) => u.id === member.id) ?? null,
  }))
}
