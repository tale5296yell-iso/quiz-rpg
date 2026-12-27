// タイトルの開発用パネルから火山・神殿・おもちゃの国の試遊へ。必ず新しいプレイヤーを作り、既存の冒険には触れない。
// 開始時の顔ぶれ・スキルの貯まり・敗数だけを用意し、出題・ダメージ・再戦の判定は本体に任せる。
import type { Save } from '../data/saveSchema.ts'
import type { GameContext } from '../game/context.ts'
import { step } from '../game/run.ts'
import { newSave } from '../game/save.ts'
import { lastStageIndex } from '../game/stages.ts'
import { SPELL_IDS } from '../game/types.ts'
import { type AppAction, type AppState, readyCtx } from '../ui/state/appState.ts'
import { UI_TIP } from '../ui/view/battleView.ts'
import { PROLOGUE_TIP } from '../ui/view/storyView.ts'
import { clearNextArea, fillSkills, giveWhistle, skipToBoss } from './debugOps.ts'

export const TRIALS = [
  ['boss', 'ぬし戦'],
  ['retry', 'ぬし戦・2敗後'],
  ['road', '道中・ほんき'],
] as const

export type Trial = (typeof TRIALS)[number][0]
type TrialLevel = 27 | 28 | 50
type TrialArea = 'volcano' | 'seatemple' | 'toyland'

/** Lvや再戦補正だけの差を比べられるように、同じ相手には同じ候補を出す。 */
function startTrial(
  save: Save,
  ctx: GameContext,
  trial: Trial,
  level: TrialLevel,
  areaId: TrialArea,
  entrance: boolean,
): Save | null {
  const area = ctx.index.areaById.get(areaId)
  const exp = ctx.balance.expTable[level - 1]
  if (area === undefined || exp === undefined) return null
  const road = trial === 'road' && !entrance
  // ぬしは自分のステージでは見学。入口で試すときは前章までの仲間を連れていく。
  const party =
    areaId === 'toyland'
      ? entrance
        ? ['otoshigon-seatemple', 'kabutozame-seatemple', 'tamategame-seatemple']
        : ['komarisu-toyland', 'banegaeru-toyland', road ? area.bossId : 'ahiruppu-toyland']
      : entrance
        ? ['hibayabusa-volcano', 'magutora-volcano', 'gouen-volcano']
        : areaId === 'seatemple'
          ? [
              'otoshigon-seatemple',
              'kabutozame-seatemple',
              road ? area.bossId : 'kaigaraika-seatemple',
            ]
          : ['hibayabusa-volcano', 'magutora-volcano', road ? area.bossId : 'hinokiba-volcano']
  if (!party.every((id) => ctx.index.monsterById.has(id))) return null
  let ready = giveWhistle(save)
  for (const a of ctx.content.areas) {
    if (a.order < area.order || (road && a.id === area.id))
      ready = clearNextArea(ready, ctx.content.areas)
  }
  const stageIndex = lastStageIndex(area) - (road ? 1 : 0)
  const losses = trial === 'retry' && !entrance ? 2 : 0
  const team: Save = {
    ...ready,
    progress: {
      ...ready.progress,
      party,
      companions: party.map((id) => ({ id, exp, visits: 1 })),
      lossStreaks: { [area.id]: { boss: losses, area: losses } },
    },
    tutorial: {
      firstBattleDone: true,
      seenTips: [
        PROLOGUE_TIP,
        UI_TIP.starMeaning,
        UI_TIP.skillFirst,
        ...SPELL_IDS.map(UI_TIP.spellHint),
        ...(!road && !entrance ? [`story:${area.id}:boss`] : []),
      ],
    },
  }
  if (entrance) return team
  const enter = step(
    skipToBoss(team, area),
    {
      type: 'startStage',
      seq: team.eventSeq,
      areaId: area.id,
      stageIndex,
      party,
      // 火山は弱点と得意の両方が初手に並ぶシード。道中は算数★5、ぬしは食べ物★4。
      seed: areaId === 'volcano' ? (road ? 1748 : 167) : road ? 10 : 18,
      firstZako:
        areaId === 'toyland'
          ? 'burikinaito-toyland'
          : areaId === 'seatemple'
            ? 'ryugu-seatemple'
            : 'gotsutokage-volcano',
    },
    ctx,
  )
  if (enter.run === null) return null
  const field = road ? enter : skipToBoss(enter, area)
  const battle = step(field, { type: 'advance', seq: field.eventSeq }, ctx)
  return battle.run?.battle == null ? null : fillSkills(battle)
}

export function trialActions(
  state: AppState,
  trial: Trial,
  level: TrialLevel,
  id: string,
  now: number,
  areaId: TrialArea = 'volcano',
  entrance = false,
): AppAction[] {
  const ctx = readyCtx(state)
  if (
    ctx === null ||
    state.route !== 'title' ||
    state.currentId !== null ||
    state.storage === 'loading' ||
    state.storage === 'writeFailed' ||
    state.skippedIds.includes(id) ||
    state.players.some((s) => s.id === id)
  )
    return []
  const create: Extract<AppAction, { type: 'createPlayer' }> = {
    type: 'createPlayer',
    id,
    now,
    name: entrance
      ? areaId === 'toyland'
        ? 'おもちゃ入口'
        : '神殿入口'
      : `試遊${level}${trial === 'road' ? '道中' : trial === 'retry' ? '再戦' : 'ぬし'}`,
    difficulty: 'normal',
    display: 'kanji',
  }
  const trialSave = startTrial(newSave(create), ctx, trial, level, areaId, entrance)
  if (trialSave === null) return []
  return [
    create,
    { type: 'debug', apply: (s) => (s.id === id && s.eventSeq === 0 ? trialSave : s) },
    { type: 'navigate', route: entrance ? 'map' : 'play', now },
  ]
}
