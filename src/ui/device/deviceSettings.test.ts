// 端末の設定（M3 の 2.8・C5）

import { describe, expect, it } from 'vitest'
import { applyUrlParams, DEFAULT_DEVICE, parseDeviceSettings } from './deviceSettings.ts'

describe('deviceSettings', () => {
  it('保存した値を読む。壊れていたら既定値', () => {
    expect(parseDeviceSettings('{"starPreview":true,"showQuestionId":true}')).toEqual({
      starPreview: true,
      showQuestionId: true,
    })
    expect(parseDeviceSettings(null)).toEqual(DEFAULT_DEVICE)
    expect(parseDeviceSettings('{壊')).toEqual(DEFAULT_DEVICE)
    expect(parseDeviceSettings('{"starPreview":"yes"}')).toEqual(DEFAULT_DEVICE)
  })

  it('?preview=1 でオン、?preview=0 でオフ。ほかの値は無視する', () => {
    expect(applyUrlParams(DEFAULT_DEVICE, '?preview=1').starPreview).toBe(true)
    const on = { ...DEFAULT_DEVICE, starPreview: true }
    expect(applyUrlParams(on, '?preview=0').starPreview).toBe(false)
    expect(applyUrlParams(on, '?preview=yes')).toBe(on)
    expect(applyUrlParams(on, '')).toBe(on)
  })
})
