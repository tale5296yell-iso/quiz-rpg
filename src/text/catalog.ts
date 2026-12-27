// 画面の文言の一覧（M3 の 2.12）。text.test.ts の検査と、pnpm export-text（ユーザーの確認用）に使う。
// 差し込みの見本は、いちばん長くなる値にする（行数の検査を最悪の長さで行うため）。

import { BATTLE, BOSS_SWEEP } from './battle.ts'
import { CLOUD_RESTORE } from './cloudRestore.ts'
import { CLOUD_SETTINGS } from './cloudSettings.ts'
import { BOSS_WHISTLE_LINE, CATCHPHRASE } from './companions.ts'
import type { TextEntry } from './entry.ts'
import { FIELD, FIELD_AREA, FIELD_SCENE } from './field.ts'
import { INSTALL } from './install.ts'
import {
  COMPANION_SKILL_TEXT,
  DIFFICULTY_TEXT,
  DISPLAY_TEXT,
  GENRE_TEXT,
  SPELL_TEXT,
} from './names.ts'
import { SKILL_BATTLE } from './partySkills.ts'
import { BOOK } from './quizBook.ts'
import {
  COMMON,
  COMPANIONS,
  CREATE,
  DEFEAT,
  DELETE,
  IMPORT,
  MAP,
  MAP_UPCOMING,
  OUTCOME,
  PWA,
  SELECT,
  SETTINGS,
  STAGE,
  STATUS,
  STORAGE,
  TITLE,
  TRAINING,
  WHISTLE,
  ZUKAN,
} from './screens.ts'
import { SPELL_HINT, TIPS, TUTORIAL } from './tips.ts'

/** 差し込みの目印ごとの見本の値（最悪の長さ） */
export const PLACEHOLDER_SAMPLES: Readonly<Record<string, string>> = {
  /** プレイヤーの名前（8文字まで。D8） */
  name: 'ああああああああ',
  /** モンスターの名前（ぬしの7文字まで。BALANCE.contentLimits.bossName） */
  monster: 'アイウエオカキ',
  /** こうたい で出ていった子・来た子の名前（M26。モンスターの名前と同じ長さ） */
  out: 'アイウエオカキ',
  in: 'アイウエオカキ',
  /** みとおし で当たる子の名前（M28。モンスターの名前と同じ長さ） */
  target: 'アイウエオカキ',
  /** みとおし の1匹が受ける量の幅（ためた後の強い攻撃・かばう で全体攻撃を受けるときの大きい数） */
  low: '999',
  high: '999',
  /** みとおし の「つよい 」（ためた後の強い攻撃のときだけ） */
  strong: 'つよい ',
  /** 仲間の スキルの名前（M19。いちばん長い「けいけんアップ」の7文字） */
  skill: 'アイウエオカキ',
  /** 進化した スキルの名前（M20 の K9。いちばん長い「おおいなる ちえのおしえ」の 5＋6文字） */
  newSkill: 'アイウエオ アイウエオカ',
  /** 仲よしで短くなる クールタイム（正解の数） */
  from: '9',
  to: '9',
  /** 顔ぶれの上限（PARTY_SIZE_MAX） */
  max: '3',
  area: 'はじまりの{森|もり}',
  /** ステージの名前（areas.json のいちばん長いもの） */
  stage: '{水|みず}の {上|うえ}の {桟橋|さんばし}',
  genre: '{乗|の}り{物|もの}・しくみ',
  spell: SPELL_TEXT.attakasupu.name.text,
  /** 選択肢（12文字まで。BALANCE.contentLimits.choice） */
  choice: 'あいうえおかきくけこさし',
  /** ★の数（ミッション「★<s> 以上に…」） */
  s: '5',
  damage: '30',
  was: '59.71',
  rate: '64.00',
  exp: '30',
  hp: '99',
  maxHp: '99',
  mp: '99',
  level: '10',
  n: '99',
  met: '100',
  total: '100',
  /** 取った数（王冠など。M14） */
  got: '100',
  known: '100',
  /** 保存した日時（年/月/日 時:分） */
  date: '2026/12/31 23:59',
  /** ひのたま の強さ（hinotamaBoost） */
  boost: 'ダメージ +99',
}

