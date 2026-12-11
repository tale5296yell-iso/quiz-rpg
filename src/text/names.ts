// 名前の文言（大人が漢字で書く語は漢字＋ふりがな。スキルの名前は ゲームの中の名前なので ひらがな）：ジャンル（design.md 5.1）、
// 難易度（4.2）、表示モード（4.12）、いそ の スキル（4.8）、仲間の スキル（M19 の D7。名前は docs/monster-roster.md 3・5章の仮の名前）。

import type { CompanionSkillId, Difficulty, DisplayMode, GenreId, SpellId } from '../game/types.ts'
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
    description: t('label', '{易|やさ}しい {問題|もんだい}が {多|おお}め'),
  },
  normal: {
    name: t('label', '{普通|ふつう}'),
    // ふつう・ちょうせん は大人向け。敵も強くなることを書く（いその決定 2026-12-11、実装レビュー（GD）の必須3）
    description: t('label', '{敵|てき}が {強|つよ}い・いろいろな {問題|もんだい}'),
  },
  challenge: {
    name: t('label', '{挑戦|ちょうせん}'),
    description: t('label', '{敵|てき}が とても {強|つよ}い・{難|むずか}しい {問題|もんだい}'),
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
  Record<
    SpellId,
    {
      readonly name: TextEntry
      readonly learned: TextEntry
      /** 使える場面（呪文の札。M15 の D8） */
      readonly when: TextEntry
    }
  >
> = {
  iyashi: {
    name: t('half', 'いやし'),
    when: t('label', '{戦|たたか}いの {中|なか}で いつでも'),
    learned: t('note', '{仲間|なかま}の HPを {回復|かいふく} する スキル だよ'),
  },
  miyaburu: {
    name: t('half', 'みやぶる'),
    when: t('label', '{戦|たたか}いの {中|なか}で いつでも'),
    learned: t('note', '{敵|てき}の {弱点|じゃくてん}と {得意|とくい}が {分|わ}かる スキル だよ'),
  },
  futatsukeshi: {
    name: t('half', 'ふたつけし'),
    when: t('label', '{問題|もんだい}が {出|で}たら'),
    learned: t('note', '{間違|まちが}いの {答|こた}えを 2つ {消|け}す スキル だよ'),
  },
  yobinaoshi: {
    name: t('half', 'よびなおし'),
    when: t('label', 'ジャンルを {選|えら}ぶ とき'),
    learned: t('note', 'ジャンルの {候補|こうほ}を {全部|ぜんぶ} {入|い}れ{替|か}える スキル'),
  },
  mamorinotate: {
    name: t('half', 'まもりのたて'),
    when: t('label', 'ジャンルを {選|えら}ぶ とき'),
    learned: t(
      'note',
      '{敵|てき}の {次|つぎ}の {攻撃|こうげき}を 1{回|かい} {防|ふせ}ぐ。{強|つよ}い {攻撃|こうげき}も {防|ふせ}げる',
    ),
  },
}

/** 仲間の スキル（M19 の D7）。note は顔を押した窓の説明（3行まで） */
export const COMPANION_SKILL_TEXT: Readonly<
  Record<CompanionSkillId, { readonly name: TextEntry; readonly note: TextEntry }>
> = {
  double: {
    name: t('half', '2ばい'),
    note: t(
      'note',
      '{使|つか}うと、{次|つぎ}に {正解|せいかい}した ときの ダメージが 2{倍|ばい}に なる',
    ),
  },
  starUp: {
    name: t('half', 'ほしあげ'),
    note: t('note', '{次|つぎ}の {正解|せいかい}の ★を 1つ {上|うえ}に {数|かぞ}える'),
  },
  favoriteCall: {
    name: t('half', 'とくいよび'),
    note: t('note', 'ジャンルの {候補|こうほ}に {仲間|なかま}の {得意|とくい}を {呼|よ}ぶ'),
  },
  quickRead: {
    name: t('half', 'はやよみ'),
    note: t('note', '［スキル］の クールタイムを {減|へ}らす'),
  },
  cover: {
    name: t('half', 'かばう'),
    // 全体攻撃では みんなの分を まとめて受ける（いその決定 2026-12-11。画面にも書く。実装レビュー（GD）の必須2）
    note: t(
      'note',
      '{次|つぎ}の {敵|てき}の {攻撃|こうげき}を {代|か}わりに {受|う}ける。{全体|ぜんたい} {攻撃|こうげき}なら {全員|ぜんいん}の {分|ぶん}を ひとりで {受|う}ける',
    ),
  },
  persistDouble: {
    name: t('half', 'なんどでも'),
    note: t('note', '{次|つぎ}の {正解|せいかい}が 2{倍|ばい}。{間違|まちが}えても {消|き}えない'),
  },
  favoriteStar: {
    name: t('half', '8ほんあし'),
    note: t('note', '{仲間|なかま}の {得意|とくい}を {呼|よ}んで、その ★を 1つ {上|うえ}に'),
  },
  resetAllies: {
    name: t('half', 'ちえのおしえ'),
    note: t('note', '{他|ほか}の {仲間|なかま}の スキルを すぐ {使|つか}えるように する'),
  },
  shards: {
    name: t('half', 'かけらあつめ'),
    note: t('note', '{連|つ}れて いるだけで {星|ほし}の かけらが {増|ふ}える'),
  },
  expUp: {
    name: t('half', 'けいけんアップ'),
    note: t('note', '{連|つ}れて いるだけで {経験値|けいけんち}が {増|ふ}える'),
  },
}
