// 修行の見せ方の判断（M21 の D4・D5）。純粋関数。
// ステージ一覧のカード、3つの姿の並び、1回だけの案内2つ、地図の はねの印、図鑑の最後のページ。

import type { Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { areaTrainingIds, isStageClearScene } from '../../game/stages.ts'
import { trainingBlock } from '../../game/training.ts'
import { UI_TIP } from './battleView.ts'
import type { ZukanEntry } from './zukanView.ts'

/** 修行の姿（1段目・2段目・3段目）。met は、どこかのエリアで会ったことがある（まだなら影） */
export type TrainingForm = { readonly monster: Monster; readonly met: boolean }

/** 同じ姿（baseId）の修行の子の ID（全エリア） */
function sameFormIds(monster: Monster, ctx: GameContext): string[] {
  return ctx.content.areas
    .flatMap(areaTrainingIds)
    .filter((id) => ctx.index.monsterById.get(id)?.baseId === monster.baseId)
}

export function trainingForms(save: Save, area: Area, ctx: GameContext): readonly TrainingForm[] {
  return areaTrainingIds(area).flatMap((id) => {
    const monster = ctx.index.monsterById.get(id)
    if (monster === undefined) return []
    const met = sameFormIds(monster, ctx).some((same) => save.bestiary[same] !== undefined)
    return [{ monster, met }]
  })
}

/**
 * 修行のカード。
 * - ready：始められる／continue：このエリアの修行の続き
 * - locked：まだ ぬしに勝っていない（はねを持っているときだけ出す）／feathers：はねがない
 * - run：ほかの続きがある（ステージの続き・ほかのエリアの続き）
 */
export type TrainingCardState = 'ready' | 'continue' | 'locked' | 'feathers' | 'run'

export type TrainingCardView = {
  readonly state: TrainingCardState
  readonly feathers: number
  readonly forms: readonly TrainingForm[]
}

function cardState(save: Save, area: Area, ctx: GameContext): TrainingCardState | null {
  switch (trainingBlock(save, area, ctx)) {
    case null:
      return 'ready'
    case 'none':
      return null
    case 'boss':
      return save.progress.feathers > 0 ? 'locked' : null
    case 'run':
      return save.run?.mode === 'training' && save.run.areaId === area.id ? 'continue' : 'run'
    case 'feathers':
      return 'feathers'
  }
}

export function trainingCardView(
  save: Save,
  area: Area,
  ctx: GameContext,
): TrainingCardView | null {
  const state = cardState(save, area, ctx)
  if (state === null) return null
  return { state, feathers: save.progress.feathers, forms: trainingForms(save, area, ctx) }
}

/**
 * 「はねを ためておくと…」の案内を出すか（1回だけ。ぬしに勝つ前の、2回目からのステージクリア）。
 * 1回目のクリアは「HP が元に戻る」の案内と母の窓（笛）があるので、避ける
 */
export function showsFeatherFirst(save: Save, area: Area, ctx: GameContext): boolean {
  const { seenTips } = save.tutorial
  return (
    isStageClearScene(save, area) &&
    save.progress.clearedAreaIds.length === 0 &&
    trainingBlock(save, area, ctx) !== 'none' &&
    seenTips.includes(UI_TIP.stageClear) &&
    !seenTips.includes(UI_TIP.featherFirst)
  )
}

/** 地図で「修行 できるよ」と1回だけ知らせるエリア（最後に ぬしに勝った、修行できる所。なければ null） */
export function pendingTrainingOpen(save: Save, ctx: GameContext): Area | null {
  if (save.tutorial.seenTips.includes(UI_TIP.trainingOpen)) return null
  for (const id of [...save.progress.clearedAreaIds].reverse()) {
    const area = ctx.index.areaById.get(id)
    if (area !== undefined && trainingBlock(save, area, ctx) === null) return area
  }
  return null
}

/** 地図の入り口に、金の はねの印を出すか（いま修行できる所） */
export function hasTrainingMark(save: Save, areaId: string, ctx: GameContext): boolean {
  const area = ctx.index.areaById.get(areaId)
  return area !== undefined && trainingBlock(save, area, ctx) === null
}

/**
 * 図鑑の最後の「金の ひな」（K2）。どのエリアで会っても同じ姿に数える。1匹も会っていなければ null（ページを出さない）
 */
export function trainingZukan(save: Save, ctx: GameContext): readonly ZukanEntry[] | null {
  const first = ctx.content.areas.find((a) => areaTrainingIds(a).length > 0)
  if (first === undefined) return null
  const entries = trainingForms(save, first, ctx).map(({ monster, met }): ZukanEntry => {
    const records = sameFormIds(monster, ctx).flatMap((id) => save.bestiary[id] ?? [])
    const known = records.some((r) => r.status === 'weaknessKnown')
    return {
      monster,
      state: !met ? 'unseen' : known ? 'weaknessKnown' : 'met',
      isBoss: false,
      isRare: false,
      defeated: records.reduce((sum, r) => sum + r.defeated, 0),
      isMate: false,
      weakness: known ? monster.weakness : null,
      description: known ? monster.description : null,
    }
  })
  return entries.some((e) => e.state !== 'unseen') ? entries : null
}
