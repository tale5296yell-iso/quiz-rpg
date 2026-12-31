import { changedPanels } from './shufflePanel.ts'
// 読み込んだ保存データの修復（design.md 8.9、M4 の 2.4・D4、M19 の D2）。純粋関数。
// コンテンツの更新で、保存した run が参照するものが消えたら run を捨てる（撤退と同じ扱い）。
// ステージが減ったら、たどり着いたステージとステージの記録を範囲の中に切り詰める（M13 の D2）。
// 顔ぶれ（progress.party）から、仲間にいない子・コンテンツにいない子を取り除く。
// 笛の天井から、ないエリアを除き、上限に切り詰める（M20 の D11）。
// run が残るときは、仲間の HP・スキルの残り・いそ の スキルの残り・敵の HP を最大値に切り詰める
// （BALANCE やコンテンツの変更で最大値が下がった場合）。ため・かばう が今の顔ぶれで成り立たなければ捨てる。

import type { RunState, Save } from '../data/saveSchema.ts'
import type { GameContext } from './context.ts'
import { enemyStats } from './enemy.ts'
import { legacyStageCount } from './legacyStages.ts'
import { companionInfo } from './party.ts'
import { isPreviewQuestion } from './previewQuestion.ts'
import { isSuspended } from './questionAvailability.ts'
import { pickSwapQuestion, recordShown, resolveStars, shuffleChoices } from './questionPicker.ts'
import { learnedSpellsOf } from './spells.ts'
import { areaTrainingIds, lastStageIndex, runZakoDone, stageNumber, stageOfRun } from './stages.ts'
import { PARTY_SIZE_MAX, PLAYABLE_GENRE_IDS, SPELL_IDS } from './types.ts'

export type RepairKind =
  | 'runDropped'
  | 'hpClamped'
  | 'cooldownClamped'
  | 'spellCooldownClamped'
  | 'enemyHpClamped'
  | 'preparedDropped'
  | 'coverDropped'
  | 'questionUpdated'
  /** たどり着いたステージ・ステージの記録を、今のステージの数に切り詰めた */
  | 'stagesClamped'
  /** 顔ぶれから、いない子を取り除いた */
  | 'partyClamped'
  /** 笛の天井から、ないエリアを除き、上限に切り詰めた（M20 の D11） */
  | 'pityClamped'

export type RepairResult = {
  /** 直すところがなければ、受け取った save と同じ参照 */
  readonly save: Save
  readonly repairs: readonly RepairKind[]
}

/**
 * run の参照が切れているか（R1〜R6）。切れていれば、step がその run で先へ進めない。
 * ステージが範囲の外、またはザコの並び・倒した数がそのステージと合わなければ捨てる
 * （付け替えると、ザコを飛ばした run ができるため。M13 の D2）
 */
function hasBrokenReference(save: Save, ctx: GameContext): boolean {
  const run = save.run
  if (run === null) return false
  const monsters = ctx.index.monsterById
  const area = ctx.index.areaById.get(run.areaId)
  if (area === undefined) return true // R1
  const stage = stageOfRun(area, run)
  if (stage === undefined) return true // R1'
  // v11以前の途中の挑戦だけは、敵を追加・削除せず当時の並びを最後まで使う。
  const count = run.legacyZakoCount ? legacyStageCount(area.id, stageNumber(run)) : stage.zakoCount
  if (run.zakoIds.length !== count) return true // R2
  if (run.zakoIds.some((id) => !monsters.has(id))) return true // R3
  if (!monsters.has(area.bossId)) return true // R4
  if (run.defeatedCount > count) return true // R5
  // 修行（M21 の D7）：相手がいない・このエリアの修行の子でない・全員に勝ったのに場面がない（進めない）
  if (stageNumber(run) === null) {
    if (run.zakoIds.length === 0) return true
    if (run.zakoIds.some((id) => !areaTrainingIds(area).includes(id))) return true
    if (run.battle === null && runZakoDone(run)) return true
  }
  if (run.battle !== null && !monsters.has(run.battle.monsterId)) return true // R6
  // 開発用の仮番号（10801〜10880）の問題を持ち出したときだけ、通常版で未確認の問題を再開させない。
  // 廃止済みの正式な問題や、算数の途中セーブは従来どおり再開できる。
  const current = run.battle?.current?.question
  if (
    current &&
    isPreviewQuestion(current) &&
    !ctx.index.byGenre.get(current.genre)?.some((q) => q.id === current.id)
  )
    return true
  // R7：顔ぶれが、仲間にいない・コンテンツにいない・重複・多すぎる（M19 の D2）
  const ids = run.members.map((m) => m.id)
  const companions = save.progress.companions.map((c) => c.id)
  if (ids.length > PARTY_SIZE_MAX || new Set(ids).size !== ids.length) return true
  return ids.some((id) => !companions.includes(id) || !monsters.has(id))
}

