// sim 専用の仮のエリア2・3（M15 の D9）。本番のコンテンツ（src/data）にも fixtures にも置かない。
// prompts-v0.3 の 3・4章の並び（ザコ9種＋ボス、ステージ5つ）に、仮の値を付ける。
// レベルでは攻撃力が上がらないので、問題数はほぼ「ザコとボスの HP の合計」に比例する。
// 本物のデータ（M16・M17 で areas.json に入る）があれば、同じ order の仮のエリアは足さない。
// ここの値は「M16・M17 の出発点の目安」（design.md 7.2）。確定は M16・M17 の sim で行う。
// M15 の sim（200回で数回）で仮決めした：計画の案（エリア2 のザコの攻撃力 2〜3・ボス 20/4、エリア3 のザコ 2〜4・ボス 24/5）では、
// 低学年がザコに負ける回数（2.4・4.3）とエリア3 の長さが目安を外れた。ザコの攻撃力を1下げ（最低2）、ボスの攻撃力を1下げ、
// エリア3 のボスの HP を 24 → 22 にした。

import type { Area, Content, Monster } from '../../src/data/schema.ts'
import type { GenreId } from '../../src/game/types.ts'

type Spec = {
  readonly id: string
  readonly order: number
  readonly name: string
  readonly theme: GenreId
  /** ザコ9種の［HP, 攻撃力, 弱点］（弱いものから） */
  readonly zako: readonly (readonly [number, number, GenreId])[]
  /** ステージごとのザコの数 */
  readonly stageZako: readonly number[]
  readonly boss: { readonly hp: number; readonly attack: number; readonly exp: number }
  readonly bossWeakness: GenreId
}

/** 仮のエリア（エリア2：どうくつ、エリア3：いせき）。ID は地図の入り口の名前にそろえる */
export const SIM_AREA_SPECS: readonly Spec[] = [
  {
    id: 'cave',
    order: 2,
    name: 'しむの どうくつ',
    theme: 'norimono',
    zako: [
      [5, 2, 'norimono'],
      [6, 2, 'chiri'],
      [6, 2, 'norimono'],
      [7, 2, 'rika'],
      [7, 2, 'kotoba'],
      [8, 2, 'sansu'],
      [8, 2, 'eigo'],
      [9, 2, 'sports'],
      [10, 2, 'tabemono'],
    ],
    stageZako: [2, 3, 3, 4, 4],
    boss: { hp: 20, attack: 3, exp: 50 },
    bossWeakness: 'geijutsu',
  },
  {
    id: 'ruins',
    order: 3,
    name: 'しむの いせき',
    theme: 'rekishi',
    zako: [
      [7, 2, 'rekishi'],
      [8, 2, 'geijutsu'],
      [8, 2, 'rekishi'],
      [9, 2, 'nazonazo'],
      [9, 2, 'chiri'],
      [10, 2, 'kotoba'],
      [10, 3, 'sansu'],
      [11, 2, 'ikimono'],
      [12, 3, 'eigo'],
    ],
    stageZako: [3, 3, 3, 4, 4],
    boss: { hp: 22, attack: 4, exp: 70 },
    bossWeakness: 'sports',
  },
]

/** ステージごとに出るザコ（弱いものから少しずつずらす。森の並びと同じ考え方） */
const STAGE_WINDOWS: readonly (readonly number[])[] = [
  [0, 1, 2],
  [1, 2, 3, 4],
  [3, 4, 5, 6],
  [5, 6, 7, 8],
  [6, 7, 8, 5],
]

const MISSIONS: Area['stages'][number]['missions'] = [
  { kind: 'noMiss' },
  { kind: 'quick', questions: 20 },
  { kind: 'combo', combo: 3 },
]

function build(spec: Spec): { area: Area; monsters: Monster[] } {
  const zako = spec.zako.map(
    ([hp, attack, weakness], i): Monster => ({
      id: `sim${i + 1}-${spec.id}`,
      baseId: `sim${i + 1}`,
      name: `シム${i + 1}`,
      look: 'cute',
      hp,
      attack,
      exp: hp + attack,
      weakness,
      art: { emoji: '👾' },
      description: 'しむの モンスター',
    }),
  )
  const boss: Monster = {
    id: `simboss-${spec.id}`,
    baseId: 'simboss',
    name: 'シムボス',
    look: 'cool',
    hp: spec.boss.hp,
    attack: spec.boss.attack,
    exp: spec.boss.exp,
    weakness: spec.bossWeakness,
    art: { emoji: '👹' },
    description: 'しむの ボス',
    charge: true,
  }
  const area: Area = {
    id: spec.id,
    order: spec.order,
    name: spec.name,
    theme: [spec.theme],
    stages: spec.stageZako.map((zakoCount, i) => ({
      zakoCount,
      monsterIds: (STAGE_WINDOWS[i] ?? []).flatMap((k) => {
        const m = zako[k]
        return m === undefined ? [] : [m.id]
      }),
      missions: MISSIONS,
    })),
    bossId: boss.id,
  }
  return { area, monsters: [...zako, boss] }
}

/** 本番のコンテンツに、まだない order の仮のエリアを足す */
export function withSimAreas(base: Content): Content {
  const orders = new Set(base.areas.map((a) => a.order))
  const added = SIM_AREA_SPECS.filter((s) => !orders.has(s.order)).map(build)
  if (added.length === 0) return base
  return {
    ...base,
    areas: [...base.areas, ...added.map((a) => a.area)],
    monsters: [...base.monsters, ...added.flatMap((a) => a.monsters)],
  }
}

/** ためる攻撃を外したコンテンツ（参考の行「ためる攻撃なし」。重さを比べる） */
export function withoutCharge(content: Content): Content {
  return {
    ...content,
    monsters: content.monsters.map((m) => {
      if (m.charge === undefined) return m
      const { charge: _c, ...rest } = m
      return rest
    }),
  }
}
