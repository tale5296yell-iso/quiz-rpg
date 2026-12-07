/**
 * 配列の i 番目を取り出す。範囲外なら RangeError を投げる。
 * noUncheckedIndexedAccess の下で、「範囲内であることが分かっている」読み出しに使う。
 */
export function at<T>(items: readonly T[], index: number): T {
  if (!Number.isInteger(index) || index < 0 || index >= items.length) {
    throw new RangeError(`範囲外の添字です: ${index}（長さ ${items.length}）`)
  }
  return items[index] as T
}
