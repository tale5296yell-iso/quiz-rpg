// 1枚絵（地図・道・タイトル）を画面の箱に置く計算（M10 の D1・D2・D8）。純粋関数。
// できるだけ画面いっぱい（cover）に置き、大事な点（地図の入り口・道の消失点など）が「安全な範囲」に
// 入らなければ、入るところまで小さくする。小さくした分の余り（左右か上下）は、画面が同じ絵を暗くして敷く。

export type Size = { readonly width: number; readonly height: number }

/** 箱の上下の、絵の大事な点を置かない帯（px。上の帯・メッセージの窓など） */
export type Insets = { readonly top: number; readonly bottom: number }

/** 絵の上の点（絵の幅・高さに対する 0〜1） */
export type ArtPoint = readonly [number, number]

export type Placement = {
  /** 絵の左上の位置と大きさ（箱の左上からの px） */
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
  /** 箱を絵で覆いきれているか（false なら、余りに同じ絵を暗くして敷く） */
  readonly covers: boolean
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * 絵を箱に置く。aspect は絵の幅÷高さ。need の点が、箱の左右の端から margin、
 * 上の帯の下・下の帯の上から margin の内側に入るように置く（入るかぎり大きく、最大で cover）
 */
export function placeArt(
  box: Size,
  aspect: number,
  need: readonly ArtPoint[],
  insets: Insets,
  margin: number,
  // 道では出会いの位置に引っ張られないよう、歩く方向を左右の中心にする。
  focusX?: number,
): Placement {
  const coverWidth = Math.max(box.width, box.height * aspect)
  const xs = need.map((p) => p[0])
  const ys = need.map((p) => p[1])
  const nx0 = xs.length > 0 ? Math.min(...xs) : 0.5
  const nx1 = xs.length > 0 ? Math.max(...xs) : 0.5
  const ny0 = ys.length > 0 ? Math.min(...ys) : 0.5
  const ny1 = ys.length > 0 ? Math.max(...ys) : 0.5
  const safeTop = insets.top + margin
  const safeBottom = box.height - insets.bottom - margin
  const availHeight = Math.max(1, safeBottom - safeTop)
  const availWidth = Math.max(1, box.width - margin * 2)

  // 大きさ：cover から、点の範囲が安全な範囲に入るまで小さくする
  let width = coverWidth
  if ((ny1 - ny0) * (width / aspect) > availHeight) width = (availHeight / (ny1 - ny0)) * aspect
  if ((nx1 - nx0) * width > availWidth) width = availWidth / (nx1 - nx0)
  const height = width / aspect

  // 位置：点の範囲を安全な範囲の真ん中に寄せ、そのうえで箱の端からはみ出さないようにする
  const placeAxis = (
    size: number,
    boxSize: number,
    n0: number,
    n1: number,
    lo: number,
    hi: number,
    focus = (n0 + n1) / 2,
  ) => {
    const ideal = (lo + hi) / 2 - focus * size
    // 箱を覆う範囲（絵が箱より小さければ、箱の中に収まる範囲）
    const edgeLo = Math.min(0, boxSize - size)
    const edgeHi = Math.max(0, boxSize - size)
    // 点が安全な範囲に入る範囲（大きさを点の範囲に合わせて縮めたので、needMin ≦ needMax）
    const needMin = lo - n0 * size
    const needMax = Math.max(needMin, hi - n1 * size)
    const from = Math.max(edgeLo, needMin)
    const to = Math.min(edgeHi, needMax)
    // 両方を満たせなければ、点を優先する
    return from <= to ? clamp(ideal, from, to) : clamp(ideal, needMin, needMax)
  }
  const top = placeAxis(height, box.height, ny0, ny1, safeTop, safeBottom)
  const left = placeAxis(width, box.width, nx0, nx1, margin, box.width - margin, focusX)
  return {
    left,
    top,
    width,
    height,
    covers:
      left <= 0.5 &&
      top <= 0.5 &&
      left + width >= box.width - 0.5 &&
      top + height >= box.height - 0.5,
  }
}

/** 絵の上の点の、箱の中の位置（px） */
export function pointOnBox(place: Placement, point: ArtPoint): readonly [number, number] {
  return [place.left + point[0] * place.width, place.top + point[1] * place.height]
}

/** 点が、安全な範囲（margin の内側）に入っているか */
export function isPointSafe(
  box: Size,
  place: Placement,
  point: ArtPoint,
  insets: Insets,
  margin: number,
): boolean {
  const [x, y] = pointOnBox(place, point)
  const eps = 0.5
  return (
    x >= margin - eps &&
    x <= box.width - margin + eps &&
    y >= insets.top + margin - eps &&
    y <= box.height - insets.bottom - margin + eps
  )
}
