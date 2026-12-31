import { CLOUD_COMPRESSION_ENABLED, canCompressCloud } from '../../db/cloudCompression.ts'
import type { cloudStatus } from '../../db/cloudSync.ts'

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
