// 端末の設定を localStorage に読み書きする（M3 の 2.8）。ブラウザに依存する部分だけを、deviceSettings.ts から分けた
// （deviceSettings.ts は reducer とテストから使うので、DOM なしの型チェックでも通るように。M4）。

import {
  DEFAULT_DEVICE,
  type DeviceSettings,
  parseDeviceSettings,
  serializeDeviceSettings,
} from './deviceSettings.ts'

// 試作用。以前の端末設定に触れない。
const STORAGE_KEY = 'route65-trial:device:v1'

/** localStorage から読む（使えない環境では既定値） */
export function loadDeviceSettings(): DeviceSettings {
  try {
    return parseDeviceSettings(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return DEFAULT_DEVICE
  }
}

export function saveDeviceSettings(settings: DeviceSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeDeviceSettings(settings))
  } catch {
    // 保存できない環境（一部のプライベートブラウズなど）では、この端末の設定はページを閉じると戻る
  }
}
