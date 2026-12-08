// 戦闘の文言（design.md 3.2・4.4〜4.10、M3 の 2.4・2.6）。
// 呪文の名前とつながる語（いやし、みやぶった、ふたつけし）は、ボタンの名前と同じ ひらがなにする。

import { t } from './entry.ts'

export const BATTLE = {
  appear: t('bubble', '<monster>が {現|あらわ}れた！'),
  bossAppear: t('bubble', 'ボスの <monster>が {現|あらわ}れた！'),
  themeHint: t('bubble', '<genre>に {弱|よわ}い モンスターが {多|おお}いらしい…'),
  openingSpecial: t(
    'bubble',
    'コンボの {力|ちから}で {最初|さいしょ}の {攻撃|こうげき}が {必殺技|ひっさつわざ}に なる！',
  ),
  chooseGenre: t('bubble', 'ジャンルを {選|えら}ぼう'),
  correct: t('bubble', '〇 {正解|せいかい}！'),
  /** 結果表示の要約で、必殺技や効果抜群が出たとき（「正解！」を省いて1行に収める） */
  correctMark: t('label', '〇'),
  wrong: t('bubble', '× {残念|ざんねん}…'),
  answerIs: t('bubble', '{答|こた}えは「<choice>」'),
  /** 不正解の結果表示（「× 残念…」は cue で伝えたので省き、解説の場所を空ける） */
  wrongAnswerIs: t('bubble', '× {答|こた}えは 「<choice>」'),
  attack: t('bubble', '<name>の {攻撃|こうげき}！ <damage> ダメージ'),
  special: t('bubble', '{必殺技|ひっさつわざ}！'),
  super: t('bubble', '{超|ちょう}{必殺技|ひっさつわざ}！！'),
  opening: t('bubble', '{先制|せんせい}{必殺技|ひっさつわざ}！'),
  weaknessHit: t('bubble', '{効果|こうか}{抜群|ばつぐん}！'),
  weaknessRevealed: t('bubble', '{弱点|じゃくてん}は <genre>！'),
  miyaburu: t('bubble', 'みやぶった！ {弱点|じゃくてん}は <genre>'),
  enemyAttack: t('bubble', '<monster>の {攻撃|こうげき}！ <damage> ダメージ'),
  heal: t('bubble', 'いやし！ HPが <hp> {回復|かいふく}した'),
  futatsukeshi: t('bubble', 'ふたつけし！ {間違|まちが}いを 2つ {消|け}した'),
  defeated: t('bubble', '<monster>を {倒|たお}した！'),
  playerDefeated: t('bubble', 'やられて しまった…'),
  expGained: t('bubble', '{経験値|けいけんち} +<exp>'),
  levelUp: t('bubble', 'レベルアップ！ Lv<level>'),
  /** ザコに勝った後、ボスまでの残り（戦闘の間の画面の代わり。M3 の D31） */
  bossAhead: t('bubble', 'あと <n>{匹|ひき}で ボス！'),
  bossNext: t('bubble', 'いよいよ ボスだ！'),
  /** とどめの一撃の結果表示で、要約の末尾に添える */
  defeatedTag: t('label', '{倒|たお}した！'),
  comboReset: t('bubble', 'コンボが {途切|とぎ}れた'),
  areaCleared: t('bubble', '<area> クリア！'),
  combo: t('label', 'コンボ <n>'),
  comboHintSpecial: t('label', 'あと 1{回|かい}で {必殺技|ひっさつわざ}！'),
  comboHintSuper: t('label', '{超必殺|ちょうひっさつ}まで あと <n>{回|かい}'),
  next: t('wide', '{次|つぎ}へ'),
  spells: t('half', '{呪文|じゅもん}'),
  mpCost: t('label', 'MP <mp>'),
  weakness: t('label', '{弱点|じゃくてん}'),
  weaknessUnknown: t('label', '{弱点|じゃくてん} ？'),
  damage: t('label', '<damage> ダメージ'),
  dangerLabel: t('label', '{危|あぶ}ない！'),
  danger: t('bubble', '{危|あぶ}ない！「いやし」が {使|つか}えるよ'),
  dangerNoMp: t('bubble', '{危|あぶ}ない！ {気|き}を つけて'),
  reasonMp: t('label', 'MPが {足|た}りない'),
  reasonHpFull: t('label', 'HPは {満|まん}タン'),
  reasonKnown: t('label', '{弱点|じゃくてん}は もう {分|わ}かってる'),
  reasonQuestionOnly: t('label', '{問題|もんだい}が {出|で}たら {使|つか}える'),
  reasonUsed: t('label', 'もう {使|つか}った'),
  reasonNotNow: t('label', '{今|いま}は {使|つか}えない'),
} as const
