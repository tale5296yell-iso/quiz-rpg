// 端末の設定（M3 の 2.8・C5、M7 の D8）

import { describe, expect, it } from 'vitest'
import {
  applyUrlParams,
  DEFAULT_DEVICE,
  parseDeviceSettings,
  serializeDeviceSettings,
} from './deviceSettings.ts'

describe('deviceSettings', () => {
  it('既定では★の先出しはオン', () => {
    expect(DEFAULT_DEVICE).toEqual({
      starPreview: true,
      showQuestionId: false,
      sound: true,
      bgm: true,
      fastBattle: false,
    })
  })

  it('版つきで書き、書いた値をそのまま読む', () => {
    const off = {
      starPreview: false,
      showQuestionId: true,
      sound: false,
      bgm: true,
      fastBattle: true,
    }
    const text = serializeDeviceSettings(off)
    expect(JSON.parse(text)).toEqual({
      v: 2,
      starPreview: false,
      showQuestionId: true,
      sound: false,
      bgm: true,
      fastBattle: true,
    })
    expect(parseDeviceSettings(text)).toEqual(off)
  })

  it('版のない設定（v0.1）は、★の先出しを既定値（オン）で読み、showQuestionId は保つ', () => {
    expect(parseDeviceSettings('{"starPreview":false,"showQuestionId":true}')).toEqual({
      starPreview: true,
      showQuestionId: true,
      sound: true,
      bgm: true,
      fastBattle: false,
    })
    expect(parseDeviceSettings('{"starPreview":false,"showQuestionId":false}')).toEqual({
      starPreview: true,
      showQuestionId: false,
      sound: true,
      bgm: true,
      fastBattle: false,
    })
  })

  it('効果音の項目がない設定（M9 より前に書いたもの）は、効果音を既定値（オン）で読み、ほかは保つ', () => {
    expect(parseDeviceSettings('{"v":2,"starPreview":false,"showQuestionId":true}')).toEqual({
      starPreview: false,
      showQuestionId: true,
      sound: true,
      bgm: true,
      fastBattle: false,
    })
  })

  it('BGM の項目がない設定（M11 より前に書いたもの）は、効果音と同じ値で読む', () => {
    const v2 = (rest: string) => `{"v":2,"starPreview":true,"showQuestionId":false,${rest}}`
    expect(parseDeviceSettings(v2('"sound":false'))).toMatchObject({ sound: false, bgm: false })
    expect(parseDeviceSettings(v2('"sound":true'))).toMatchObject({ sound: true, bgm: true })
    // BGM だけ切る・効果音だけ切る、の両方を保つ
    expect(parseDeviceSettings(v2('"sound":true,"bgm":false'))).toMatchObject({
      sound: true,
      bgm: false,
    })
    expect(parseDeviceSettings(v2('"sound":false,"bgm":true'))).toMatchObject({
      sound: false,
      bgm: true,
    })
  })

  it('旧端末設定や不正な速さは標準で読み、ほかの選択を保つ', () => {
    const old = { v: 2, starPreview: false, showQuestionId: true, sound: true, bgm: false }
    for (const fastBattle of [undefined, false, 1, 'true', null]) {
      const parsed = parseDeviceSettings(JSON.stringify({ ...old, fastBattle }))
      expect(parsed).toEqual({
        ...DEFAULT_DEVICE,
        starPreview: false,
        showQuestionId: true,
        bgm: false,
      })
    }
  })

  it('壊れていたら・知らない版なら既定値', () => {
    expect(parseDeviceSettings(null)).toEqual(DEFAULT_DEVICE)
    expect(parseDeviceSettings('{壊')).toEqual(DEFAULT_DEVICE)
    expect(parseDeviceSettings('{"v":2,"starPreview":"yes"}')).toEqual(DEFAULT_DEVICE)
    expect(parseDeviceSettings('{"v":3,"starPreview":false,"showQuestionId":true}')).toEqual(
      DEFAULT_DEVICE,
    )
  })

  it('?preview=1 でオン、?preview=0 でオフ。ほかの値は無視する', () => {
    const off = { ...DEFAULT_DEVICE, starPreview: false }
    expect(applyUrlParams(off, '?preview=1').starPreview).toBe(true)
    expect(applyUrlParams(DEFAULT_DEVICE, '?preview=0').starPreview).toBe(false)
    expect(applyUrlParams(DEFAULT_DEVICE, '?preview=yes')).toBe(DEFAULT_DEVICE)
    expect(applyUrlParams(DEFAULT_DEVICE, '')).toBe(DEFAULT_DEVICE)
  })
})
