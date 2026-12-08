// プレイテストの記録を localStorage に読み書きする（M3 の 2.9）。保存データとは別。
// 形が合わない記録（版が違う、壊れている）は読まずに空から始める。

import { emptyLog, LOG_VERSION, type PlaytestLog } from './log.ts'

const STORAGE_KEY = 'shitteru-quest:playtest-log'

function isPlaytestLog(value: unknown): value is PlaytestLog {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version === LOG_VERSION &&
    'players' in value &&
    typeof value.players === 'object' &&
    value.players !== null
  )
}

export function loadPlaytestLog(): PlaytestLog {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return emptyLog()
    const value: unknown = JSON.parse(raw)
    return isPlaytestLog(value) ? value : emptyLog()
  } catch {
    return emptyLog()
  }
}

export function savePlaytestLog(log: PlaytestLog): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(log))
  } catch {
    // 保存できない環境では、記録はページを閉じると消える
  }
}

/** 集計に出す時刻（月/日 時:分） */
export function formatLogTime(at: number): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
