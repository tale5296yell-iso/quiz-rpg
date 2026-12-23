// 第1章だけを試すため、指定の面の直前まで進んだ新規プレイヤーを作る。
// お話や戦闘を直接呼ばず、一覧で選ぶところから通常の流れに乗せる。
import { newSave } from '../game/save.ts'
import { type AppAction, type AppState, readyCtx } from '../ui/state/appState.ts'
import { UI_TIP } from '../ui/view/battleView.ts'
import { PROLOGUE_TIP } from '../ui/view/storyView.ts'
import { giveWhistle, skipToBoss } from './debugOps.ts'

export function forestTrial(state: AppState, index: number, id: string, now: number): AppAction[] {
  const ctx = readyCtx(state)
  const area = ctx?.index.areaById.get('forest')
  if (
    !ctx ||
    !area ||
    area.stages.length !== 6 ||
    !Number.isInteger(index) ||
    index < 1 ||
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
  const save = skipToBoss(giveWhistle(newSave(create)), area)
  const record = save.records[area.id]
  if (!record) return []
  const stages = Object.fromEntries(
    Object.entries(record.stages).filter(([key]) => Number(key) < index),
  )
  const level = area.stages[index]?.guide?.normal ?? 1
  const exp = ctx.balance.expTable[level - 1] ?? 0
  const party = ['kinokon-forest', 'mokomoko-forest']
  return [
    create,
    {
      type: 'debug',
      apply: (s) =>
        s.id !== id || s.eventSeq !== 0
          ? s
          : {
              ...save,
              records: { forest: { ...record, stages } },
              progress: {
                ...save.progress,
                party,
                reachedStage: { forest: index },
                companions: party.map((id) => ({ id, exp, visits: 1 })),
              },
              tutorial: {
                firstBattleDone: true,
                seenTips: [
                  PROLOGUE_TIP,
                  'story:forest:entry',
                  UI_TIP.starMeaning,
                  UI_TIP.skillFirst,
                ],
              },
            },
    },
    { type: 'navigate', route: 'stages', areaId: area.id, now },
  ]
}
