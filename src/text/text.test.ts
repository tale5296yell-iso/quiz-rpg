// 画面の文言の検査（M3 の 2.12・D16）。

import { describe, expect, it } from 'vitest'
import areasJson from '../data/areas.json'
import artJson from '../data/art.json'
import { findBareKanji, parseFurigana, toPlainText } from '../data/furigana.ts'
import monstersJson from '../data/monsters.json'
import { ArtCatalogSchema } from '../data/schema.ts'
import { BALANCE } from '../game/balance.ts'
import { tierValue } from '../game/party.ts'
import { isPerStageSpell } from '../game/spells.ts'
import { type CompanionSkillId, SPELL_IDS } from '../game/types.ts'
import { worldMap } from '../ui/view/mapView.ts'
import { PLACEHOLDER_SAMPLES, TEXT_CATALOG } from './catalog.ts'
import { BOSS_WHISTLE_LINE, CATCHPHRASE } from './companions.ts'
import { fill, placeholdersOf, say } from './entry.ts'
import { countLines, TEXT_LAYOUT } from './layout.ts'
import {
  COMPANION_SKILL_TEXT,
  companionSkillName,
  companionSkillNote,
  SPELL_TEXT,
} from './names.ts'
import { MAP_UPCOMING } from './screens.ts'
import { TIPS } from './tips.ts'

const filled = TEXT_CATALOG.map((item) => ({
  ...item,
  // 画面に出る形（1文ごとに行を変えた後）で確かめる
  text: say(item.entry, PLACEHOLDER_SAMPLES),
}))

