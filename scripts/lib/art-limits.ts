// 絵の加工とビルドの上限（M8 の D4・D5）。ゲームの数値ではないので BALANCE には入れない（check-dist の MAX_CHUNK_BYTES と同じ扱い）。

/** モンスターの絵の長い辺の既定値（px。試作と同じ） */
export const MONSTER_MAX_SIZE = 720
/** 背景の長い辺の既定値（px。試作のフィールドと同じ） */
export const BACKDROP_MAX_SIZE = 1400
/** 切り抜きの範囲の余白（元の絵の px。試作の keyout.ps1 と同じ） */
export const CROP_MARGIN = 12

/** WebP の品質（モンスターは透明つき） */
export const MONSTER_WEBP_QUALITY = 82
export const MONSTER_WEBP_ALPHA_QUALITY = 90
export const BACKDROP_WEBP_QUALITY = 78

/** 加工した絵の1枚の上限（バイト）。validate-content と check-dist が確かめる */
export const MAX_IMAGE_BYTES = 300_000
/** dist の画像と音の合計の上限（バイト）。森の絵 約30枚で約2MB の見込みに余裕を持たせる（M11 で音を足す） */
export const MAX_MEDIA_TOTAL_BYTES = 4_000_000

/** 組の絵の比（aspect）と WebP の幅÷高さの食い違いの許し（割合） */
export const ASPECT_TOLERANCE = 0.01

/**
 * 切り抜き（青の強さ k = b − max(r, g) から透明度を作る。試作の keyout.ps1 と同じ値）。
 * k が KEY_LOW 以下は不透明、KEY_LOW + KEY_RANGE 以上は透明
 */
export const KEY_LOW = 50
export const KEY_RANGE = 80
/** 「不透明」とみなす透明度（0〜255）。範囲の計算に使う */
export const OPAQUE_ALPHA = 128

/** ずれの確認：画素が「違う」とみなす差（透明度・色の 0〜255 の差） */
export const DIFF_ALPHA_TOLERANCE = 64
export const DIFF_COLOR_TOLERANCE = 48
/** ずれの確認：除く範囲の外で、違う画素がこの割合を超えたら警告 */
export const DIFF_WARN_RATIO = 0.005
/** ずれの確認：目のだ円を広げる倍率、腕の多角形を広げる幅（切り出した絵の短い辺に対する割合） */
export const DIFF_EYES_GROW = 1.5
export const DIFF_ARMS_GROW = 0.03
