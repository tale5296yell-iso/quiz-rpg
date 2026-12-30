// 開発用パネルの操作（M3 の D12・D21）。step を通さずに保存データを直接書き換える純粋関数。
// ゲームのルールではないので src/game に置かない。reducer には { type: 'debug', apply } で渡す。
// 変えるものがなければ、受け取った save をそのまま返す。

import type { Save } from '../data/saveSchema.ts'
import type { Area } from '../data/schema.ts'
import type { GameContext } from '../game/context.ts'
import { companionInfo } from '../game/party.ts'
import { type ActionBody, step } from '../game/run.ts'
import {
  areaMonsterIds,
  areaTrainingIds,
  isRareMonster,
  isStageClearScene,
  isTrainingClearScene,
  lastStageIndex,
  stageAt,
} from '../game/stages.ts'
import { PARTY_SIZE_MAX } from '../game/types.ts'
import { arrive } from '../game/whistle.ts'

/** つれている仲間の HP を指定の値にする（気絶している子は そのまま。危険時の案内や、負けの流れを確かめる） */
export function setMembersHp(save: Save, hp: number): Save {
  const run = save.run
  if (run === null || run.members.every((m) => m.hp === 0 || m.hp === hp)) return save
  return {
    ...save,
    run: { ...run, members: run.members.map((m) => (m.hp === 0 ? m : { ...m, hp })) },
  }
}

/** つれている仲間を、それぞれの最大 HP まで元気にする（気絶している子は そのまま） */
function healMembers(save: Save, ctx: GameContext): Save {
  const run = save.run
  if (run === null) return save
  const members = run.members.map((m) =>
    m.hp === 0 ? m : { ...m, hp: companionInfo(save, m.id, ctx)?.maxHp ?? m.hp },
  )
  return { ...save, run: { ...run, members } }
}

/** 仲間のスキルと いそ の スキルの待ちを 0 にする（スキルの演出を確かめる。M19 の D16） */
export function fillSkills(save: Save): Save {
  const run = save.run
  if (run === null) return save
  return {
    ...save,
    run: {
      ...run,
      members: run.members.map((m) => ({ ...m, cooldown: 0 })),
      spellCooldowns: {},
    },
  }
}

/**
 * 仲間を1匹足す（candidates の中で、まだ仲間でない最初の子。顔ぶれに空きがあれば入れる。M19 の D16）。
 * 進行中の run の顔ぶれは変えない（次のステージから）
 */
export function addCompanion(save: Save, candidates: readonly string[]): Save {
  const owned = new Set(save.progress.companions.map((c) => c.id))
  const id = candidates.find((c) => !owned.has(c))
  if (id === undefined) return save
  const party =
    save.progress.party.length < PARTY_SIZE_MAX ? [...save.progress.party, id] : save.progress.party
  return {
    ...save,
    progress: {
      ...save.progress,
      companions: [...save.progress.companions, { id, exp: 0, visits: 1 }],
      party,
    },
  }
}

/** てきの HP を指定の値にする（次の正解で倒せるように） */
export function setEnemyHp(save: Save, hp: number): Save {
  const battle = save.run?.battle
  if (save.run === null || battle === null || battle === undefined || battle.enemyHp === hp)
    return save
  return { ...save, run: { ...save.run, battle: { ...battle, enemyHp: hp } } }
}

/** 止まらずに回り続けないための上限（1つのステージの手数より、ずっと多い） */
const MAX_MOVES = 2000

/** 次の1手：いつも正解する。負けないよう、仲間は1手ごとに元気にしておく。進めようがなければ null */
function winningMove(save: Save): ActionBody | null {
  const battle = save.run?.battle
  if (save.run === null || battle === undefined) return null
  if (battle === null) return { type: 'advance' }
  const genre = battle.genreOptions.find((_, i) => i !== battle.shuffleIndex)?.genre
  switch (battle.phase) {
    case 'selectGenre':
      return genre === undefined ? null : { type: 'chooseGenre', genre }
    case 'question':
      return battle.current === null
        ? null
        : { type: 'answer', choice: battle.current.question.correct }
    case 'result':
    case 'won':
      return { type: 'next' }
    case 'lost':
      return null
  }
}