describe('画面の文言', () => {
  it('差し込みの目印には、すべて見本の値がある', () => {
    const missing = TEXT_CATALOG.flatMap((item) =>
      placeholdersOf(item.entry.text)
        .filter((name) => PLACEHOLDER_SAMPLES[name] === undefined)
        .map((name) => `${item.key}: <${name}>`),
    )
    expect(missing).toEqual([])
  })

  it('ふりがな記法として正しい', () => {
    const errors = filled.flatMap((item) => {
      const result = parseFurigana(item.text)
      return result.ok ? [] : [`${item.key}: ${result.error.message}`]
    })
    expect(errors).toEqual([])
  })

  it('記法の外に漢字がない（ふりがなの付け忘れ）', () => {
    const bare = filled.flatMap((item) => {
      const result = parseFurigana(item.text)
      if (!result.ok) return []
      const kanji = findBareKanji(result.segs)
      return kanji.length === 0 ? [] : [`${item.key}: ${kanji.join('')}`]
    })
    expect(bare).toEqual([])
  })

  it('何行かにわたる文言は、文の終わりで行を変える（いその指摘 2026-12-14。「」の中は続ける）', () => {
    expect(say(TIPS.skillFirst)).toBe(
      'スキルが {使|つか}えるように なった！\n{宝石|ほうせき}が {光|ひか}る {仲間|なかま}を {押|お}そう',
    )
    const joined = filled.filter(
      (item) =>
        ['bubble', 'note', 'guide'].includes(item.entry.kind) &&
        /[。！？] ?[^\s。！？」』]/u.test(item.text.replace(/「[^「」]*」/gu, '')),
    )
    expect(joined.map((item) => item.key)).toEqual([])
  })

  it('種類ごとの行数に、どちらの表示モードでも収まる', () => {
    const over = filled.flatMap((item) => {
      const { perLine, maxLines } = TEXT_LAYOUT[item.entry.kind]
      return (['kanji', 'furigana'] as const).flatMap((mode) => {
        const lines = countLines(item.text, perLine, mode)
        return lines > maxLines
          ? [
              `${item.key}（${item.entry.kind}・${mode}）: ${lines}行 > ${maxLines}行「${item.text}」`,
            ]
          : []
      })
    })
    expect(over).toEqual([])
  })

  it('キーが重複しない', () => {
    const keys = TEXT_CATALOG.map((item) => item.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('呼び笛を くじ引きの言葉で呼ばない（M20 の D2：ガチャ・くじ の字を使わない）', () => {
    const hits = TEXT_CATALOG.filter((item) => /ガチャ|がちゃ|くじ/.test(item.entry.text))
    expect(hits.map((item) => item.key)).toEqual([])
  })
})

describe('countLines（単語単位の折り返し）', () => {
  it('空白で区切った語を1行に詰める', () => {
    expect(countLines('あいう えお', 6, 'kanji')).toBe(1)
    expect(countLines('あいう えおか', 6, 'kanji')).toBe(2)
  })

  it('1行より長い語は途中で折り返す', () => {
    expect(countLines('あいうえおかきくけこ', 4, 'kanji')).toBe(3)
  })

  it('ふりがなモードでは、読みが長いルビの幅を数える', () => {
    // 話（はなし）：漢字モードは1字、ふりがなモードは 3 × 0.5 = 1.5字
    expect(countLines('{話|はなし}{話|はなし}{話|はなし}', 4, 'kanji')).toBe(1)
    expect(countLines('{話|はなし}{話|はなし}{話|はなし}', 4, 'furigana')).toBe(2)
  })

  it('fill は値のない目印を残す', () => {
    expect(fill('<a> と <b>', { a: 1 })).toBe('1 と <b>')
  })
})

describe('地図の入り口の名前（M10 の D1）', () => {
  it('本番の地図の、まだ作っていないエリアには、すべて名前がある', () => {
    const map = worldMap(ArtCatalogSchema.parse(artJson))
    const areaIds = new Set(areasJson.map((a) => a.id))
    const missing = (map?.backdrop.spots ?? [])
      .filter((s) => !areaIds.has(s.area) && !Object.hasOwn(MAP_UPCOMING, s.area))
      .map((s) => s.area)
    expect(map).not.toBeNull()
    expect(missing).toEqual([])
  })

  it('本番のステージは全部 名前を持ち、道中の一言（bubble）と札（label）に収まる（M16 の実機の指摘）', () => {
    for (const area of areasJson) {
      for (const [i, stage] of area.stages.entries()) {
        const name = 'name' in stage && typeof stage.name === 'string' ? stage.name : ''
        expect(name, `${area.id} のステージ${i + 1}`).not.toBe('')
        const parsed = parseFurigana(name)
        expect(parsed.ok && findBareKanji(parsed.segs), `${area.id} のステージ${i + 1}`).toEqual([])
        for (const mode of ['kanji', 'furigana'] as const) {
          const said = fill('<stage>に たどりついた！', { stage: name })
          const { perLine, maxLines } = TEXT_LAYOUT.bubble
          expect(countLines(said, perLine, mode), name).toBeLessThanOrEqual(maxLines)
          expect(countLines(name, TEXT_LAYOUT.label.perLine, mode), name).toBeLessThanOrEqual(1)
        }
      }
    }
  })
})

describe('口ぐせ・ぬしの笛のせりふ（M20 の K10・T12）', () => {
  it('どのモンスターにも口ぐせがあり、余分な口ぐせはない', () => {
    // 修行の子は仲間にならず、口ぐせを出す画面に出ない（M21 の D1）
    const training = new Set(areasJson.flatMap((a) => a.trainingMonsterIds))
    const ids = new Set(monstersJson.filter((m) => !training.has(m.id)).map((m) => m.baseId))
    expect(new Set(Object.keys(CATCHPHRASE))).toEqual(ids)
  })
  it('どのぬしにも笛のせりふ（1回目と2回目から）がある', () => {
    const bosses = areasJson.map((a) => monstersJson.find((m) => m.id === a.bossId)?.baseId)
    expect(new Set(Object.keys(BOSS_WHISTLE_LINE))).toEqual(new Set(bosses))
  })
})

describe('主人公のスキル名', () => {
  it.each([
    ['iyashi', '癒し', 'いやし'],
    ['miyaburu', '見破る', 'みやぶる'],
    ['futatsukeshi', '二つ消し', 'ふたつけし'],
    ['yobinaoshi', '呼び直し', 'よびなおし'],
    ['mamorinotate', '守りの盾', 'まもりのたて'],
    ['betsunomichi', '別の道', 'べつのみち'],
    ['attakasupu', 'あったか スープ', 'あったか スープ'],
    ['saabisu', 'サービス 問題', 'サービス もんだい'],
    ['koutai', '交代', 'こうたい'],
    ['erabiboshi', '選び星', 'えらびぼし'],
    ['mitooshi', '見通し', 'みとおし'],
    ['wakeai', '分け合い', 'わけあい'],
    ['shionoaizu', '潮の合図', 'しおのあいず'],
  ] as const)('%s は漢字で表記し、これまでの読みを保つ', (id, name, reading) => {
    const text = say(SPELL_TEXT[id].name)
    expect(toPlainText(text)).toBe(name)
    const parsed = parseFurigana(text)
    expect(parsed.ok && parsed.segs.map((s) => ('ruby' in s ? s.ruby : s.t)).join('')).toBe(reading)
  })
})

describe('1ステージに1回の いそ の スキル（M26 の こうたい）', () => {
  it('待ちの代わりの一言（cooldownNote）は、BALANCE の perStage のスキルにだけある', () => {
    for (const spell of SPELL_IDS) {
      expect(SPELL_TEXT[spell].cooldownNote !== undefined, spell).toBe(
        isPerStageSpell(spell, BALANCE),
      )
    }
  })
})

describe('進化した スキルの名前（M20 の K9）', () => {
  it('どのスキルにも元と違う進化した名前があり、早く使える一言は 対象のぬしの技だけ', () => {
    for (const [id, v] of Object.entries(COMPANION_SKILL_TEXT)) {
      expect(v.evolvedName.text, id).not.toBe(v.name.text)
    }
    const faster = Object.entries(COMPANION_SKILL_TEXT)
      .filter(([, v]) => v.faster === true)
      .map(([id]) => id)
    expect(faster.sort()).toEqual([
      'favoriteStar',
      'hearth',
      'honki',
      'oonigiwai',
      'openBook',
      'persistDouble',
      'resetAllies',
      'resetSpells',
      'shadowHide',
    ])
    expect(companionSkillName('double', false)).toBe(COMPANION_SKILL_TEXT.double.name)
    expect(companionSkillName('double', true)).toBe(COMPANION_SKILL_TEXT.double.evolvedName)
  })

  it('説明に書いた数は BALANCE の段の値と同じ（ランク2・進化前の子は段2。M24 の D3・計画レビュー E2）', () => {
    const { starUp, quickRead, cover, chain, cheer } = BALANCE.party.skills
    const note = (id: CompanionSkillId, tier: number) => companionSkillNote(id, tier).text
    for (const tier of [1, 2, 3, 4]) {
      expect(note('quickRead', tier), `quickRead ${tier}`).toContain(
        `${tierValue(quickRead, tier).amount}{回分`,
      )
      if (tier >= 2) {
        expect(note('starUp', tier), `starUp ${tier}`).toContain(
          `${tierValue(starUp, tier).uses}{問`,
        )
        expect(note('cover', tier), `cover ${tier}`).toContain(`${tierValue(cover, tier).times}{回`)
        expect(note('chain', tier), `chain ${tier}`).toContain(
          `（${tierValue(chain, tier).cap}まで）`,
        )
        expect(note('cheer', tier), `cheer ${tier}`).toContain(
          `${tierValue(cheer, tier).amount}{回分`,
        )
      }
    }
    expect(tierValue(starUp, 1).uses).toBe(1)
    expect(tierValue(cover, 1).times).toBe(1)
    expect(note('double', 3)).toBe(note('double', 1))
    // とくいよび は段3 で、入れ替えた候補の★も増える
    expect(note('favoriteCall', 3)).not.toBe(note('favoriteCall', 2))
    // いろりばた は HP 半分で起こす
    expect(BALANCE.party.skills.hearth.healRate).toBe(0.5)
  })

  it('名前に数が入っている型は、段3 の子が進化したら その段の数の名前（M24）', () => {
    const { starUp, cover } = BALANCE.party.skills
    expect(companionSkillName('starUp', true, 2).text).toContain(`${tierValue(starUp, 2).uses}{回`)
    expect(companionSkillName('starUp', true, 3).text).toContain(`${tierValue(starUp, 3).uses}{回`)
    expect(companionSkillName('cover', true, 3).text).toContain(`${tierValue(cover, 3).times}{回`)
    expect(companionSkillName('starUp', false, 3)).toBe(COMPANION_SKILL_TEXT.starUp.name)
    expect(companionSkillName('double', true, 3)).toBe(COMPANION_SKILL_TEXT.double.evolvedName)
  })
})