export type CatalogItem = { readonly key: string; readonly entry: TextEntry }

function group(prefix: string, record: Readonly<Record<string, TextEntry>>): CatalogItem[] {
  return Object.entries(record).map(([key, entry]) => ({ key: `${prefix}.${key}`, entry }))
}

function nested<K extends string>(
  prefix: string,
  record: Readonly<Record<K, Readonly<Record<string, TextEntry>>>>,
): CatalogItem[] {
  return Object.entries<Readonly<Record<string, TextEntry>>>(record).flatMap(([id, fields]) =>
    group(`${prefix}.${id}`, fields),
  )
}

function definedOnly(
  record: Readonly<Partial<Record<string, TextEntry>>>,
): Record<string, TextEntry> {
  const out: Record<string, TextEntry> = {}
  for (const [key, entry] of Object.entries(record)) {
    if (entry !== undefined) out[key] = entry
  }
  return out
}

/** すべての文言（大人向けの admin.ts と、開発用の src/dev は含めない） */
export const TEXT_CATALOG: readonly CatalogItem[] = [
  ...group('common', COMMON),
  ...group('title', TITLE),
  ...group('select', SELECT),
  ...group('create', CREATE),
  ...group('map', MAP),
  ...group('stage', STAGE),
  ...group('outcome', OUTCOME),
  ...group('defeat', DEFEAT),
  ...group('mapUpcoming', MAP_UPCOMING),
  ...group('status', STATUS),
  ...group('zukan', ZUKAN),
  ...group('quizBook', BOOK),
  ...group('whistle', WHISTLE),
  ...group('training', TRAINING),
  ...group('companions', COMPANIONS),
  ...group('field', FIELD),
  ...nested('fieldArea', FIELD_AREA),
  ...nested('fieldScene', FIELD_SCENE),
  ...group('settings', SETTINGS),
  ...group('install', INSTALL),
  ...group('cloudRestore', CLOUD_RESTORE),
  ...group('cloudSettings', CLOUD_SETTINGS),
  ...group('storage', STORAGE),
  ...group('import', IMPORT),
  ...group('delete', DELETE),
  ...group('pwa', PWA),
  ...group('battle', BATTLE),
  ...nested('bossSweep', BOSS_SWEEP),
  ...group('catchphrase', CATCHPHRASE),
  ...nested('bossWhistle', BOSS_WHISTLE_LINE),
  ...group('tutorial', TUTORIAL),
  ...group('tips', TIPS),
  ...group('spellHint', definedOnly(SPELL_HINT)),
  ...Object.entries(GENRE_TEXT).map(([id, v]) => ({ key: `genre.${id}`, entry: v.name })),
  ...nested('difficulty', DIFFICULTY_TEXT),
  ...nested('display', DISPLAY_TEXT),
  ...nested('spell', SPELL_TEXT),
  ...Object.entries(COMPANION_SKILL_TEXT).flatMap(([id, v]) => [
    { key: `companionSkill.${id}.name`, entry: v.name },
    { key: `companionSkill.${id}.evolvedName`, entry: v.evolvedName },
    { key: `companionSkill.${id}.note`, entry: v.note },
    ...Object.entries(v.tierNotes ?? {}).flatMap(([tier, entry]) =>
      entry === undefined ? [] : [{ key: `companionSkill.${id}.tierNote${tier}`, entry }],
    ),
    ...Object.entries(v.evolvedNameByTier ?? {}).flatMap(([tier, entry]) =>
      entry === undefined ? [] : [{ key: `companionSkill.${id}.evolvedName${tier}`, entry }],
    ),
  ]),
  ...group('skillBattle', SKILL_BATTLE),
]
