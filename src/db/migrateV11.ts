// v11 → v12。面番号はすべて0始まり。追加面に既読印やクリア記録を作らない。
import { legacyStageIndex } from '../game/legacyStages.ts'

type Row = Record<string, unknown>

function object(value: unknown): value is Row {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function indexOf(areaId: unknown, index: unknown): unknown {
  if (
    typeof areaId !== 'string' ||
    typeof index !== 'number' ||
    !Number.isSafeInteger(index) ||
    index < 0
  )
    return index
  return legacyStageIndex(areaId, index) ?? index
}

function entries(value: unknown, convert: (key: string, entry: unknown) => unknown) {
  if (!object(value)) return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, convert(key, item)]))
}

function shift(areaId: string, key: string): string {
  if (!/^(0|[1-9]\d*)$/.test(key)) return key
  return String(indexOf(areaId, Number(key)))
}

function record(areaId: string, item: unknown) {
  if (!object(item) || !object(item.stages)) return item
  const stages = Object.fromEntries(
    Object.entries(item.stages).map(([key, value]) => [shift(areaId, key), value]),
  )
  return { ...item, stages }
}

function tip(item: unknown) {
  if (typeof item !== 'string') return item
  const [, areaId, key] = /^story:([^:]+):road:(\d+)$/.exec(item) ?? []
  return areaId && key ? `story:${areaId}:road:${shift(areaId, key)}` : item
}

function move(item: Row) {
  return { ...item, stageIndex: indexOf(item.areaId, item.stageIndex) }
}

export function migrateV11toV12(raw: unknown): unknown {
  if (!object(raw)) return raw
  const { progress, tutorial, run, events } = raw
  if (object(run) && 'legacyZakoCount' in run) throw new Error('旧版にない戦闘数の指定')
  return {
    ...raw,
    schemaVersion: 12,
    progress: object(progress)
      ? { ...progress, reachedStage: entries(progress.reachedStage, indexOf) }
      : progress,
    records: entries(raw.records, record),
    tutorial:
      object(tutorial) && Array.isArray(tutorial.seenTips)
        ? { ...tutorial, seenTips: tutorial.seenTips.map(tip) }
        : tutorial,
    // 中断中の顔ぶれ、問題、敵の並びと残り戦闘数はそのまま。修行には面番号がない。
    run: object(run) && run.mode === 'stage' ? { ...move(run), legacyZakoCount: true } : run,
    events: Array.isArray(events)
      ? events.map((e: unknown) => (object(e) && e.type === 'stageCleared' ? move(e) : e))
      : events,
  }
}
