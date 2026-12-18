// pnpm sim の「途中から遊ぶ」ためのとっておき（M27。いその依頼 2026-12-18：sim の時間を削る）。
// エリアをつないで遊ぶ sim は、奥のエリアを測るたびに森から遊び直していた（エリア8なら7エリア分）。
// そこで、集計する最初のエリアに「着いたときの save」を1回ごとにディスクにとっておき、次からはそこから遊ぶ。
//
// とっておいた物を使ってよいのは、着くまでの遊び方が同じになるときだけ。鍵（ハッシュ）に次を入れる：
//   - 着くまでのエリアの定義と、その中に出てくるモンスター（集計するエリアから先の値を変えても、鍵は変わらない）
//   - 問題の全部、BALANCE（シナリオの差し替えを含む）、シナリオ（方針・難易度・顔ぶれ）、シード、打ち切りの問題数
//   - ゲームのロジックと sim のコード（src/game・src/data・scripts/lib の sim-*.ts の中身）
// どれかが変われば鍵が変わり、そのシナリオは森から遊び直す（古い物は使わない）。
// 置き場所は node_modules/.cache（git に入らない）。--fresh で使わずに遊ぶ。

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { Save } from '../../src/data/saveSchema.ts'
import type { GameContext } from '../../src/game/context.ts'

/** とっておく物の形を変えたら上げる（前の物を読まない） */
const CACHE_FORMAT = 1

/** 1つのシナリオの、回ごとの「着いたときの save」（着かなかった回は null） */
export type ArrivalCache = {
  /** 鍵の材料から、シナリオごとの棚を開く */
  shelf(parts: unknown): ArrivalShelf
  /** 書き足した棚をディスクに書く */
  flush(): void
}

export type ArrivalShelf = {
  /** undefined＝とっていない、null＝着かなかった（前のエリアで打ち切り） */
  get(run: number): Save | null | undefined
  set(run: number, save: Save | null): void
}

export function hashOf(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

/** ゲームのロジックと sim のコードの中身のハッシュ（テストのファイルは除く） */
function codeHash(root: string): string {
  const files: string[] = []
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith('.ts') && !e.name.endsWith('.test.ts')) files.push(p)
    }
  }
  walk(join(root, 'src/game'))
  walk(join(root, 'src/data'))
  for (const e of readdirSync(join(root, 'scripts/lib'))) {
    if (e.startsWith('sim-') && e.endsWith('.ts') && !e.endsWith('.test.ts'))
      files.push(join(root, 'scripts/lib', e))
  }
  const h = createHash('sha256')
  for (const f of files.sort()) h.update(f.slice(root.length)).update(readFileSync(f))
  return h.digest('hex')
}

const questionsHash = new WeakMap<GameContext, string>()

/**
 * 着くまでの遊び方を決めるコンテンツの鍵：着くまでのエリアの定義・そこに出てくるモンスター・問題の全部・BALANCE。
 * モンスターは、着くまでのエリアの JSON に ID が出てくるものだけ（集計するエリアのモンスターの値を変えても鍵は同じ）
 */
export function prefixContentKey(ctx: GameContext, before: readonly string[]): unknown {
  const areas = before.map((id) => ctx.index.areaById.get(id) ?? null)
  const text = JSON.stringify(areas)
  const monsters = ctx.content.monsters.filter((m) => text.includes(`"${m.id}"`))
  let q = questionsHash.get(ctx)
  if (q === undefined) {
    q = hashOf(ctx.content.questions)
    questionsHash.set(ctx, q)
  }
  return { areas, monsters, questions: q, balance: ctx.balance }
}

/** メモリだけの とっておき（テスト用。ディスクに書かない。JSON を通すのはディスクと同じ） */
export function memoryArrivalCache(): ArrivalCache {
  const shelves = new Map<string, Map<number, Save | null>>()
  return {
    shelf(parts) {
      const key = hashOf(parts)
      const runs = shelves.get(key) ?? new Map<number, Save | null>()
      shelves.set(key, runs)
      // ディスクと同じく JSON を通す（undefined の欄が消えても同じ結果になることを、テストで確かめるため）
      return {
        get: (i) => runs.get(i),
        set: (i, s) =>
          void runs.set(i, s === null ? null : (JSON.parse(JSON.stringify(s)) as Save)),
      }
    },
    flush() {},
  }
}

/** ディスクの とっておき（root はリポジトリの根。置き場所は node_modules/.cache/quiz-rpg-sim） */
export function diskArrivalCache(root: string): ArrivalCache {
  const dir = resolve(root, 'node_modules/.cache/quiz-rpg-sim')
  const code = codeHash(root)
  const open = new Map<string, { runs: Map<number, Save | null>; dirty: boolean }>()
  const fileOf = (key: string) => join(dir, `${key}.json.gz`)
  return {
    shelf(parts) {
      const key = hashOf({ format: CACHE_FORMAT, code, parts })
      let entry = open.get(key)
      if (entry === undefined) {
        const runs = new Map<number, Save | null>()
        const file = fileOf(key)
        if (existsSync(file)) {
          try {
            const data: unknown = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'))
            if (Array.isArray(data))
              for (const pair of data)
                if (Array.isArray(pair) && typeof pair[0] === 'number')
                  // 書いたのは この関数だけ（Save を JSON にした物）なので、形は確かめない
                  runs.set(pair[0], pair[1] as Save | null)
          } catch {
            // 壊れていたら使わない（遊び直して書き直す）
          }
        }
        entry = { runs, dirty: false }
        open.set(key, entry)
      }
      const e = entry
      return {
        get: (i) => e.runs.get(i),
        set: (i, s) => {
          e.runs.set(i, s)
          e.dirty = true
        },
      }
    },
    flush() {
      for (const [key, e] of open) {
        if (!e.dirty) continue
        mkdirSync(dir, { recursive: true })
        writeFileSync(fileOf(key), gzipSync(JSON.stringify([...e.runs.entries()])))
        e.dirty = false
      }
    },
  }
}
