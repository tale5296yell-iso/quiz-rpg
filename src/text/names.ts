// 名前の文言（大人が漢字で書く語は漢字＋ふりがな。呪文の名前は仮の名前なので ひらがな）：ジャンル（design.md 5.1）、難易度（4.2）、表示モード（4.12）、呪文（4.8。名前はすべて仮）。

import type { Difficulty, DisplayMode, GenreId, SpellId } from '../game/types.ts'
import { type TextEntry, t } from './entry.ts'

export const GENRE_TEXT: Readonly<
  Record<GenreId, { readonly name: TextEntry; readonly icon: string }>
> = {
  ikimono: { name: t('half', '{生|い}き{物|もの}'), icon: '🐾' },
  rika: { name: t('half', '{理科|りか}'), icon: '🔬' },
  chiri: { name: t('half', '{地理|ちり}'), icon: '🗾' },
  rekishi: { name: t('half', '{歴史|れきし}'), icon: '🏯' },
  sansu: { name: t('half', '{算数|さんすう}'), icon: '➗' },
  kotoba: { name: t('half', '{言葉|ことば}'), icon: '📖' },
  eigo: { name: t('half', '{英語|えいご}'), icon: '🔤' },
  tabemono: { name: t('half', '{食|た}べ{物|もの}'), icon: '🍙' },
  sports: { name: t('half', 'スポーツ'), icon: '⚽' },
  norimono: { name: t('half', '{乗|の}り{物|もの}・しくみ'), icon: '🚃' },
  geijutsu: { name: t('half', '{芸術|げいじゅつ}'), icon: '🎨' },
  nazonazo: { name: t('half', 'なぞなぞ'), icon: '💡' },
}

export const DIFFICULTY_TEXT: Readonly<
  Record<Difficulty, { readonly name: TextEntry; readonly description: TextEntry }>
> = {
  relaxed: {
    name: t('label', 'のんびり'),
    description: t('label', 'やさしい {問題|もんだい}が {多|おお}め'),
  },
  normal: {
    name: t('label', 'ふつう'),
    description: t('label', 'いろいろな {問題|もんだい}が {出|で}る'),
  },
  challenge: {
    name: t('label', '{挑戦|ちょうせん}'),
    description: t('label', '{難|むずか}しい {問題|もんだい}が {多|おお}め'),
  },
}

export const DISPLAY_TEXT: Readonly<
  Record<DisplayMode, { readonly name: TextEntry; readonly description: TextEntry }>
> = {
  furigana: {
    name: t('label', 'ふりがな'),
    description: t('label', '{漢字|かんじ}に {読|よ}み{方|かた}を {付|つ}ける'),
  },
  kanji: {
    name: t('label', '{漢字|かんじ}だけ'),
    description: t('label', '{読|よ}み{方|かた}を {付|つ}けない'),
  },
}

export const SPELL_TEXT: Readonly<
  Record<SpellId, { readonly name: TextEntry; readonly learned: TextEntry }>
> = {
  iyashi: {
    name: t('half', 'いやし'),
    learned: t('note', 'HPが {減|へ}ったら「いやし」で {回復|かいふく} できるよ'),
  },
  miyaburu: {
    name: t('half', 'みやぶる'),
    learned: t('note', '{敵|てき}の {弱点|じゃくてん}が {分|わ}かる {呪文|じゅもん} だよ'),
  },
  futatsukeshi: {
    name: t('half', 'ふたつけし'),
    learned: t('note', '{間違|まちが}いの {答|こた}えを 2つ {消|け}す {呪文|じゅもん} だよ'),
  },
  hinotama: {
    name: t('half', 'ひのたま'),
    learned: t(
      'note',
      '{次|つぎ}の {正解|せいかい}の {攻撃|こうげき}を {強|つよ}く する {呪文|じゅもん}。ジャンルを {選|えら}ぶ ときに {使|つか}う',
    ),
  },
  yobinaoshi: {
    name: t('half', 'よびなおし'),
    learned: t('note', 'ジャンルを {選|えら}び{直|なお}せる {呪文|じゅもん} だよ'),
  },
  mamorinotate: {
    name: t('half', 'まもりのたて'),
    learned: t(
      'note',
      '{次|つぎ}に {間違|まちが}えても ダメージを {受|う}けない {呪文|じゅもん} だよ',
    ),
  },
}
