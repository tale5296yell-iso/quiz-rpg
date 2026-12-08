// 割合の掛け算の丸め（M2 の D22）。
// 0.3 * 10 = 3.0000000000000004 のような浮動小数点の誤差で、切り上げ・切り捨てが1ずれないようにする。
// 扱う値はゲームの小さな整数（数百まで）なので、絶対値の小さな補正で足りる。

/** 浮動小数点の誤差とみなす幅 */
const EPSILON = 1e-9

/** ⌊numerator × rate ÷ denominator⌋ */
export function floorByRate(numerator: number, rate: number, denominator = 1): number {
  if (denominator <= 0) throw new RangeError(`分母が正ではありません: ${denominator}`)
  return Math.floor((numerator * rate) / denominator + EPSILON)
}

/** ⌈numerator × rate ÷ denominator⌉ */
export function ceilByRate(numerator: number, rate: number, denominator = 1): number {
  if (denominator <= 0) throw new RangeError(`分母が正ではありません: ${denominator}`)
  return Math.ceil((numerator * rate) / denominator - EPSILON)
}