/** たどり着いたステージとステージの記録を、今のコンテンツのステージの数に切り詰める */
function clampStages(save: Save, ctx: GameContext): Save {
  let changed = false
  const reachedStage = Object.fromEntries(
    Object.entries(save.progress.reachedStage).map(([id, index]) => {
      const area = ctx.index.areaById.get(id)
      const clamped = area === undefined ? index : Math.min(index, lastStageIndex(area))
      if (clamped !== index) changed = true
      return [id, clamped]
    }),
  )
  const records = Object.fromEntries(
    Object.entries(save.records).map(([id, record]) => {
      const area = ctx.index.areaById.get(id)
      if (area === undefined) return [id, record]
      // ボスのいないステージの番号は 0〜最後−1
      const stages = Object.fromEntries(
        Object.entries(record.stages).filter(([key]) => {
          const keep = Number(key) < lastStageIndex(area)
          if (!keep) changed = true
          return keep
        }),
      )
      return [id, { ...record, stages }]
    }),
  )
  return changed ? { ...save, progress: { ...save.progress, reachedStage }, records } : save
}

/** 顔ぶれから、仲間にいない子・コンテンツにいない子を取り除く */
function clampParty(save: Save, ctx: GameContext): Save {
  const companions = save.progress.companions.map((c) => c.id)
  const party = save.progress.party.filter(
    (id) => companions.includes(id) && ctx.index.monsterById.has(id),
  )
  return party.length === save.progress.party.length
    ? save
    : { ...save, progress: { ...save.progress, party } }
}

/**
 * 笛の天井（エリアごと）から、今のコンテンツにないエリアを除き、上限（pityLimit）に切り詰める（M20 の D11）。
 * かけら・来た回数・shardsGained の下限は保存の形の検査（Zod）が守る
 */
function clampPity(save: Save, ctx: GameContext): Save {
  const { pity } = save.progress.whistle
  const limit = ctx.balance.whistle.pityLimit
  let changed = false
  const next: Record<string, number> = {}
  for (const [areaId, n] of Object.entries(pity)) {
    if (!ctx.index.areaById.has(areaId)) {
      changed = true
      continue
    }
    const v = Math.min(n, limit)
    if (v !== n) changed = true
    next[areaId] = v
  }
  return changed
    ? {
        ...save,
        progress: { ...save.progress, whistle: { ...save.progress.whistle, pity: next } },
      }
    : save
}

export function repairSave(save: Save, ctx: GameContext): RepairResult {
  const stages = clampStages(save, ctx)
  const party = clampParty(stages, ctx)
  const pity = clampPity(party, ctx)
  const head: RepairKind[] = [
    ...(stages === save ? [] : (['stagesClamped'] as const)),
    ...(party === stages ? [] : (['partyClamped'] as const)),
    ...(pity === party ? [] : (['pityClamped'] as const)),
  ]
  const result = repairRun(pity, ctx)
  if (head.length === 0) return result
  return { save: result.save, repairs: [...head, ...result.repairs] }
}

