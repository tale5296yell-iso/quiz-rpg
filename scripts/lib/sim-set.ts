// pnpm sim --set：BALANCE の一部を差し替えて回す（ひのたま の候補を比べる。M7 の D11）。
// 受け付けるパスは表に決めたものだけ。パスごとに型付きで読み、新しい Balance を組み立てる（キャストしない）。

import type { Balance } from '../../src/game/balance.ts'

type Setter = (balance: Balance, raw: string) => Balance | string

function int(raw: string, min: number): number | string {
  const n = Number(raw)
  return Number.isInteger(n) && n >= min ? n : `${min} 以上の整数にします: ${raw}`
}

const SETTERS: Readonly<Record<string, Setter>> = {
  'spells.hinotama.learnLevel': (b, raw) => {
    const v = int(raw, 1)
    if (typeof v === 'string') return v
    return { ...b, spells: { ...b.spells, hinotama: { ...b.spells.hinotama, learnLevel: v } } }
  },
  'spells.hinotama.mpCost': (b, raw) => {
    const v = int(raw, 1)
    if (typeof v === 'string') return v
    return { ...b, spells: { ...b.spells, hinotama: { ...b.spells.hinotama, mpCost: v } } }
  },
  'spells.hinotama.effect': (b, raw) => {
    if (raw !== 'plus' && raw !== 'double') return `plus か double にします: ${raw}`
    return { ...b, spells: { ...b.spells, hinotama: { ...b.spells.hinotama, effect: raw } } }
  },
  'special.gaugeMax': (b, raw) => {
    const v = int(raw, 1)
    if (typeof v === 'string') return v
    return { ...b, special: { ...b.special, gaugeMax: v } }
  },
}

export const SETTABLE_PATHS: readonly string[] = Object.keys(SETTERS)

/**
 * 「パス=値,パス=値」を当てる。表にないパス・型の合わない値はエラー。
 * 当てた順は書いた順（BALANCE → --set の順。シナリオごとの差し替えはこの後）
 */
export function applySets(
  balance: Balance,
  text: string,
): { ok: true; balance: Balance; applied: string[] } | { ok: false; error: string } {
  let current = balance
  const applied: string[] = []
  for (const part of text
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p !== '')) {
    const eq = part.indexOf('=')
    if (eq < 0) return { ok: false, error: `--set は パス=値 の形にします: ${part}` }
    const path = part.slice(0, eq)
    const raw = part.slice(eq + 1)
    const setter = SETTERS[path]
    if (setter === undefined) {
      return {
        ok: false,
        error: `--set で変えられないパスです: ${path}（${SETTABLE_PATHS.join('、')}）`,
      }
    }
    const next = setter(current, raw)
    if (typeof next === 'string') return { ok: false, error: `--set ${path}：${next}` }
    current = next
    applied.push(`${path}=${raw}`)
  }
  return { ok: true, balance: current, applied }
}
