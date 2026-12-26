import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import worker, { type CloudBindings } from '../worker/index.ts'

const origin = 'https://example.test'
const token = '1f'.repeat(32)
const payload = btoa('a'.repeat(64))
const changed = btoa('b'.repeat(64))
const databases: DatabaseSync[] = []

function setup(allowed = true) {
  const database = new DatabaseSync(':memory:')
  databases.push(database)
  const env: CloudBindings = {
    SAVES: {
      prepare(sql) {
        let args: (string | number)[] = []
        return {
          bind(...values) {
            args = values
            return this
          },
          async run() {
            return database.prepare(sql).run(...args)
          },
          async first() {
            return database.prepare(sql).get(...args) ?? null
          },
        }
      },
    },
    CREATE_LIMITER: {
      async limit() {
        return { success: allowed }
      },
    },
  }
  function send(
    op: string,
    data: object = {},
    headers: Record<string, string> = {},
    base = origin,
  ) {
    return worker.fetch(
      new Request(`${base}/api/cloud/${op}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          Origin: base,
          ...headers,
        },
        body: JSON.stringify(data),
      }),
      env,
    )
  }
  return { database, send }
}

afterEach(() => {
  for (const database of databases.splice(0)) database.close()
})

describe('クラウドセーブの保管先', () => {
  it('新規・復元・更新・削除。DB に認証トークンは保存しない', async () => {
    const { database, send } = setup()
    expect((await send('read')).status).toBe(404)
    expect(await (await send('create', { payload })).json()).toEqual({ revision: 1 })
    const row = database.prepare('SELECT * FROM cloud_saves').get()
    expect(row?.id).toMatch(/^[0-9a-f]{64}$/)
    expect(row?.id).not.toBe(token)
    const first = await send('read')
    expect(first.headers.get('Cache-Control')).toContain('no-store')
    expect(await first.json()).toEqual({ payload, revision: 1 })
    expect(await (await send('write', { payload: changed, revision: 1 })).json()).toEqual({
      revision: 2,
    })
    expect(await (await send('read')).json()).toEqual({ payload: changed, revision: 2 })
    expect(await (await send('delete', { revision: 2 })).json()).toEqual({ revision: 2 })
    expect((await send('read')).status).toBe(404)
    expect((await send('write', { payload, revision: 2 })).status).toBe(404)
    expect((await send('delete', { revision: 2 })).status).toBe(404)
  })

  it('同時更新は一方だけが成功し、古い端末による削除・再作成を拒む', async () => {
    const { send } = setup()
    await send('create', { payload })
    const results = await Promise.all(
      [payload, changed].map((value) => send('write', { payload: value, revision: 1 })),
    )
    expect(results.map((r) => r.status).sort()).toEqual([200, 409])
    expect((await send('delete', { revision: 1 })).status).toBe(409)
    expect((await send('create', { payload })).status).toBe(409)
    expect(await (await send('read')).json()).toEqual({
      revision: 2,
      payload: results[0]?.status === 200 ? payload : changed,
    })
  })

  it('別の認証トークン・仮公開のホストでは本番の記録に触れない', async () => {
    const { send } = setup()
    await send('create', { payload })
    const auth = { Authorization: `Bearer ${'b'.repeat(64)}` }
    expect((await send('read', {}, auth)).status).toBe(404)
    expect((await send('delete', { revision: 1 }, auth)).status).toBe(404)
    const preview = 'https://preview.example.test'
    expect((await send('read', {}, {}, preview)).status).toBe(404)
    expect((await send('create', { payload: changed }, {}, preview)).status).toBe(200)
    expect(await (await send('read')).json()).toEqual({ payload, revision: 1 })
  })

  it('別サイトからの通信・不正な認証・連続作成は受け付けない', async () => {
    const { send } = setup(false)
    expect((await send('read', {}, { Origin: 'https://other.example.test' })).status).toBe(403)
    expect((await send('read', {}, { Origin: '' })).status).toBe(403)
    expect((await send('read', {}, { Authorization: 'Bearer abcd' })).status).toBe(401)
    expect((await send('read', {}, { 'Content-Type': 'text/plain' })).status).toBe(415)
    expect((await send('create', { payload })).status).toBe(429)
    expect((await send('read')).status).toBe(404)
  })

  it('IV とタグを含めて 512 KiB ちょうどの暗号文を読み戻せる', async () => {
    const { send } = setup()
    const boundary = btoa('z'.repeat(512 * 1024))
    expect((await send('create', { payload: boundary })).status).toBe(200)
    expect(await (await send('read')).json()).toEqual({ payload: boundary, revision: 1 })
  })

  it('形式・サイズ・版が違う書き込みは拒み、元の記録を維持する', async () => {
    const { send } = setup()
    await send('create', { payload })
    expect((await send('write', { revision: 1, payload: 'a'.repeat(750000) })).status).toBe(413)
    for (const invalid of [
      { revision: 1, payload: '?' },
      { revision: 1, payload: btoa('short') },
      { revision: 1, payload: btoa('z'.repeat(512 * 1024 + 1)) },
      { revision: 1, payload, name: 'いそ' },
      { payload, revision: '1' },
      { payload, revision: -1 },
      { payload, revision: 0.5 },
    ]) {
      expect((await send('write', invalid)).status).toBe(400)
    }
    expect(await (await send('read')).json()).toEqual({ payload, revision: 1 })
  })

  it('D1 が応答しないときは保存成功と伝えない', async () => {
    const { database, send } = setup()
    database.close()
    databases.pop()
    const response = await send('create', { payload })
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({})
  })
})
