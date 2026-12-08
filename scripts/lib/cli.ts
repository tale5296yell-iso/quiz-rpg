// scripts の CLI で共通に使うもの。

import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * そのファイルが直接実行されたかどうか（テストから import したときは false）。
 * ジャンクションやシンボリックリンク経由で開いても一致するよう、両方を実体のパスにそろえて比べる。
 */
export function isDirectRun(moduleUrl: string): boolean {
  const entry = process.argv[1]
  if (entry === undefined) return false
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(moduleUrl))
  } catch {
    return false
  }
}

export type ParsedArgs = {
  readonly positional: readonly string[]
  /** 値を取るオプション（--date 20261208 など） */
  readonly values: ReadonlyMap<string, string>
  /** 値を取らないオプション（--dry-run など） */
  readonly flags: ReadonlySet<string>
}

/**
 * 引数を分ける。valueOptions に挙げた名前だけが、次の引数を値として取る。
 * 知らないオプションや、値のないオプションはエラーにする（打ち間違いで本番のデータを書かないように）。
 */
export function parseArgs(
  argv: readonly string[],
  spec: {
    readonly valueOptions: readonly string[]
    readonly flagOptions: readonly string[]
    /** 何回でも指定できる値のオプション（カンマでつないで1つの値にする） */
    readonly repeatable?: readonly string[]
  },
): { ok: true; args: ParsedArgs } | { ok: false; error: string } {
  const positional: string[] = []
  const values = new Map<string, string>()
  const flags = new Set<string>()
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === undefined) continue
    if (!arg.startsWith('--')) {
      positional.push(arg)
      continue
    }
    const name = arg.slice(2)
    if (spec.flagOptions.includes(name)) {
      flags.add(name)
    } else if (spec.valueOptions.includes(name)) {
      const value = argv[i + 1]
      if (value === undefined || value.startsWith('--')) {
        return { ok: false, error: `--${name} には値が必要です` }
      }
      const prev = values.get(name)
      values.set(
        name,
        prev !== undefined && spec.repeatable?.includes(name) === true ? `${prev},${value}` : value,
      )
      i += 1
    } else {
      return { ok: false, error: `知らないオプションです: ${arg}` }
    }
  }
  return { ok: true, args: { positional, values, flags } }
}
