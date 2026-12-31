// 端末の記録と別に連携情報を保存する。別タブの版を自分の更新の根拠にはしない。
import { z } from 'zod'
import type { Save } from '../data/saveSchema.ts'
import { CloudError, cloudCreate, cloudDelete, cloudWrite } from './cloudApi.ts'
import { canCompressCloud } from './cloudCompression.ts'

const schema = z.object({
  code: z.string(),
  revision: z.int().positive(),
  digest: z.string(),
  status: z.enum(['saved', 'pending', 'conflict', 'failed', 'missing', 'oversize']),
})
type Link = z.infer<typeof schema>
type Status = Link['status'] | 'unavailable' | 'off'
type Session = {
  id: string
  raw: string | null
  link: Link | null
  status: Status
  latest?: Save
  timer?: ReturnType<typeof setTimeout>
  sending?: Promise<void>
}
const sessions = new Map<string, Session>()
const listeners = new Set<() => void>()
const imports = new WeakMap<Save, Pick<Link, 'code' | 'revision'> | null | 'localRestore'>()
const prefix = 'shitteru-quest:cloud:v1:'
const key = (id: string) => prefix + id
const notify = () => {
  for (const fn of listeners) fn()
}
export function subscribeCloud(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function cloudStatus(id: string): Status {
  return sessions.get(id)?.status ?? 'off'
}
export function cloudCode(id: string) {
  return sessions.get(id)?.link?.code ?? null
}
export function stageCloudRestore(save: Save, code: string, revision: number) {
  imports.set(save, { code, revision })
}
export function stageFileImport(save: Save) {
  imports.set(save, null)
}

// 圧縮記録の端末限定復元は、旧連携の解除を確認できる場合だけ許可する。
export function stageLocalRestore(save: Save) {
  imports.set(save, 'localRestore')
}

function session(id: string, raw: string | null, link: Link | null, status: Status): Session {
  clearTimeout(sessions.get(id)?.timer)
  const s = { id, raw, link, status }
  sessions.set(id, s)
  notify()
  return s
}
function stop(s: Session, status: Status) {
  clearTimeout(s.timer)
  s.status = status
  notify()
}
function current(s: Session) {
  if (sessions.get(s.id) !== s || s.status === 'unavailable') return false
  try {
    if (localStorage.getItem(key(s.id)) === s.raw) return true
  } catch {
    stop(s, 'unavailable')
    return false
  }
  // 別タブでの解除や復元直後。新しいコードは取り込まない。
  session(s.id, s.raw, null, 'unavailable')
  return false
}
function saveLink(s: Session, link: Link) {
  if (!current(s)) return false
  try {
    const raw = JSON.stringify(link)
    localStorage.setItem(key(s.id), raw)
    s.raw = raw
    s.status = link.status
    s.link = link
    notify()
    return true
  } catch {
    stop(s, 'unavailable')
    return false
  }
}

// 検証後にキーの順序が変わっても同じ記録として扱う。
async function digest(save: Save) {
  const data = JSON.stringify(save, (_, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  )
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data))
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}
function failed(error: unknown): Link['status'] {
  if (error instanceof CloudError) {
    if (error.status === 409) return 'conflict'
    if (error.status === 404) return 'missing'
    if (error.status === 413) return 'oversize'
  }
  return 'failed'
}
function blocked(s: Session) {
  return s.status === 'unavailable' || s.status === 'missing' || s.status === 'conflict'
}
async function send(s: Session) {
  const link = s.link
  const save = s.latest
  if (!save || !link || blocked(s) || !current(s)) return
  let superseded = false
  const revision = await cloudWrite(link.code, link.revision, save, () => {
    if (
      !current(s) ||
      blocked(s) ||
      s.link?.revision !== link.revision ||
      s.link.code !== link.code
    )
      return false
    superseded = s.latest !== save
    return !superseded
  }).catch((error: unknown) => {
    // 送信の準備中により新しい保存が来た。新しい方を通常の待ち時間でまとめて送る。
    if (superseded) return null
    throw error
  })
  if (revision === null) return
  if (current(s) && s.link)
    saveLink(s, { ...s.link, revision, status: s.latest === save ? 'saved' : 'pending' })
}
async function flush(s: Session): Promise<void> {
  if (s.sending) return s.sending
  if (!s.link || blocked(s) || s.status === 'saved' || s.status === 'oversize' || !current(s))
    return
  clearTimeout(s.timer)
  s.sending = send(s)
    .catch((e: unknown) => {
      if (s.link) saveLink(s, { ...s.link, status: failed(e) })
    })
    .finally(() => {
      s.sending = undefined
      if (current(s) && s.status === 'pending') schedule(s)
    })
  return s.sending
}
function schedule(s: Session) {
  clearTimeout(s.timer)
  s.timer = setTimeout(() => void flush(s), 1200)
}
// 端末保存が成功した後だけ、送信待ちとして登録する。
async function queue(s: Session, save: Save) {
  if (!s.link || blocked(s) || !current(s)) return
  clearTimeout(s.timer)
  s.latest = save
  try {
    const hash = await digest(save)
    if (s.latest !== save || !s.link || blocked(s)) return
    if (s.status === 'oversize') {
      // 容量超過で止まった連携は端末側の最新状態だけを追い、明示的な再送を待つ。
      saveLink(s, { ...s.link, digest: hash })
    } else if (saveLink(s, { ...s.link, digest: hash, status: 'pending' })) schedule(s)
  } catch {
    stop(s, 'unavailable')
  }
}
export async function enableCloud(save: Save, code: string) {
  const s = sessions.get(save.id) ?? session(save.id, null, null, 'off')
  if (s.status !== 'off' || !current(s)) throw new CloudError()
  s.latest = undefined
  stop(s, 'pending')
  try {
    const hash = await digest(save)
    const revision = await cloudCreate(
      code,
      save,
      () => current(s) && s.status === 'pending' && !s.link && (!s.latest || s.latest === save),
    )
    if (!saveLink(s, { revision, code, digest: hash, status: 'saved' })) throw new CloudError()
    if (s.latest && s.latest !== save) await queue(s, s.latest)
  } catch (e) {
    if (current(s)) stop(s, 'off')
    throw e
  }
}
export async function retryCloud(save: Save) {
  const s = sessions.get(save.id)
  if (!s?.link || blocked(s) || !current(s)) throw new CloudError()
  if (s.status === 'oversize') {
    if (!canCompressCloud() || !s.latest || s.sending) throw new CloudError(413)
    const link = s.link
    const latest = s.latest
    const hash = await digest(save)
    if (
      s.latest !== latest ||
      s.link !== link ||
      hash !== link.digest ||
      !current(s) ||
      s.status !== 'oversize'
    )
      throw new CloudError()
    if (!saveLink(s, { ...link, status: 'pending' })) throw new CloudError()
  } else {
    await queue(s, save)
  }
  await flush(s)
}
export function disconnectCloud(id: string) {
  const s = sessions.get(id)
  if (s ? !current(s) : localStorage.getItem(key(id)) !== null) throw new CloudError()
  localStorage.removeItem(key(id))
  session(id, null, null, 'off')
}
export async function deleteCloud(id: string) {
  const s = sessions.get(id)
  if (!s?.link || s.sending || blocked(s) || !current(s)) throw new CloudError()
  clearTimeout(s.timer)
  const link = s.link
  try {
    await cloudDelete(link.code, link.revision)
    if (current(s)) disconnectCloud(id)
  } catch (e) {
    // 削除の通信失敗だけで容量超過の停止を解除すると、再接続時に自動で上書きしてしまう。
    const status = failed(e)
    if (s.link === link && !(link.status === 'oversize' && status === 'failed')) {
      saveLink(s, { ...link, status })
    }
    throw e
  }
}

