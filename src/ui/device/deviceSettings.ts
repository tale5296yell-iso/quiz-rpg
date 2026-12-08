// 端末の設定（M3 の 2.8・D5・D28）。保存データ（profile）には入れず、localStorage に持つ。
// ★の先出しは ?preview=1・?preview=0 でも切り替えられる（本番ビルドでも効く）。

export type DeviceSettings = {
  /** ★の先出し（design.md 4.3。プレイテストで比べる） */
  readonly starPreview: boolean
  /** 出題中の問題の ID と★を表示する（観察用。D28） */
  readonly showQuestionId: boolean
}

export const DEFAULT_DEVICE: DeviceSettings = { starPreview: false, showQuestionId: false }

const STORAGE_KEY = 'shitteru-quest:device:v1'

/** 保存した文字列から読む（壊れていたら既定値） */
export function parseDeviceSettings(raw: string | null): DeviceSettings {
  if (raw === null) return DEFAULT_DEVICE
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return DEFAULT_DEVICE
    const starPreview = 'starPreview' in value ? value.starPreview : undefined
    const showQuestionId = 'showQuestionId' in value ? value.showQuestionId : undefined
    return {
      starPreview: typeof starPreview === 'boolean' ? starPreview : DEFAULT_DEVICE.starPreview,
      showQuestionId:
        typeof showQuestionId === 'boolean' ? showQuestionId : DEFAULT_DEVICE.showQuestionId,
    }
  } catch {
    return DEFAULT_DEVICE
  }
}

/** URL の ?preview=1・?preview=0 を当てる（それ以外の値は無視する） */
export function applyUrlParams(settings: DeviceSettings, search: string): DeviceSettings {
  const preview = new URLSearchParams(search).get('preview')
  if (preview === '1') return { ...settings, starPreview: true }
  if (preview === '0') return { ...settings, starPreview: false }
  return settings
}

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
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // 保存できない環境（一部のプライベートブラウズなど）では、この端末の設定はページを閉じると戻る
  }
}
