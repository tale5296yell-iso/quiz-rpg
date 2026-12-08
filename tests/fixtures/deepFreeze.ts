// 値を深く凍結する（入力を書き換えないことのテスト用。M2 の C4）。
// 凍結した値を書き換えようとすると、strict モードの ESM では TypeError になる。

export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const key of Object.keys(value)) {
      deepFreeze(Reflect.get(value, key))
    }
  }
  return value
}
