// 読み取り対応版の配布と無料枠の確認後に、別の変更で有効にする。
export const CLOUD_COMPRESSION_ENABLED = false

export function canCompressCloud(enabled = CLOUD_COMPRESSION_ENABLED) {
  if (!enabled) return false
  try {
    // ブラウザーに API があっても、gzip の生成・展開に対応しない場合がある。
    new CompressionStream('gzip')
    new DecompressionStream('gzip')
    return true
  } catch {
    return false
  }
}
