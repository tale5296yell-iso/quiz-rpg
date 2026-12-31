import { describe, expect, it, vi } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, veteran } from '../../../tests/fixtures/play.ts'
import { CloudError } from '../../db/cloudApi.ts'
import * as compression from '../../db/cloudCompression.ts'
import { CloudPayloadError } from '../../db/cloudPayload.ts'
import { exportSave } from '../../db/exportImport.ts'
import { appReducer } from '../state/appReducer.ts'
import { previewRestore } from './cloudRestore.ts'

const ctx = fixtureContext('full')
const code = 'abcd-1234-abcd-1234-abcd-1234-abcd-1234'
const save = veteran(25)
const meta = { exportedAt: 1, dateLabel: '' }
const reply = { revision: 7, text: exportSave(save, meta).text }

describe('クラウドからの復元', () => {
  it('長さや文字が違うコードでは通信しない', async () => {
    const read = vi.fn(async () => reply)
    for (const raw of ['', code.slice(1), code.replace('a', 'g')]) {
      expect(await previewRestore(raw, ctx, read)).toEqual({ kind: 'error', reason: 'invalid' })
    }
    expect(read).not.toHaveBeenCalled()
  })

  it('コードを整えて保存データを検証し、版と一緒に候補を返す。コードは取込操作に入れない', async () => {
    const read = vi.fn(async () => reply)
    const result = await previewRestore('ＡＢＣＤ１２３４ '.repeat(4), ctx, read)
    expect(read).toHaveBeenCalledWith(code)
    expect(result).toEqual({
      kind: 'preview',
      code,
      revision: 7,
      level: expect.any(Number),
      outcome: { ok: true, save, runDropped: false },
    })
  })

  it('圧縮版は端末だけの復元を提示し、コードと版を引き継がない', async () => {
    const unavailable = vi.spyOn(compression, 'canCompressCloud').mockReturnValue(false)
    const result = await previewRestore(code, ctx, async () => ({ ...reply, compressed: true }))
    unavailable.mockRestore()
    expect(result).toEqual({
      kind: 'preview',
      localOnly: true,
      level: expect.any(Number),
      outcome: { ok: true, save, runDropped: false },
    })
  })

  it('圧縮・展開両対応の端末では復元時に連携を引き継ぐ', async () => {
    const supported = vi.spyOn(compression, 'canCompressCloud').mockReturnValue(true)
    const result = await previewRestore(code, ctx, async () => ({ ...reply, compressed: true }))
    supported.mockRestore()
    expect(result).toMatchObject({ kind: 'preview', revision: 7, code })
  })

  it('破損や新しい版の記録は候補にしない', async () => {
    const newer = JSON.stringify({
      app: 'shitteru-quest',
      kind: 'save',
      save: { ...save, schemaVersion: save.schemaVersion + 1 },
    })
    for (const [text, reason] of [
      ['{', 'broken'],
      [newer, 'newer'],
    ] as const) {
      for (const compressed of [undefined, true] as const) {
        expect(
          await previewRestore(code, ctx, async () => ({ ...reply, text, compressed })),
        ).toEqual({
          kind: 'error',
          reason,
        })
      }
    }
  })

  it('未登録と通信失敗の案内を分け、例外の中身は返さない', async () => {
    for (const [error, reason] of [
      [new CloudError(404), 'missing'],
      [new CloudError(413), 'tooLarge'],
      [new CloudPayloadError('unsupported'), 'unsupported'],
      [new CloudPayloadError('tooLarge'), 'tooLarge'],
      [new CloudPayloadError('broken'), 'broken'],
      [new Error(code), 'failed'],
    ] as const) {
      expect(
        await previewRestore(code, ctx, async () => {
          throw error
        }),
      ).toEqual({ kind: 'error', reason })
    }
  })

  it('修復で冒険を外した場合は取込時の案内に引き継ぐ', async () => {
    const active = enter(save, ctx, 11)
    if (!active.run) throw new Error('冒険がありません')
    const text = exportSave({ ...active, run: { ...active.run, areaId: 'nowhere' } }, meta).text
    expect(await previewRestore(code, ctx, async () => ({ ...reply, text }))).toMatchObject({
      kind: 'preview',
      outcome: { runDropped: true, save: { run: null } },
    })
  })

  it.each(['existing', 'unreadable', 'compressed'])(
    '同じIDなら上書きを確認し、取り消しても端末の記録は変わらない（%s）',
    async (kind) => {
      const initial =
        kind !== 'unreadable'
          ? readyState([{ ...save, updatedAt: 500 }])
          : { ...readyState(), skippedIds: [save.id] }
      const preview = await previewRestore(code, ctx, async () =>
        kind === 'compressed' ? { ...reply, compressed: true } : reply,
      )
      if (preview.kind !== 'preview') throw new Error('復元候補がありません')
      const prompted = appReducer(initial, { type: 'importLoaded', outcome: preview.outcome })
      expect(prompted.importState?.kind).toBe('confirm')
      expect(appReducer(prompted, { type: 'importResolve', accept: false })).toEqual(initial)
      const accepted = appReducer(prompted, { type: 'importResolve', accept: true })
      expect(accepted.players[0]).toBe(preview.outcome.save)
    },
  )
})
