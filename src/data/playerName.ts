// プレイヤーの名前（M3 の D8）。reducer・プレイテストの記録・保存データの読み込み（src/db/decode.ts）が使う。

/** プレイヤーの名前の長さの上限（D8。戦闘のメッセージが1行に収まるように） */
export const PLAYER_NAME_MAX = 8

/** ふりがな記法の記号（名前をメッセージに差し込むと記法が壊れるので、名前には使わせない） */
const NOTATION_CHARS = /[{}|]/

/** 名前を整える（前後の空白を除く）。使えない名前（空、長すぎる、記法の記号を含む）なら null */
export function normalizePlayerName(name: string): string | null {
  const trimmed = name.trim()
  const length = [...trimmed].length
  if (length < 1 || length > PLAYER_NAME_MAX || NOTATION_CHARS.test(trimmed)) return null
  return trimmed
}
