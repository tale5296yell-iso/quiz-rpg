import { expect, it, vi } from 'vitest'
import * as compression from '../../db/cloudCompression.ts'
import { cloudSettingsView } from './cloudSettings.ts'

it('初回保存は連携がなく端末保存ができるときだけ', () => {
  expect(cloudSettingsView('off', false, true).canStart).toBe(true)
  expect(cloudSettingsView('off', false, false).canStart).toBe(false)
  expect(cloudSettingsView('off', true, true).canStart).toBe(false)
  expect(cloudSettingsView('unavailable', false, true).canStart).toBe(false)
})

it('端末保存に失敗したら保存済みと知らせず、連携コードは確認できる', () => {
  expect(cloudSettingsView('saved', true, false)).toMatchObject({
    showCode: true,
    showStatus: false,
    canStart: false,
    canRetry: false,
  })
  expect(cloudSettingsView('failed', true, false).canRetry).toBe(false)
})

it.each(['conflict', 'missing'] as const)('%s では再送や削除を案内しない', (status) => {
  expect(cloudSettingsView(status, true, true)).toMatchObject({
    canStart: false,
    canRetry: false,
    canDelete: false,
    showCode: true,
  })
})

it('送信待ちや失敗では再試行を案内し、未連携なら再送も削除もできない', () => {
  expect(cloudSettingsView('pending', true, true).canRetry).toBe(true)
  expect(cloudSettingsView('failed', true, true).canRetry).toBe(true)
  expect(cloudSettingsView('failed', false, true)).toMatchObject({
    canRetry: false,
    canDelete: false,
  })
  expect(cloudSettingsView('saved', true, true).canDelete).toBe(true)
})

it('連携情報を更新できないときはコードの確認だけにする', () => {
  expect(cloudSettingsView('unavailable', true, true)).toMatchObject({
    canRetry: false,
    canDisconnect: false,
    canDelete: false,
    showCode: true,
  })
})

it('容量超過後の再送は連携済みで、圧縮送信にも端末保存にも対応するときだけ', () => {
  const support = vi.spyOn(compression, 'canCompressCloud').mockReturnValue(true)
  try {
    expect(cloudSettingsView('oversize', true, true).canRetry).toBe(true)
    expect(cloudSettingsView('oversize', false, true).canRetry).toBe(false)
    expect(cloudSettingsView('oversize', true, false).canRetry).toBe(false)
    support.mockReturnValue(false)
    expect(cloudSettingsView('oversize', true, true).canRetry).toBe(false)
  } finally {
    support.mockRestore()
  }
})