// 取り込み確定前は WeakMap に保持するだけ。取り込み途中で閉じても以前の連携を再開させない。
export function prepareCloudWrite(save: Save) {
  const imported = imports.get(save)
  if (imported !== undefined) {
    // ファイル・コードのどちらも、連携情報を読めなければ端末だけに復元する。
    // 後から読み取りが回復しても、この取込を旧連携に送らない。
    const prior = sessions.get(save.id)
    let existing: string | null | undefined
    try {
      existing = localStorage.getItem(key(save.id))
    } catch {
      if (imported === 'localRestore') throw new CloudError()
      /* 通常のファイルと従来のコード復元は端末内だけで続ける */
    }
    if (existing === undefined) session(save.id, null, null, 'unavailable')
    else if (existing === null) session(save.id, null, null, 'off')
    else {
      if (!prior) throw new CloudError()
      disconnectCloud(save.id)
    }
  }
  const s = sessions.get(save.id)
  return async (): Promise<'localOnly' | undefined> => {
    if (!s || sessions.get(save.id) !== s) return imported ? 'localOnly' : undefined
    if (imported !== undefined) {
      imports.delete(save)
      if (imported && imported !== 'localRestore') {
        try {
          const hash = await digest(save)
          if (!saveLink(s, { ...imported, status: 'saved', digest: hash })) return 'localOnly'
          if (s.latest) await queue(s, s.latest)
        } catch {
          stop(s, 'unavailable')
          return 'localOnly'
        }
      }
      return
    }
    if (!s.link) {
      s.latest = save
      return
    }
    await queue(s, save)
  }
}

