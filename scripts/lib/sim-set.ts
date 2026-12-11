// pnpm sim --set：BALANCE の一部を差し替えて回す（M7 の D11。M19 の D13 で いそ の スキル・難易度の倍率・HP の型に替えた）。
// 受け付けるパスは表に決めたものだけ。パスごとに型付きで読み、新しい Balance を組み立てる（キャストしない）。

import type { Balance } from '../../src/game/balance.ts'

type Setter = (balance: Balance, raw: string) => Balance | string

function withInt(raw: string, min: number, make: (v: number) => Balance): Balance | string {
  const n = Number(raw)
  return Number.isInteger(n) && n >= min ? make(n) : `${min} 以上の整数にします: ${raw}`
}

function withPositive(raw: string, make: (v: number) => Balance): Balance | string {
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? make(n) : `0 より大きい数にします: ${raw}`
}

function withRate(raw: string, make: (v: number) => Balance): Balance | string {
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 && n <= 1 ? make(n) : `0 より大きく 1 以下の数にします: ${raw}`
}

const SETTERS: Readonly<Record<string, Setter>> = {
  'spells.iyashi.cooldown': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      spells: { ...b.spells, iyashi: { ...b.spells.iyashi, cooldown: v } },
    })),
  'spells.miyaburu.cooldown': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      spells: { ...b.spells, miyaburu: { ...b.spells.miyaburu, cooldown: v } },
    })),
  'spells.mamorinotate.cooldown': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      spells: { ...b.spells, mamorinotate: { ...b.spells.mamorinotate, cooldown: v } },
    })),
  'spells.futatsukeshi.cooldown': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      spells: { ...b.spells, futatsukeshi: { ...b.spells.futatsukeshi, cooldown: v } },
    })),
  'spells.yobinaoshi.cooldown': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      spells: { ...b.spells, yobinaoshi: { ...b.spells.yobinaoshi, cooldown: v } },
    })),
  'spells.iyashi.healRate': (b, raw) =>
    withRate(raw, (v) => ({
      ...b,
      spells: { ...b.spells, iyashi: { ...b.spells.iyashi, healRate: v } },
    })),
  'bossSweep.every': (b, raw) =>
    withInt(raw, 1, (v) => ({ ...b, bossSweep: { ...b.bossSweep, every: v } })),
  'bossSweep.multiplier': (b, raw) =>
    withPositive(raw, (v) => ({ ...b, bossSweep: { ...b.bossSweep, multiplier: v } })),
  'enemyScale.normal.hp': (b, raw) =>
    withPositive(raw, (v) => ({
      ...b,
      enemyScale: { ...b.enemyScale, normal: { ...b.enemyScale.normal, hp: v } },
    })),
  'enemyScale.normal.attack': (b, raw) =>
    withPositive(raw, (v) => ({
      ...b,
      enemyScale: { ...b.enemyScale, normal: { ...b.enemyScale.normal, attack: v } },
    })),
  'enemyScale.challenge.hp': (b, raw) =>
    withPositive(raw, (v) => ({
      ...b,
      enemyScale: { ...b.enemyScale, challenge: { ...b.enemyScale.challenge, hp: v } },
    })),
  'enemyScale.challenge.attack': (b, raw) =>
    withPositive(raw, (v) => ({
      ...b,
      enemyScale: { ...b.enemyScale, challenge: { ...b.enemyScale.challenge, attack: v } },
    })),
  'party.hpTypes.sturdy.base': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      party: {
        ...b.party,
        hpTypes: { ...b.party.hpTypes, sturdy: { ...b.party.hpTypes.sturdy, base: v } },
      },
    })),
  'party.hpTypes.sturdy.perLevel': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      party: {
        ...b.party,
        hpTypes: { ...b.party.hpTypes, sturdy: { ...b.party.hpTypes.sturdy, perLevel: v } },
      },
    })),
  'party.hpTypes.normal.base': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      party: {
        ...b.party,
        hpTypes: { ...b.party.hpTypes, normal: { ...b.party.hpTypes.normal, base: v } },
      },
    })),
  'party.hpTypes.normal.perLevel': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      party: {
        ...b.party,
        hpTypes: { ...b.party.hpTypes, normal: { ...b.party.hpTypes.normal, perLevel: v } },
      },
    })),
  'party.hpTypes.frail.base': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      party: {
        ...b.party,
        hpTypes: { ...b.party.hpTypes, frail: { ...b.party.hpTypes.frail, base: v } },
      },
    })),
  'party.hpTypes.frail.perLevel': (b, raw) =>
    withInt(raw, 1, (v) => ({
      ...b,
      party: {
        ...b.party,
        hpTypes: { ...b.party.hpTypes, frail: { ...b.party.hpTypes.frail, perLevel: v } },
      },
    })),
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
