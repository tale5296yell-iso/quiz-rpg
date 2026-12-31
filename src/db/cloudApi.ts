// 復元コードと平文は端末内だけで扱う。保存の包み・復元後の検証はファイル移行と共通。
import { z } from 'zod'
import type { Save } from '../data/saveSchema.ts'
import { type CloudPayload, CloudPayloadError, readCloudPayload } from './cloudPayload.ts'
import { exportSave } from './exportImport.ts'

const MAX_BYTES = 512 * 1024
const IV_BYTES = 12
const TAG_BYTES = 16
const REQUEST_TIMEOUT_MS = 15_000
const encoder = new TextEncoder()
const replySchema = z.object({ revision: z.int().positive(), payload: z.string().optional() })

export class CloudError extends Error {
  readonly status: number

  // 通信失敗・応答不正など、HTTP のエラー応答がないときは 0。記録やコードは載せない。
  constructor(status = 0) {
    super('クラウドの操作に失敗しました')
    this.name = 'CloudError'
    this.status = status
  }
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function normalizeCode(raw: string): string {
  const code = raw.normalize('NFKC').replace(/[\s-]/g, '').toLowerCase()
  if (!/^[0-9a-f]{32}$/.test(code)) throw new CloudError(400)
  return code.replace(/.{4}(?=.)/g, '$&-')
}

export function newCloudCode(): string {
  return normalizeCode(hex(crypto.getRandomValues(new Uint8Array(16))))
}

// 用途ごとに異なる入力から導出する。ラベルとコードの表記は既存のバックアップを読むために固定。
function derive(code: string, purpose: 'token' | 'key') {
  return crypto.subtle.digest('SHA-256', encoder.encode(`iso-quest/cloud/v1/${purpose}/${code}`))
}

async function keyFor(code: string, usage: 'encrypt' | 'decrypt') {
  return crypto.subtle.importKey('raw', await derive(code, 'key'), 'AES-GCM', false, [usage])
}

async function encrypt(code: string, save: Save): Promise<string> {
  const file = exportSave(save, { exportedAt: Date.now(), dateLabel: '' })
  const bytes = encoder.encode(JSON.stringify(JSON.parse(file.text)))
  if (IV_BYTES + bytes.length + TAG_BYTES > MAX_BYTES) throw new CloudError(413)

  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const key = await keyFor(code, 'encrypt')
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)
  // 大きな配列を一度に関数の引数に展開しない。
  let binary = String.fromCharCode(...iv)
  for (const byte of new Uint8Array(encrypted)) binary += String.fromCharCode(byte)
  return btoa(binary)
}

async function decrypt(code: string, payload: string): Promise<CloudPayload> {
  if (payload.length > 4 * Math.ceil(MAX_BYTES / 3)) throw new CloudError(413)
  const binary = atob(payload)
  if (binary.length > MAX_BYTES) throw new CloudError(413)
  if (binary.length <= IV_BYTES + TAG_BYTES || btoa(binary) !== payload) throw new CloudError()
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  const iv = bytes.subarray(0, IV_BYTES)
  const key = await keyFor(code, 'decrypt')
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, bytes.subarray(IV_BYTES))
  return readCloudPayload(plain)
}

type Operation =
  | { op: 'create'; save: Save }
  | { op: 'write'; revision: number; save: Save }
  | { op: 'read' }
  | { op: 'delete'; revision: number }

async function request(raw: string, action: Operation) {
  const code = normalizeCode(raw)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const payload = 'save' in action ? await encrypt(code, action.save) : undefined
    const revision = 'revision' in action ? action.revision : undefined
    const token = hex(new Uint8Array(await derive(code, 'token')))
    const response = await fetch(`/api/cloud/${action.op}`, {
      method: 'POST',
      mode: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ revision, payload }),
      signal: controller.signal,
    })
    if (!response.ok) throw new CloudError(response.status)
    const reply = replySchema.parse(await response.json())
    if (action.op === 'create' && reply.revision !== 1) throw new CloudError()
    if (action.op === 'write' && reply.revision !== action.revision + 1) throw new CloudError()
    if (action.op === 'delete' && reply.revision !== action.revision) throw new CloudError()
    if (action.op === 'read') {
      if (!reply.payload) throw new CloudError()
      return { revision: reply.revision, data: await decrypt(code, reply.payload) }
    }
    return { revision: reply.revision }
  } catch (error) {
    throw error instanceof CloudError || error instanceof CloudPayloadError
      ? error
      : new CloudError()
  } finally {
    clearTimeout(timer)
  }
}

export async function cloudCreate(code: string, save: Save): Promise<number> {
  return (await request(code, { op: 'create', save })).revision
}

export async function cloudWrite(code: string, revision: number, save: Save): Promise<number> {
  return (await request(code, { op: 'write', revision, save })).revision
}

export async function cloudRead(code: string): Promise<CloudPayload & { revision: number }> {
  const { revision, data } = await request(code, { op: 'read' })
  if (data === undefined) throw new CloudError()
  return { revision, ...data }
}

export async function cloudDelete(code: string, revision: number): Promise<void> {
  await request(code, { op: 'delete', revision })
}