async function resume(save: Save) {
  const id = save.id
  let s: Session
  try {
    const raw = localStorage.getItem(key(id))
    const link = raw === null ? null : schema.parse(JSON.parse(raw))
    s = session(id, raw, link, link?.status ?? 'off')
  } catch {
    session(id, null, null, 'unavailable')
    return
  }
  if (!s.link || blocked(s)) return
  try {
    const hash = await digest(save)
    if (!current(s) || s.latest) return
    if (hash !== s.link.digest) {
      stop(s, 'conflict')
      return
    }
    s.latest = save
    if (s.status === 'pending' || s.status === 'failed') schedule(s)
  } catch {
    stop(s, 'unavailable')
  }
}

export function startCloud(players: readonly Save[], skippedIds: readonly string[] = []) {
  for (const s of sessions.values()) clearTimeout(s.timer)
  sessions.clear()
  // 読めない記録も連携情報だけ控え、上書き確認後に限って復元可能にする。送信はしない。
  // IndexedDB の行だけを失った場合も、残った連携が復元を妨げないようにする。
  const inactive = new Set(skippedIds)
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const name = localStorage.key(i)
      if (name?.startsWith(prefix)) inactive.add(name.slice(prefix.length))
    }
  } catch {
    /* ローカル専用の端末では一覧が取得できない場合がある */
  }
  for (const id of inactive) {
    try {
      session(id, localStorage.getItem(key(id)), null, 'off')
    } catch {
      session(id, null, null, 'unavailable')
    }
  }
  for (const save of players) void resume(save)
  const retry = () => {
    for (const s of sessions.values()) {
      if (s.latest && (s.status === 'pending' || s.status === 'failed')) void flush(s)
    }
  }
  const changed = () => {
    for (const s of sessions.values()) if (s.link) current(s)
  }
  window.addEventListener('online', retry)
  window.addEventListener('pagehide', retry)
  document.addEventListener('visibilitychange', retry)
  window.addEventListener('storage', changed)
  return () => {
    window.removeEventListener('online', retry)
    window.removeEventListener('pagehide', retry)
    document.removeEventListener('visibilitychange', retry)
    window.removeEventListener('storage', changed)
  }
}
