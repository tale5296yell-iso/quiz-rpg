// プレイヤーの ID と、エリアに入るときのシード（M3 の D11・D18）。
// crypto.randomUUID は安全なコンテキスト（https か localhost）でしか使えないので、
// LAN の http から開いても動くように crypto.getRandomValues で作る。

/** UUID v4 の形の ID */
export function newPlayerId(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  // バージョン（4）と variant（10xx）のビットを立てる
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * エリアに入るときのシード。fixedSeed（開発ビルドの ?seed=N）があれば N + eventSeq
 * （状態だけで決まるので、同じ操作で同じ展開になる）。なければ乱数。
 */
export function areaSeed(fixedSeed: number | null, eventSeq: number): number {
  if (fixedSeed !== null) return (fixedSeed + eventSeq) >>> 0
  const value = new Uint32Array(1)
  crypto.getRandomValues(value)
  return value[0] ?? 0
}
