// 復号と認証の後にだけ呼ぶ。端末にある記録の形式や、通信の上限とは別の展開上限。
const MAX_EXPANDED_BYTES = 3 * 1024 * 1024

export class CloudPayloadError extends Error {
  readonly reason: 'unsupported' | 'broken' | 'tooLarge'

  constructor(reason: CloudPayloadError['reason']) {
    super('バックアップを読み込めません')
    this.reason = reason
  }
}

export type CloudPayload = { text: string; compressed?: true }

function gzipReader(bytes: Uint8Array<ArrayBuffer>) {
  try {
    const gzip = new DecompressionStream('gzip')
    // 一度に全入力を渡すと、出力側で容量を調べる前に巨大な展開結果がキューに入る。
    let offset = 0
    const source = new ReadableStream<Uint8Array<ArrayBuffer>>({
      pull(controller) {
        const chunk = bytes.subarray(offset, offset + 1024)
        offset += chunk.length
        controller.enqueue(chunk)
        if (offset === bytes.length) controller.close()
      },
    })
    return source.pipeThrough(gzip).getReader()
  } catch {
    throw new CloudPayloadError('unsupported')
  }
}

export async function readCloudPayload(plain: ArrayBuffer): Promise<CloudPayload> {
  const bytes = new Uint8Array(plain)
  const decoder = new TextDecoder('utf-8', { fatal: true })
  try {
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return { text: decoder.decode(bytes) }
    const reader = gzipReader(bytes)
    let size = 0
    let text = ''
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.byteLength
        if (size > MAX_EXPANDED_BYTES) throw new CloudPayloadError('tooLarge')
        text += decoder.decode(value, { stream: true })
      }
      return { text: text + decoder.decode(), compressed: true }
    } finally {
      await reader.cancel().catch(() => undefined)
      reader.releaseLock()
    }
  } catch (error) {
    if (error instanceof CloudPayloadError) throw error
    throw new CloudPayloadError('broken')
  }
}
