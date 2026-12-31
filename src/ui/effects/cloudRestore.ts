import { CloudError, cloudRead, normalizeCode } from '../../db/cloudApi.ts'
import { canCompressCloud } from '../../db/cloudCompression.ts'
import { CloudPayloadError } from '../../db/cloudPayload.ts'
import { parseImportText } from '../../db/exportImport.ts'
import type { GameContext } from '../../game/context.ts'
import { highestCompanionLevel } from '../../game/party.ts'
import type { ImportOutcome } from '../state/appState.ts'

export type RestorePreview =
  | {
      readonly kind: 'error'
      readonly reason: 'invalid' | 'missing' | 'failed' | 'newer' | CloudPayloadError['reason']
    }
  | ({
      readonly kind: 'preview'
      readonly level: number
      readonly outcome: Extract<ImportOutcome, { ok: true }>
    } & (
      | { readonly localOnly: true }
      | { readonly localOnly?: false; readonly code: string; readonly revision: number }
    ))

// 読み込みだけでは取り込まない。取り消した窓に後から応答が届いても、記録や連携は変えない。
export async function previewRestore(
  raw: string,
  ctx: GameContext,
  read = cloudRead,
): Promise<RestorePreview> {
  let code: string
  try {
    code = normalizeCode(raw)
  } catch {
    return { kind: 'error', reason: 'invalid' }
  }
  try {
    const { text, revision, compressed } = await read(code)
    const result = parseImportText(text, ctx)
    if (!result.ok) return { kind: 'error', reason: result.reason === 'newer' ? 'newer' : 'broken' }
    return {
      kind: 'preview',
      // 圧縮送信に対応しない端末は、復元後に自動保存を始めない。
      ...(compressed && !canCompressCloud() ? { localOnly: true as const } : { code, revision }),
      level: highestCompanionLevel(result.save, ctx.balance) ?? 1,
      outcome: { ok: true, save: result.save, runDropped: result.repairs.includes('runDropped') },
    }
  } catch (error) {
    if (error instanceof CloudPayloadError) return { kind: 'error', reason: error.reason }
    if (error instanceof CloudError && error.status === 413)
      return { kind: 'error', reason: 'tooLarge' }
    return {
      kind: 'error',
      reason: error instanceof CloudError && error.status === 404 ? 'missing' : 'failed',
    }
  }
}