function repairRun(save: Save, ctx: GameContext): RepairResult {
  const run = save.run
  if (run === null) return { save, repairs: [] }
  if (hasBrokenReference(save, ctx)) {
    return { save: { ...save, run: null }, repairs: ['runDropped'] }
  }
  const repairs: RepairKind[] = []
  const add = (kind: RepairKind) => {
    if (!repairs.includes(kind)) repairs.push(kind)
  }
  const members = run.members.map((m) => {
    const info = companionInfo(save, m.id, ctx)
    if (info === null) return m
    const hp = Math.min(m.hp, info.maxHp)
    const cooldown = Math.min(m.cooldown, info.cooldown)
    if (hp !== m.hp) add('hpClamped')
    if (cooldown !== m.cooldown) add('cooldownClamped')
    return hp === m.hp && cooldown === m.cooldown ? m : { ...m, hp, cooldown }
  })
  const learned = learnedSpellsOf(save, ctx.balance)
  const spellCooldowns: RunState['spellCooldowns'] = {}
  for (const spell of SPELL_IDS) {
    const left = run.spellCooldowns[spell]
    if (left === undefined) continue
    const clamped = learned.includes(spell) ? Math.min(left, ctx.balance.spells[spell].cooldown) : 0
    if (clamped !== left) add('spellCooldownClamped')
    if (clamped > 0) spellCooldowns[spell] = clamped
  }
  let { questions, events } = save
  let { rngState, recentQuestionIds } = run
  let battle = run.battle
  if (battle !== null) {
    const monster = ctx.index.monsterById.get(battle.monsterId)
    // 出題停止前の中断データ。解答後の採点結果と履歴は変えず、未解答の1問だけを同じ★で引き直す。
    const { genreOptions, current } = battle
    const available = ctx.index.availableGenres
    const replacement =
      available.find((g) => g === monster?.weakness && !genreOptions.some((o) => o.genre === g)) ??
      available.find((g) => !genreOptions.some((o) => o.genre === g))
    if (
      (battle.phase === 'selectGenre' || battle.phase === 'question') &&
      genreOptions.some((o) => !PLAYABLE_GENRE_IDS.includes(o.genre))
    ) {
      battle = {
        ...battle,
        genreOptions: genreOptions.flatMap((o) =>
          PLAYABLE_GENRE_IDS.includes(o.genre)
            ? [o]
            : replacement
              ? [{ ...o, genre: replacement }]
              : [],
        ),
      }
      add('questionUpdated')
    }
    if (battle.phase === 'selectGenre') {
      // 出題停止で最後の未出問題を失った枠も、次に選ぶと実際に出る★に合わせる。
      const { difficulty, genreOptions: options } = battle
      const adjusted = options.map((o, i) => {
        if (o.stars === undefined || i === battle?.shuffleIndex) return o
        const stars = resolveStars(
          o.genre,
          o.stars,
          questions.seenIds,
          recentQuestionIds,
          ctx,
          difficulty,
        )
        return stars === o.stars ? o : { ...o, stars }
      })
      if (adjusted.some((o, i) => o !== options[i])) {
        battle = { ...battle, genreOptions: adjusted }
        add('questionUpdated')
      }
    }
    if (battle.shuffleIndex !== undefined) {
      const checked = changedPanels(
        { ...save, questions },
        { ...run, recentQuestionIds },
        battle,
        battle.genreOptions,
        ctx,
      )
      if (
        checked.shuffleIndex !== battle.shuffleIndex ||
        checked.genreOptions !== battle.genreOptions
      ) {
        battle = checked
        add('questionUpdated')
      }
    }
    if (battle.phase === 'question' && current && isSuspended(current.question)) {
      const genre = available.includes(current.question.genre)
        ? current.question.genre
        : (replacement ?? 'sansu')
      const [question, next] = pickSwapQuestion(
        rngState,
        { ...current.question, genre },
        questions.seenIds,
        recentQuestionIds,
        ctx,
        questions.stats,
      )
      if (question) {
        const [choiceOrder, rng] = shuffleChoices(next, question)
        const removed = choiceOrder
          .filter((c) => c !== question.correct)
          .slice(0, current.removed.length)
        const shown = recordShown(
          questions,
          recentQuestionIds,
          question,
          ctx.balance.recentQuestionWindow,
        )
        questions = shown.questions
        recentQuestionIds = shown.recentIds
        events = events.map((e) =>
          e.type === 'questionShown' ? { ...e, genre: question.genre, stars: question.stars } : e,
        )
        rngState = rng
        battle = {
          ...battle,
          current: {
            drawnStars: current.drawnStars,
            answered: null,
            question,
            choiceOrder,
            removed,
          },
        }
        add('questionUpdated')
      }
    }
    const maxEnemyHp =
      monster === undefined
        ? battle.enemyHp
        : battle.isTutorial
          ? ctx.balance.tutorial.correctToWin
          : enemyStats(monster, battle.difficulty, ctx.balance).hp
    // 全滅後は戦闘が進まない。旧HPを残し、v9の未払い経験値の検証と敗北時の割合を保つ。
    const defeatedBoss =
      battle.isBoss &&
      (battle.phase === 'lost' || (battle.phase === 'result' && members.every((m) => m.hp === 0)))
    if (!defeatedBoss && battle.enemyHp > maxEnemyHp) {
      battle = { ...battle, enemyHp: maxEnemyHp }
      add('enemyHpClamped')
    }
    const ids = members.map((m) => m.id)
    const prepared = battle.prepared
    // ため は、なんどでも（keepOnMiss）や ほしあげ（left）で結果表示の後も残る。捨てるのは決着の後だけ（M19）
    const settled =
      battle.phase === 'won' ||
      battle.phase === 'lost' ||
      (battle.phase === 'result' && battle.enemyHp === 0)
    if (prepared !== null && (settled || !ids.includes(prepared.by))) {
      battle = { ...battle, prepared: null }
      add('preparedDropped')
    }
    // 気絶した子の防御が残ると、ほかの子が防御できない。旧仕様の挑戦では当時の状態を保つ。
    const cover = battle.cover
    if (cover && !members.some((m) => m.id === cover.by && (run.legacySkills || m.hp > 0))) {
      battle = { ...battle, cover: null }
      add('coverDropped')
    }
  }
  if (repairs.length === 0) return { save, repairs }
  return {
    save: {
      ...save,
      questions,
      events,
      run: { ...run, rngState, recentQuestionIds, members, spellCooldowns, battle },
    },
    repairs,
  }
}
