// 第1〜16章を試すため、指定の面の直前まで進んだ新規プレイヤーを作る。
// お話や戦闘を直接呼ばず、一覧で選ぶところから通常の流れに乗せる。
import { newSave } from '../game/save.ts'
import { type AppAction, type AppState, readyCtx } from '../ui/state/appState.ts'
import { UI_TIP } from '../ui/view/battleView.ts'
import { PROLOGUE_TIP } from '../ui/view/storyView.ts'
import { clearNextArea, giveWhistle, skipToBoss } from './debugOps.ts'

export const trialAreas = [
  'forest',
  'cave',
  'ruins',
  'fruit',
  'snow',
  'festival',
  'factory',
  'observatory',
  'library',
  'volcano',
  'seatemple',
  'toyland',
  'skytemple',
  'ice',
  'darkforest',
  'castle',
]

export function forestTrial(
  state: AppState,
  index: number,
  id: string,
  now: number,
  areaId = 'forest',
): AppAction[] {
  const ctx = readyCtx(state)
  const area = ctx?.index.areaById.get(areaId)
  if (
    !ctx ||
    !area ||
    !trialAreas.includes(areaId) ||
    !Number.isInteger(index) ||
    index < (areaId === 'forest' ? 1 : 0) ||
    index >= area.stages.length ||
    state.route !== 'title' ||
    state.currentId !== null ||
    state.storage === 'loading' ||
    state.storage === 'writeFailed' ||
    state.skippedIds.includes(id) ||
    state.players.some((s) => s.id === id)
  )
    return []

  const create = {
    type: 'createPlayer',
    id,
    now,
    name: 'いそ',
    difficulty: 'normal',
    display: 'kanji',
  } as const
  let ready = giveWhistle(newSave(create))
  for (const earlier of ctx.content.areas) {
    if (earlier.order < area.order) ready = clearNextArea(ready, ctx.content.areas)
  }
  const save = skipToBoss(ready, area)
  const record = save.records[area.id]
  if (!record) return []
  const stages = Object.fromEntries(
    Object.entries(record.stages).filter(([key]) => Number(key) < index),
  )
  const level = area.stages[index]?.guide?.normal ?? 1
  const exp = ctx.balance.expTable[level - 1] ?? 0
  const party = ['kinokon-forest', 'mokomoko-forest']
  if (area.order > 1) party.push('kumagon-forest')
  // 工場クリアで覚える「こうたい」を試せるよう、直前の章で出会った新顔を控えにする。
  const previousDebuts: Readonly<Record<string, string[]>> = {
    observatory: ['kantsutsuki-factory', 'furikochi-factory'],
    library: ['hoshimonga-observatory', 'tsukikujira-observatory'],
    volcano: ['mahorou-library', 'fudeimori-library'],
    seatemple: ['namiuroko-volcano', 'akatosaka-volcano'],
    toyland: ['yuragon-seatemple', 'mobakajiki-seatemple'],
    skytemple: ['tsugihagi-toyland', 'kishabu-toyland'],
    ice: ['kinwashi-skytemple', 'guriffu-skytemple'],
    darkforest: ['hyougaguma-ice', 'yoroipen-ice'],
    castle: ['yamineko-darkforest', 'kokejika-darkforest'],
  }
  const reserves = previousDebuts[areaId] ?? []
  const reserveExp = Math.floor(exp * ctx.balance.party.notTakenExpRate)
  return [
    create,
    {
      type: 'debug',
      apply: (s) =>
        s.id !== id || s.eventSeq !== 0
          ? s
          : {
              ...save,
              records:
                index === 0 ? ready.records : { ...save.records, [areaId]: { ...record, stages } },
              progress: {
                ...save.progress,
                party,
                reachedStage: { ...save.progress.reachedStage, [areaId]: index },
                companions: [
                  ...party.map((id) => ({ id, exp, visits: 1 })),
                  ...reserves.map((id) => ({ id, exp: reserveExp, visits: 1 })),
                ],
              },
              tutorial: {
                firstBattleDone: true,
                seenTips: [
                  PROLOGUE_TIP,
                  ...(index === 0 ? [] : [`story:${areaId}:entry`]),
                  UI_TIP.starMeaning,
                  UI_TIP.skillFirst,
                ],
              },
            },
    },
    { type: 'navigate', route: 'stages', areaId: area.id, now },
  ]
}
