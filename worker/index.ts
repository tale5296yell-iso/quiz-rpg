// 復元コードと平文は端末だけで扱う。API は暗号文の保管と版の照合を担当する。
interface Statement {
  bind(...values: (number | string)[]): Statement
  run(): Promise<unknown>
  first(): Promise<Record<string, unknown> | null>
}

interface Database {
  prepare(sql: string): Statement
}

export interface CloudBindings {
  SAVE_ENV?: string
  SAVES: Database
  CREATE_LIMITER: { limit(input: { key: string }): Promise<{ success: boolean }> }
}

const MAX_BYTES = 512 * 1024
const MAX_REQUEST = 4 * Math.ceil(MAX_BYTES / 3) + 128
const initialized = new WeakSet<Database>()

async function initialize(db: Database) {
  if (initialized.has(db)) return
  await db
    .prepare(`CREATE TABLE IF NOT EXISTS cloud_saves (
    id TEXT PRIMARY KEY NOT NULL,
    revision INTEGER NOT NULL,
    payload TEXT NOT NULL
  )`)
    .run()
  initialized.add(db)
}

function reply(status: number, body: object = {}) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

// 仮公開の各 URL と本番で保管先を分ける。認証トークンそのものは記録しない。
async function keyOf(origin: string, token: string) {
  const bytes = new TextEncoder().encode(`${origin}\n${token}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function validPayload(payload: unknown): payload is string {
  if (typeof payload !== 'string' || payload.length % 4 !== 0) return false
  try {
    const binary = atob(payload)
    // AES-GCM の IV 12 バイト、暗号文、認証タグ 16 バイト
    return binary.length > 28 && binary.length <= MAX_BYTES && btoa(binary) === payload
  } catch {
    return false
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Content-Length が無い場合も上限を超えたところで読み込みを止める。
async function readBody(request: Request) {
  if (Number(request.headers.get('Content-Length')) > MAX_REQUEST) return reply(413)
  if (!request.body) return reply(400)
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0
  let text = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_REQUEST) {
        void reader.cancel().catch(() => {})
        return reply(413)
      }
      text += decoder.decode(value, { stream: true })
    }
    const body: unknown = JSON.parse(text + decoder.decode())
    return record(body) ? body : reply(400)
  } catch {
    return reply(400)
  }
}

async function handle(request: Request, env: CloudBindings) {
  const { pathname, origin } = new URL(request.url)
  // 仮公開・本番の設定を取り違えた場合は、記録に触れない。
  const production = origin === 'https://shitteru-quest.kondate-home.workers.dev'
  if (production !== (env.SAVE_ENV === 'production')) return reply(403)
  const op = /^\/api\/cloud\/(create|read|write|delete)$/.exec(pathname)?.[1]
  if (!op) return reply(404)
  if (request.method !== 'POST') return reply(405)
  if (request.headers.get('Origin') !== origin) return reply(403)
  const token = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('Authorization') ?? '')?.[1]
  if (!token) return reply(401)
  if (
    request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json'
  )
    return reply(415)
  if (op === 'create') {
    const limit = await env.CREATE_LIMITER.limit({
      key: request.headers.get('CF-Connecting-IP') || 'unknown',
    })
    if (!limit.success) return reply(429)
  }
  const body = await readBody(request)
  if (body instanceof Response) return body
  const { payload, revision } = body
  const db = env.SAVES
  const id = await keyOf(origin, token)
  const count = Object.keys(body).length
  if (op === 'read') {
    if (count !== 0) return reply(400)
    await initialize(db)
    const row = await db
      .prepare('SELECT revision, payload FROM cloud_saves WHERE id = ?')
      .bind(id)
      .first()
    return row ? reply(200, { revision: row.revision, payload: row.payload }) : reply(404)
  }
  if (op === 'create') {
    if (count !== 1 || !validPayload(payload)) return reply(400)
    await initialize(db)
    const row = await db
      .prepare(
        'INSERT INTO cloud_saves (id, revision, payload) VALUES (?, 1, ?) ON CONFLICT(id) DO NOTHING RETURNING revision',
      )
      .bind(id, payload)
      .first()
    return row ? reply(200, { revision: row.revision }) : reply(409)
  }
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1)
    return reply(400)
  // 読んだ後の別端末からの更新を上書き・削除しないよう、版の確認と操作を同一文で行う。
  let statement: Statement
  if (op === 'write') {
    if (count !== 2 || !validPayload(payload)) return reply(400)
    statement = db
      .prepare(
        'UPDATE cloud_saves SET payload = ?, revision = revision + 1 WHERE id = ? AND revision = ? RETURNING revision',
      )
      .bind(payload, id, revision)
  } else {
    if (count !== 1) return reply(400)
    statement = db
      .prepare('DELETE FROM cloud_saves WHERE id = ? AND revision = ? RETURNING revision')
      .bind(id, revision)
  }
  await initialize(db)
  const changed = await statement.first()
  if (changed) return reply(200, { revision: changed.revision })
  const exists = await db.prepare('SELECT revision FROM cloud_saves WHERE id = ?').bind(id).first()
  return reply(exists ? 409 : 404)
}

export default {
  async fetch(request: Request, env: CloudBindings): Promise<Response> {
    try {
      return await handle(request, env)
    } catch {
      // 例外の詳細やヘッダー・本文をログにも応答にも残さない。
      return reply(503)
    }
  },
}
