import { afterEach, describe, expect, it, vi } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { enter, veteran } from '../../tests/fixtures/play.ts'
import { shuffleSaves } from '../../tests/fixtures/shuffleSave.ts'
import {
  CloudError,
  cloudCreate,
  cloudDelete,
  cloudRead,
  cloudWrite,
  newCloudCode,
  normalizeCode,
} from './cloudApi.ts'
import { exportSave, parseImportText } from './exportImport.ts'

const code = '0123-4567-89ab-cdef-0123-4567-89ab-cdef'
const save = veteran(12)
const ctx = fixtureContext('full')

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('復元コード', () => {
  it('128ビットの乱数を4桁ずつ区切り、手入力の表記ゆれをそろえる', () => {
    const generated = newCloudCode()
    expect(generated).toMatch(/^[a-f0-9]{4}(-[a-f0-9]{4}){7}$/)
    expect(newCloudCode()).not.toBe(generated)
    expect(normalizeCode(generated)).toBe(generated)
    expect(normalizeCode('０１２３－４５６７ 89AB CDEF\n0123456789abcdef')).toBe(code)
  })

  it('桁数や文字が違えば通信しない', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    for (const bad of ['', code.slice(1), `${code}a`, code.replace('0', 'O')]) {
      expect(() => normalizeCode(bad)).toThrow(CloudError)
      await expect(cloudRead(bad)).rejects.toMatchObject({ status: 400 })
    }
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('クラウドとの通信', () => {
  const { before, after } = shuffleSaves(ctx)
  it.each([
    ['拠点', save],
    ['シャッフル選択前', before],
    ['シャッフル出題中', after],
  ] as const)('%sを暗号化し、更新でIVを変え、復元・削除する', async (_, save) => {
    let token: string | null = null
    let payload = ''
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      expect(init).toMatchObject({
        method: 'POST',
        mode: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
      })
      const headers = new Headers(init.headers)
      expect(headers.get('Content-Type')).toBe('application/json')
      const auth = headers.get('Authorization')
      expect(auth).toMatch(/^Bearer [0-9a-f]{64}$/)
      token ??= auth
      expect(auth).toBe(token)
      const body = JSON.parse(String(init.body))
      expect(init.body).not.toContain(code)
      expect(init.body).not.toContain(token)
      switch (url) {
        case '/api/cloud/create':
          expect(body).toEqual({ payload: expect.any(String) })
          payload = body.payload
          expect(atob(payload)).not.toContain('shitteru-quest')
          return Response.json({ revision: 1 })
        case '/api/cloud/write':
          expect(body).toEqual({ revision: 1, payload: expect.any(String) })
          expect(atob(body.payload).slice(0, 12)).not.toBe(atob(payload).slice(0, 12))
          payload = body.payload
          return Response.json({ revision: 2 })
        case '/api/cloud/read':
          expect(body).toEqual({})
          return Response.json({ revision: 2, payload })
        case '/api/cloud/delete':
          expect(body).toEqual({ revision: 2 })
          return Response.json({ revision: 2 })
        default:
          throw new Error('想定外の送信先')
      }
    })
    vi.stubGlobal('fetch', fetch)
    expect(await cloudCreate(code, save)).toBe(1)
    expect(await cloudWrite(code, 1, save)).toBe(2)
    const { text, revision } = await cloudRead(code.toUpperCase().replaceAll('-', ''))
    expect(revision).toBe(2)
    expect(text).toBe(JSON.stringify(JSON.parse(text)))
    expect(parseImportText(text, ctx)).toEqual({ ok: true, save, repairs: [] })
    await cloudDelete(code, revision)
    expect(fetch).toHaveBeenCalledTimes(4)
  })

  it('認証値・暗号鍵の導出や並びを変えて過去の記録が読めなくなることを防ぐ', async () => {
    // テスト用のコードと IV（00〜0b）から node:crypto で作った固定の例。
    const token = '3f6372a4bd35207dad4152dffb3b161d7cece6502c4e34505d4156883e23816e'
    const payload = 'AAECAwQFBgcICQoLUWXS7Ih/9mMzWaIKxLoMXjj2/pQjlkn10SU4S3jAHt7v'
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      expect(new Headers(init.headers).get('Authorization')).toBe(`Bearer ${token}`)
      return Response.json({ revision: 7, payload })
    })
    expect(await cloudRead(code)).toEqual({ revision: 7, text: '{"name":"いそ"}' })
  })

  it('別のコードや壊れた暗号文からは復元しない', async () => {
    let payload = ''
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      payload = JSON.parse(String(init.body)).payload ?? payload
      return Response.json({ revision: 1, payload })
    })
    await cloudCreate(code, save)
    await expect(cloudRead(newCloudCode())).rejects.toBeInstanceOf(CloudError)
    const binary = atob(payload)
    payload = btoa(String.fromCharCode(binary.charCodeAt(0) ^ 1) + binary.slice(1))
    await expect(cloudRead(code)).rejects.toBeInstanceOf(CloudError)
    payload = '???'
    await expect(cloudRead(code)).rejects.toBeInstanceOf(CloudError)
  })

  it('圧縮を使えず暗号文が512KiBを超えると送信しない', async () => {
    vi.stubGlobal('CompressionStream', undefined)
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const large = { ...save, profile: { ...save.profile, name: 'あ'.repeat(180_000) } }
    await expect(cloudCreate(code, large)).rejects.toMatchObject({ status: 413 })
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each([404, 409, 413, 429, 503])('HTTP %i を呼び出し側に伝え、再試行しない', async (status) => {
    const fetch = vi.fn(async () => new Response(null, { status }))
    vi.stubGlobal('fetch', fetch)
    await expect(cloudWrite(code, 1, save)).rejects.toMatchObject({ status })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('版が不正な応答を成功にしない', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ revision: 2 }))
    await expect(cloudCreate(code, save)).rejects.toBeInstanceOf(CloudError)
    await expect(cloudWrite(code, 2, save)).rejects.toBeInstanceOf(CloudError)
    await expect(cloudDelete(code, 1)).rejects.toBeInstanceOf(CloudError)
    await expect(cloudRead(code)).rejects.toBeInstanceOf(CloudError)
  })

  it('応答がない場合は時間切れで通信を中止する', async () => {
    vi.useFakeTimers()
    const started = new Promise<void>((resolve) => {
      vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
        resolve()
        return new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new Error('中止')))
        })
      })
    })
    const result = expect(cloudRead(code)).rejects.toMatchObject({ status: 0 })
    await started
    await vi.advanceTimersByTimeAsync(15_000)
    await result
  })
})