/**
 * ふつうに遊んだのと同じルールで、正解し続けて進める（経験値・かけら・記録・出来事も本物と同じ）。
 * stop が true になった所で止まる。出来事を残すので、reducer には keepEvents を付けて送る
 */
function playOn(save: Save, ctx: GameContext, stop: (save: Save) => boolean): Save {
  let now = save
  for (let i = 0; i < MAX_MOVES; i++) {
    const body = winningMove(now)
    if (body === null) return now
    const next = step(healMembers(now, ctx), { ...body, seq: now.eventSeq }, ctx)
    if (next.eventSeq === now.eventSeq) return now
    now = next
    if (stop(now)) return now
  }
  return now
}

/** いまの勝負に勝つ（勝ったまとめで止まる） */
export function winFight(save: Save, ctx: GameContext): Save {
  const phase = save.run?.battle?.phase
  if (phase === undefined || phase === 'won' || phase === 'lost') return save
  return playOn(save, ctx, (s) => s.run?.battle?.phase === 'won')
}

/** ステージ・エリア・修行をクリアした所にいるか（これより先へは、画面のボタンで進む） */
export function atClear(save: Save, ctx: GameContext): boolean {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  if (run === null || area === undefined || run.battle?.phase !== 'won') return false
  return run.battle.isBoss || isStageClearScene(save, area) || isTrainingClearScene(save)
}

/**
 * いまのステージをクリアする（いその要望 2026-12-14：物語を1ステージずつ確かめたい）。
 * talks：物語の会話が出る所か。そこで一度止まるので、会話を見てからもう一度押す
 */
export function clearStage(save: Save, ctx: GameContext, talks: (save: Save) => boolean): Save {
  if (save.run === null || atClear(save, ctx)) return save
  return playOn(save, ctx, (s) => atClear(s, ctx) || talks(s))
}

/** 仲間みんなに経験値を足す（レベルと進化の表示を確かめる） */
export function addExp(save: Save, amount: number): Save {
  if (amount === 0 || save.progress.companions.length === 0) return save
  return {
    ...save,
    progress: {
      ...save.progress,
      companions: save.progress.companions.map((c) => ({ ...c, exp: c.exp + amount })),
    },
  }
}

/** 金の はねを足す（M21 の D9） */
export function addFeathers(save: Save, amount: number): Save {
  return {
    ...save,
    progress: { ...save.progress, feathers: save.progress.feathers + amount },
  }
}

/** いまの修行の、これから会う相手をぜんぶ3段目にする（M21 の D9。修行の途中でなければ そのまま） */
export function trainWithLastForm(save: Save, areas: readonly Area[]): Save {
  const run = save.run
  const area = areas.find((a) => a.id === run?.areaId)
  const last = area === undefined ? undefined : areaTrainingIds(area).at(-1)
  if (run === null || run.mode !== 'training' || last === undefined) return save
  const from = run.defeatedCount + (run.battle === null ? 0 : 1)
  return { ...save, run: { ...run, zakoIds: run.zakoIds.map((id, i) => (i < from ? id : last)) } }
}

/**
 * ボスの前（最後のステージで、ザコを全部倒したフィールド）へ。ザコの並びも最後のステージの体数にそろえる
 * （修復の検査で run が捨てられないように）
 */
