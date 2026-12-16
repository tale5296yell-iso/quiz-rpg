// チュートリアルと説明の吹き出し（design.md 4.13、M3 の 2.5）。

import type { SpellId } from '../game/types.ts'
import { type TextEntry, t } from './entry.ts'

export const TUTORIAL = {
  /** T1・T4：テーマの一言を兼ねる。4.9 の「傾向として」の言い方 */
  chooseWeakness: t(
    'bubble',
    '<genre>に {弱|よわ}い {敵|てき}が {多|おお}いよ。{選|えら}んで みよう',
  ),
  /** T2：知恵比べ（M19 の N8。敵の番も負けもない）。<n> は勝つのに要る正解の数 */
  correctAttacks: t(
    'bubble',
    '<n>{問|もん} {正解|せいかい}で {勝|か}ち！\n{間違|まちが}えても {大丈夫|だいじょうぶ}',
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
  /** 仲間が はじめて気絶したとき1回だけ（M20。物語で決まった文。いそ 2026-12-11） */
  faintFirst: t(
    'guide',
    '{元気|げんき}が なくなると、{頭|あたま}を {使|つか}いすぎて {目|め}を {回|まわ}して しまうよ（{気絶|きぜつ}）。ステージが {終|お}われば {元|もと}に {戻|もど}るよ',
  ),
  /** T5 の後継：はじめて仲間の スキルが使えるようになった（M19 の D12） */
  skillFirst: t(
    'bubble',
    'スキルが {使|つか}えるように なった！ 「OK!」の {顔|かお}を {押|お}そう',
  ),
  healIntro: t(
    'bubble',
    'スキルの「いやし」で HPを {回復|かいふく}！ {敵|てき}は {攻撃|こうげき}しないよ',
  ),
} as const

/** 新しい いそ の スキルの案内（覚えた後、はじめて使える場面で1回だけ。D26） */
export const SPELL_HINT: Readonly<Partial<Record<SpellId, TextEntry>>> = {
  miyaburu: t('bubble', '{弱点|じゃくてん}が {分|わ}からない ときは「みやぶる」'),
  futatsukeshi: t('bubble', '{分|わ}からない {問題|もんだい}は「ふたつけし」'),
  betsunomichi: t('bubble', '{読|よ}めない {問題|もんだい}は「べつのみち」'),
  // あったか スープ（M24 の D6）：HP の減った子がいる ジャンル選択で1回
  attakasupu: t('bubble', '{弱|よわ}った {仲間|なかま}には「あったか スープ」'),
}