// 送信側と独立して圧縮済みバックアップを端末内だけで用意する。
async function compressedBackup(data: Uint8Array<ArrayBuffer>, truncate = false) {
  const gzip = new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))
  const compressed = await new Response(gzip).arrayBuffer()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const secret = new TextEncoder().encode(`iso-quest/cloud/v1/key/${code}`)
  const raw = await crypto.subtle.digest('SHA-256', secret)
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt'])
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    truncate ? compressed.slice(0, -1) : compressed,
  )
  let binary = String.fromCharCode(...iv)
  for (const byte of new Uint8Array(encrypted)) binary += String.fromCharCode(byte)
  return btoa(binary)
}

describe('圧縮したクラウド記録の読み取り', () => {
  it('復元した冒険と履歴は元の記録と一致し、追加の通信も発生しない', async () => {
    const active = enter(save, ctx, 11)
    const text = exportSave(active, { exportedAt: 1, dateLabel: '' }).text
    const payload = await compressedBackup(new TextEncoder().encode(text))
    const fetch = vi.fn(async () => Response.json({ revision: 1, payload }))
    vi.stubGlobal('fetch', fetch)
    const result = await cloudRead(code)
    expect(result).toEqual({ text, revision: 1, compressed: true })
    expect(parseImportText(result.text, ctx)).toEqual({ ok: true, save: active, repairs: [] })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('512KiBを超す応答は展開前に拒否する', async () => {
    const payload = btoa('a'.repeat(512 * 1024 + 1))
    const unpack = vi.fn()
    vi.stubGlobal('DecompressionStream', unpack)
    vi.stubGlobal('fetch', async () => Response.json({ revision: 1, payload }))
    await expect(cloudRead(code)).rejects.toMatchObject({ status: 413 })
    expect(unpack).not.toHaveBeenCalled()
  })

  it('展開後に3MiBちょうどの記録を、マルチバイト文字を含めて復元できる', async () => {
    const active = enter(save, ctx, 11)
    const json = exportSave(active, { exportedAt: 1, dateLabel: '' }).text
    const text = json.padEnd(json.length + 3 * 1024 * 1024 - new TextEncoder().encode(json).length)
    expect(new TextEncoder().encode(text).length).toBe(3 * 1024 * 1024)
    const payload = await compressedBackup(new TextEncoder().encode(text))
    const fetch = vi.fn(async () => Response.json({ revision: 8, payload }))
    vi.stubGlobal('fetch', fetch)
    const result = await cloudRead(code)
    expect(result.compressed).toBe(true)
    expect(result.text === text).toBe(true)
    expect(result.revision).toBe(8)
    expect(parseImportText(result.text, ctx)).toEqual({ ok: true, save: active, repairs: [] })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('3MiBを1バイトでも超えたら読み取りを中止する', async () => {
    const payload = await compressedBackup(new Uint8Array(3 * 1024 * 1024 + 1))
    vi.stubGlobal('fetch', async () => Response.json({ revision: 1, payload }))
    await expect(cloudRead(code)).rejects.toMatchObject({ reason: 'tooLarge' })
  })

  it('壊れたgzipや不正なUTF-8を読めたことにしない', async () => {
    for (const payload of [
      await compressedBackup(new TextEncoder().encode('{}'), true),
      await compressedBackup(new Uint8Array([0xff])),
    ]) {
      vi.stubGlobal('fetch', async () => Response.json({ revision: 1, payload }))
      await expect(cloudRead(code)).rejects.toMatchObject({ reason: 'broken' })
    }
  })

  it('認証成功後にだけ展開し、展開未対応の端末でも従来の記録は読める', async () => {
    let payload = await compressedBackup(new TextEncoder().encode('{}'))
    vi.stubGlobal('fetch', async () => Response.json({ revision: 1, payload }))
    vi.stubGlobal('DecompressionStream', undefined)
    await expect(cloudRead(newCloudCode())).rejects.toBeInstanceOf(CloudError)
    await expect(cloudRead(code)).rejects.toMatchObject({ reason: 'unsupported' })
    payload = 'AAECAwQFBgcICQoLUWXS7Ih/9mMzWaIKxLoMXjj2/pQjlkn10SU4S3jAHt7v'
    expect(await cloudRead(code)).toEqual({ revision: 1, text: '{"name":"いそ"}' })
  })
})