export function skipToBoss(save: Save, area: Area): Save {
  const last = lastStageIndex(area)
  const stage = stageAt(area, last)
  if (stage === undefined) return save
  // ボスのステージの鍵を外す：前のステージを クリアしたことにする（記録があれば そのまま。いその指摘 2026-12-11）
  const record = save.records[area.id] ?? { clears: 0, stages: {}, boss: null }
  const cleared = {
    clears: 1,
    bestCombo: 3,
    fewestQuestions: 8,
    noDamageClear: false,
    missions: [true, false, false],
  }
  const stages = Object.fromEntries(
    Array.from({ length: last }, (_, i) => [String(i), record.stages[String(i)] ?? cleared]),
  )
  const unlocked: Save = {
    ...save,
    records: { ...save.records, [area.id]: { ...record, stages } },
    progress: {
      ...save.progress,
      reachedStage: {
        ...save.progress.reachedStage,
        [area.id]: Math.max(save.progress.reachedStage[area.id] ?? 0, last),
      },
    },
  }
  // ステージの外（ステージを選ぶ画面）からなら、鍵を外すだけ（ボスのステージに入ってから、もう一度押す）
  const run = save.run
  if (run === null || run.areaId !== area.id) return unlocked
  const zakoIds = Array.from(
    { length: stage.zakoCount },
    (_, i) => stage.monsterIds[i % stage.monsterIds.length] ?? area.bossId,
  )
  return {
    ...unlocked,
    run: {
      ...run,
      mode: 'stage',
      stageIndex: last,
      zakoIds,
      defeatedCount: stage.zakoCount,
      battle: null,
    },
  }
}

/**
 * まだクリアしていない最初のエリア（order の順）をクリア済みにする（地図の旗・道しるべ・たどった道・雲を確かめる。M14）。
 * 記録はステージごとに1回クリア・王冠1つ、エリアのモンスターは出会ったことにする（図鑑に記録があれば そのまま）。
 * 進行中の run は捨てる。全部クリア済みなら、そのまま
 */
export function clearNextArea(save: Save, areas: readonly Area[]): Save {
  const next = [...areas]
    .sort((a, b) => a.order - b.order)
    .find((a) => !save.progress.clearedAreaIds.includes(a.id))
  if (next === undefined) return save
  const stage = {
    clears: 1,
    bestCombo: 3,
    fewestQuestions: 8,
    noDamageClear: false,
    missions: [true, false, false],
  }
  const stages = Object.fromEntries(next.stages.slice(0, -1).map((_, i) => [String(i), stage]))
  const met = Object.fromEntries(
    areaMonsterIds(next).map((id) => [
      id,
      save.bestiary[id] ?? { status: 'met' as const, defeated: 1, favoriteKnown: false },
    ]),
  )
  return {
    ...save,
    run: null,
    progress: { ...save.progress, clearedAreaIds: [...save.progress.clearedAreaIds, next.id] },
    records: { ...save.records, [next.id]: { clears: 1, stages, boss: stage } },
    bestiary: { ...save.bestiary, ...met },
  }
}

/** クリア済みのうち、いちばん奥（order が大きい）のエリアと、その次のエリア */
function lastCleared(save: Save, areas: readonly Area[]) {
  const sorted = [...areas].sort((a, b) => a.order - b.order)
  const i = sorted.findLastIndex((a) => save.progress.clearedAreaIds.includes(a.id))
  return i < 0 ? null : { area: sorted[i], next: sorted[i + 1] }
}

/**
 * いちばん奥のクリア済みのエリアを、まだ遊んでいない形に戻す（いその依頼 2026-12-16：章の終わりなどの直しを確かめる）。
 * 奥から順にしか戻さないので、地図の進み具合は食い違わない。そのエリアの記録・たどり着いたステージ・物語の印を消し、
 * 次のエリアも（遊んでいれば）記録と物語の印を消して、行けない形に戻す。図鑑と仲間は そのまま。進行中の run は捨てる
 */
export function unclearLastArea(save: Save, areas: readonly Area[]): Save {
  const last = lastCleared(save, areas)
  if (last?.area === undefined) return save
  const ids = [last.area.id, ...(last.next === undefined ? [] : [last.next.id])]
  const drop = <T>(rec: Readonly<Record<string, T>>) =>
    Object.fromEntries(Object.entries(rec).filter(([id]) => !ids.includes(id)))
  return {
    ...save,
    run: null,
    progress: {
      ...save.progress,
      clearedAreaIds: save.progress.clearedAreaIds.filter((id) => id !== last.area?.id),
      reachedStage: drop(save.progress.reachedStage),
    },
    records: drop(save.records),
    tutorial: {
      ...save.tutorial,
      seenTips: save.tutorial.seenTips.filter(
        (tip) =>
          !ids.some((id) => tip.startsWith(`story:${id}:`)) &&
          !(last.next !== undefined && tip === `open:${last.next.id}`),
      ),
    },
  }
}

