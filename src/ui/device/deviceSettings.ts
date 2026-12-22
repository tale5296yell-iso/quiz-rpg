// 端末の設定（M3 の 2.8・D5・D28、M7 の D8）。保存データ（profile）には入れず、localStorage に持つ（読み書きは deviceStorage.ts）。
// ★の先出しは ?preview=1・?preview=0 でも切り替えられる（本番ビルドでも効く）。
// 保存の形には版（v）を持たせる。版のない設定（v0.1 が書いたもの）は、★の先出しを今の既定値（オン）で読む
// （v0.1 は起動のたびに設定を書いたので、家族の端末にはすべて版のない設定が残っている。V5）。

export type DeviceSettings = {
  /** ★の先出し（design.md 4.3。v0.2 から初期値オン） */
  readonly starPreview: boolean
  /** 出題中の問題の ID と★を表示する（観察用。D28） */
  readonly showQuestionId: boolean
  /** 効果音（M9 の D7。既定オン。項目のない設定は既定値で読むので、版は上げない） */
  readonly sound: boolean
  /**
   * BGM（M11 の D7。既定オン）。項目のない設定（M11 より前の端末）は sound と同じ値で読む
   * （効果音を切っていた端末で、公開の後に急に曲が鳴り出さないように）。版は上げない
   */
  readonly bgm: boolean
  /** 戦闘の速さ。端末ごとに標準（false）と高速（true）を選ぶ */
  readonly fastBattle: boolean
}

/** 今の保存の形の版 */
export const DEVICE_SETTINGS_VERSION = 2

export const DEFAULT_DEVICE: DeviceSettings = {
  starPreview: true,
  showQuestionId: false,
  sound: true,
  bgm: true,
  fastBattle: false,
}

/** 保存する文字列（版つき） */
export function serializeDeviceSettings(settings: DeviceSettings): string {
  return JSON.stringify({ v: DEVICE_SETTINGS_VERSION, ...settings })
}

/** 保存した文字列から読む（壊れていたら・知らない版なら既定値） */
export function parseDeviceSettings(raw: string | null): DeviceSettings {
  if (raw === null) return DEFAULT_DEVICE
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return DEFAULT_DEVICE
    const version = 'v' in value ? value.v : undefined
    if (version !== undefined && version !== DEVICE_SETTINGS_VERSION) return DEFAULT_DEVICE
    const starPreview = 'starPreview' in value ? value.starPreview : undefined
    const showQuestionId = 'showQuestionId' in value ? value.showQuestionId : undefined
    const sound = 'sound' in value ? value.sound : undefined
    const bgm = 'bgm' in value ? value.bgm : undefined
    const soundOn = typeof sound === 'boolean' ? sound : DEFAULT_DEVICE.sound
    return {
      // 版のない設定（v0.1）の★の先出しは読まず、今の既定値にする
      starPreview:
        version !== undefined && typeof starPreview === 'boolean'
          ? starPreview
          : DEFAULT_DEVICE.starPreview,
      showQuestionId:
        typeof showQuestionId === 'boolean' ? showQuestionId : DEFAULT_DEVICE.showQuestionId,
      sound: soundOn,
      bgm: typeof bgm === 'boolean' ? bgm : soundOn,
      fastBattle: 'fastBattle' in value && value.fastBattle === true,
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
