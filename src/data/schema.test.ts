import { describe, expect, it } from 'vitest'
import {
  AreaSchema,
  DraftQuestionSchema,
  LedgerSchema,
  MonsterSchema,
  QuestionSchema,
} from './schema.ts'

const question = {
  id: 'ikimono-0001',
  genre: 'ikimono',
  stars: 1,
  text: 'クモの あしは なんぼん？',
  correct: '8ほん',
  wrong: ['6ほん', '4ほん', '10ぽん'],
  explanation: 'クモは こんちゅうでは ないよ。',
}

const monster = {
  id: 'kinokon-forest',
  baseId: 'kinokon',
  name: 'キノコン',
  look: 'cute',
  hp: 4,
  attack: 1,
  exp: 5,
  weakness: 'ikimono',
  art: { kind: 'emoji', emoji: '🍄' },
  description: 'もりに いる。',
}

const area = {
  id: 'forest',
  order: 1,
  name: 'はじまりの{森|もり}',
  theme: ['ikimono'],
  stageCount: 4,
  monsterIds: ['kinokon-forest'],
  bossId: 'kumagon-forest',
  tutorialMonsterId: 'kinokon-forest',
}

describe('QuestionSchema', () => {
  it('正しい問題を受け付ける。wrong は3つ組の型になる', () => {
    const parsed = QuestionSchema.parse({ ...question, flags: ['allowBareKanji'] })
    const wrong: readonly [string, string, string] = parsed.wrong
    expect(wrong).toHaveLength(3)
  })

  it('ID は任意の文字列でよい（さんすうの生成問題や保存データでも使うため）', () => {
    expect(QuestionSchema.safeParse({ ...question, id: 'sansu-gen-1' }).success).toBe(true)
    expect(QuestionSchema.safeParse({ ...question, id: '' }).success).toBe(false)
  })

  it.each([
    ['★が範囲外', { stars: 6 }],
    ['★が文字列', { stars: '1' }],
    ['ジャンルが一覧にない', { genre: 'anime' }],
    ['まちがいが2つ', { wrong: ['a', 'b'] }],
    ['まちがいが4つ', { wrong: ['a', 'b', 'c', 'd'] }],
    ['空の問題文', { text: '' }],
    ['知らないフラグ', { flags: ['noRuby'] }],
    ['フラグの重複', { flags: ['allowBareKanji', 'allowBareKanji'] }],
    ['未知のキー（書き間違い）', { wrongs: ['a', 'b', 'c'] }],
  ])('%s はエラー', (_label, patch) => {
    expect(QuestionSchema.safeParse({ ...question, ...patch }).success).toBe(false)
  })
})

describe('DraftQuestionSchema', () => {
  const { id: _id, ...body } = question

  it('draftId と warn を持つ', () => {
    const draft = { ...body, draftId: 'draft-ikimono-001', warn: 'じしんが ない' }
    expect(DraftQuestionSchema.safeParse(draft).success).toBe(true)
  })

  it('draftId は draft- で始める。id は持たない', () => {
    expect(DraftQuestionSchema.safeParse({ ...body, draftId: 'ikimono-001' }).success).toBe(false)
    expect(DraftQuestionSchema.safeParse({ ...question, draftId: 'draft-a' }).success).toBe(false)
  })
})

describe('MonsterSchema', () => {
  it('正しいモンスターを受け付ける', () => {
    expect(MonsterSchema.safeParse(monster).success).toBe(true)
  })

  it.each([
    ['HP が0', { hp: 0 }],
    ['攻撃力が小数', { attack: 1.5 }],
    ['ID に大文字', { id: 'Kinokon' }],
    ['見た目が一覧にない', { look: 'scary' }],
    ['絵が SVG（v0.1 では受け付けない）', { art: { kind: 'svg', palette: 'a', parts: [] } }],
    ['色相が範囲外', { art: { kind: 'emoji', emoji: '🍄', hue: 360 } }],
  ])('%s はエラー', (_label, patch) => {
    expect(MonsterSchema.safeParse({ ...monster, ...patch }).success).toBe(false)
  })
})

describe('AreaSchema', () => {
  it('チュートリアルのザコの指定（tutorialMonsterId）を持てる', () => {
    expect(AreaSchema.parse(area).tutorialMonsterId).toBe('kinokon-forest')
  })

  it.each([
    ['テーマが空', { theme: [] }],
    ['ザコが空', { monsterIds: [] }],
    ['ザコの重複', { monsterIds: ['a', 'a'] }],
    ['order が0', { order: 0 }],
    ['未知のキー', { boss: 'x' }],
  ])('%s はエラー', (_label, patch) => {
    expect(AreaSchema.safeParse({ ...area, ...patch }).success).toBe(false)
  })
})

describe('LedgerSchema', () => {
  it('取り込み台帳の形', () => {
    const ledger = {
      'draft-a': { status: 'OK', id: 'ikimono-0001', tsv: 'ikimono-20261208.tsv', note: '' },
      'draft-b': { status: 'NG', id: null, tsv: 'ikimono-20261208.tsv', note: 'こたえが ちがう' },
    }
    expect(LedgerSchema.safeParse(ledger).success).toBe(true)
    const bad = [
      { status: 'ok', id: null, tsv: '', note: '' },
      { status: 'OK', id: null, tsv: '', note: '' },
      { status: 'FIX', id: '', tsv: '', note: '' },
      { status: 'NG', id: 'ikimono-0001', tsv: '', note: '' },
    ]
    for (const entry of bad) {
      expect(LedgerSchema.safeParse({ 'draft-a': entry }).success, JSON.stringify(entry)).toBe(
        false,
      )
    }
  })
})
