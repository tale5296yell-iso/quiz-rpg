import type { Save } from '../../data/saveSchema.ts'
import { CLOUD_COMPRESSION_ENABLED, canCompressCloud } from '../../db/cloudCompression.ts'
import type { cloudStatus } from '../../db/cloudSync.ts'
import { exportSave, isTooLarge } from '../../db/exportImport.ts'

// 現行版で読み込める書き出しファイルのときだけ、予備のコピーを勧める。
export function canBackUpToFile(save: Save) {
  try {
    // 実際の書き出しと同じ13桁のミリ秒で計測する。
    const { text } = exportSave(save, { exportedAt: 1_800_000_000_000, dateLabel: '' })
    return !isTooLarge(new TextEncoder().encode(text).length)
  } catch {
    return false
  }
}

// 端末に保存できないときも、すでに連携した人のコードは確認できるようにする。
export function cloudSettingsView(
  status: ReturnType<typeof cloudStatus>,
  linked: boolean,
  saving: boolean,
) {
  return {
    showCompatibility: CLOUD_COMPRESSION_ENABLED && (linked || (saving && status === 'off')),
    canStart: saving && !linked && status === 'off',
    canRetry:
      saving &&
      linked &&
      (status === 'failed' ||
        status === 'pending' ||
        (status === 'oversize' && canCompressCloud())),
    canDelete: linked && (status === 'saved' || status === 'failed' || status === 'oversize'),
    showStatus: saving || status !== 'saved',
    showCode: linked,
    canDisconnect: linked && status !== 'unavailable',
  }
}