/**
 * いちばん奥のクリア済みのエリアの「章の終わり」を、地図に戻ったときに もう一度出す（クリアの形は そのまま）。
 * 章の終わりは「ぬしの前の物語を見た」エリアにだけ出るので、その印も付ける（開発用パネルでクリア済みにしたエリア用）
 */
export function replayLastEnding(save: Save, areas: readonly Area[]): Save {
  const id = lastCleared(save, areas)?.area?.id
  if (id === undefined) return save
  const boss = `story:${id}:boss`
  const tips = save.tutorial.seenTips.filter((tip) => tip !== `story:${id}:ending`)
  return {
    ...save,
    tutorial: { ...save.tutorial, seenTips: tips.includes(boss) ? tips : [...tips, boss] },
  }
}

// ── 呼び笛（M20 の D13） ──

/** ほしのかけらを足す */
export function addShards(save: Save, amount: number): Save {
  return { ...save, progress: { ...save.progress, shards: save.progress.shards + amount } }
}

/** 笛を もらった ことにする（母の窓を飛ばす） */
export function giveWhistle(save: Save): Save {
  if (save.progress.whistle.given) return save
  return {
    ...save,
    progress: { ...save.progress, whistle: { ...save.progress.whistle, given: true } },
  }
}

/** このエリアのザコ・レアを みな倒したことにする（笛の候補をそろえる） */
export function defeatAreaMonsters(save: Save, area: Area): Save {
  const ids = [...areaMonsterIds(area).filter((id) => id !== area.bossId)]
  if (area.rareMonsterId !== undefined && !ids.includes(area.rareMonsterId))
    ids.push(area.rareMonsterId)
  const bestiary = { ...save.bestiary }
  for (const id of ids) {
    const entry = bestiary[id] ?? { status: 'met' as const, defeated: 0, favoriteKnown: false }
    bestiary[id] = { ...entry, defeated: Math.max(1, entry.defeated) }
  }
  return { ...save, bestiary }
}

/** 次の笛で ぬしが来るように、天井を上限にする（ぬしに勝った後だけ効く） */
export function pityToLimit(save: Save, areaId: string, limit: number): Save {
  const { whistle } = save.progress
  return {
    ...save,
    progress: {
      ...save.progress,
      whistle: { ...whistle, pity: { ...whistle.pity, [areaId]: limit } },
    },
  }
}

/** 仲間みんなの来た回数を ＋1（仲よし★を上げる） */
export function addVisits(save: Save): Save {
  if (save.progress.companions.length === 0) return save
  return {
    ...save,
    progress: {
      ...save.progress,
      companions: save.progress.companions.map((c) => ({ ...c, visits: c.visits + 1 })),
    },
  }
}

/**
 * 笛で この子を呼んだことにする（かけらを使わず、演出も出す。めずらしい子・ぬしの演出を確かめるため。D13）。
 * 出来事を残すので、reducer には keepEvents を付けて送る
 */
export function whistleFor(save: Save, area: Area, id: string, ctx: GameContext): Save {
  const kind = id === area.bossId ? 'boss' : isRareMonster(area, id) ? 'rare' : 'zako'
  const out = arrive(
    { ...save, progress: { ...save.progress, whistle: { ...save.progress.whistle, given: true } } },
    area,
    id,
    kind,
    false,
    ctx,
  )
  return { ...out.save, events: [out.event] }
}

/** 仲間みんなを その Lv にする（進化した名前などを確かめるため。D13） */
export function setCompanionsLevel(save: Save, level: number, expTable: readonly number[]): Save {
  const exp = expTable[Math.min(level, expTable.length) - 1] ?? 0
  if (save.progress.companions.length === 0) return save
  return {
    ...save,
    progress: {
      ...save.progress,
      companions: save.progress.companions.map((c) => ({ ...c, exp })),
    },
  }
}
