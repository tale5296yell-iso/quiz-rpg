// 従来の送信上限を超える記録のみ端末で圧縮する。読み取り対応版より前には戻さない。
export const CLOUD_COMPRESSION_ENABLED = true

export function canCompressCloud() {
  if (!CLOUD_COMPRESSION_ENABLED) return false
  try {
    // ブラウザーに API があっても、gzip の生成・展開に対応しない場合がある。
    new CompressionStream('gzip')
    new DecompressionStream('gzip')
    return true
  } catch {
    return false
  }
}
