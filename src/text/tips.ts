// チュートリアルと説明の吹き出し（design.md 4.13、M3 の 2.5）。

import type { SpellId } from '../game/types.ts'
import { type TextEntry, t } from './entry.ts'

export const TUTORIAL = {
  /** T1・T4：テーマの一言を兼ねる。4.9 の「傾向として」の言い方 */
  chooseWeakness: t(
    'bubble',
    '<genre>に {弱|よわ}い {敵|てき}が {多|おお}いよ。{選|えら}んで みよう',
  ),
  /** T2（交代制。正解でも不正解でも、そのあと相手が攻撃する。M7 の D15） */
  correctAttacks: t(
    'bubble',
    '{正解|せいかい} すると {攻撃|こうげき}！ そのあと {敵|てき}の {番|ばん}だよ',
  ),
  /** T3（「弱点」はここで初めて出る語なので、T1 の「弱い」とつなげる） */
  weaknessDouble: t(
    'bubble',
    '{弱点|じゃくてん}（{弱|よわ}い ジャンル）だと ダメージ 2{倍|ばい}！',
  ),
  /** T4：★の意味（★の先出しの判断の前提。「むずかしい」も教える。M9 の D9） */
  starMeaning: t('bubble', '★が {多|おお}いほど {難|むずか}しいけど {強|つよ}い {攻撃|こうげき}！'),
} as const

export const TIPS = {
  /** T5：はじめてゲージが満タン（押してから選ぶ順を伝える。M9 の D9） */
  specialFull: t(
    'bubble',
    '［ひっさつ］を {押|お}してから {得意|とくい}な ジャンルを {選|えら}ぼう！',
  ),
  healIntro: t(
    'bubble',
    '{呪文|じゅもん}の「いやし」で HPを {回復|かいふく}！ {敵|てき}は {攻撃|こうげき}しないよ',
  ),
} as const

/** 新しい呪文の案内（覚えた後、はじめて使える場面で1回だけ。D26） */
export const SPELL_HINT: Readonly<Partial<Record<SpellId, TextEntry>>> = {
  miyaburu: t('bubble', '{弱点|じゃくてん}が {分|わ}からない ときは「みやぶる」'),
  futatsukeshi: t('bubble', '{分|わ}からない {問題|もんだい}は「ふたつけし」'),
  /** T6（覚えたイベントではなく、習得済みで未読なら出す。M7 の D14） */
  hinotama: t(
    'bubble',
    'ひのたまを {覚|おぼ}えた！ {次|つぎ}の {正解|せいかい}が {強|つよ}く なる',
  ),
}
