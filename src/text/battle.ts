// 戦闘の文言（design.md 3.2・4.4〜4.10、M3 の 2.4・2.6）。
// 呪文の名前とつながる語（いやし、みやぶった、ふたつけし）は、ボタンの名前と同じ ひらがなにする。

import { t } from './entry.ts'

export const BATTLE = {
  appear: t('bubble', '<monster>が {現|あらわ}れた！'),
  bossAppear: t('bubble', 'ボスの <monster>が {現|あらわ}れた！'),
  themeHint: t('bubble', '<genre>に {弱|よわ}い モンスターが {多|おお}いらしい…'),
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
  /** ひのたま が当たった（2ばい でも、こうかばつぐん とは別の見出し。M7 の D10） */
  hinotamaHit: t('bubble', 'ひのたまが きいた！'),
  /** ひっさつ を ためた（R1〜R3） */
  specialPrepared: t('bubble', 'ひっさつを ためた！ {正解|せいかい}で 2{倍|ばい}！'),
  hinotamaCast: t('bubble', 'ひのたま！ {次|つぎ}の {正解|せいかい}が {強|つよ}く なる'),
  specialLost: t('bubble', 'ひっさつは {消|き}えた…'),
  hinotamaLost: t('bubble', 'ひのたまは {消|き}えた…'),
  weaknessHit: t('bubble', '{効果|こうか}{抜群|ばつぐん}！'),
  weaknessRevealed: t('bubble', '{弱点|じゃくてん}は <genre>！'),
  miyaburu: t('bubble', 'みやぶった！ {弱点|じゃくてん}は <genre>'),
  enemyAttack: t('bubble', '<monster>の {攻撃|こうげき}！ <damage> ダメージ'),
  heal: t('bubble', 'いやし！ HPが <hp> {回復|かいふく}した'),
  futatsukeshi: t('bubble', 'ふたつけし！ {間違|まちが}いを 2つ {消|け}した'),
  defeated: t('bubble', '<monster>を {倒|たお}した！'),
  playerDefeated: t('bubble', 'やられて しまった…'),
  /** ザコに勝った結果のまとめの、ボスまでの残り（M3 の D31・10.10） */
  bossAhead: t('bubble', 'あと <n>{匹|ひき}で ボス！'),
  bossNext: t('bubble', 'いよいよ ボスだ！'),
  /** とどめの一撃の結果表示で、要約の末尾に添える */
  defeatedTag: t('label', '{倒|たお}した！'),
  comboReset: t('bubble', 'コンボが {途切|とぎ}れた'),
  areaCleared: t('bubble', '<area> クリア！'),
  combo: t('label', 'コンボ <n>'),
  /** ひっさつ のゲージの見出し（ゲージは ■□ の記号で添える。色だけにしない） */
  gauge: t('label', 'ひっさつ'),
  specialButton: t('half', 'ひっさつ'),
  specialCharged: t('half', 'ためちゅう'),
  /** 呪文の一覧の段の見出し（M7 の D4） */
  spellsSupport: t('label', 'たすける'),
  spellsAttack: t('label', 'こうげき'),
  next: t('wide', '{次|つぎ}へ'),
  spells: t('half', '{呪文|じゅもん}'),
  mpCost: t('label', 'MP <mp>'),
  weakness: t('label', '{弱点|じゃくてん}'),
  weaknessUnknown: t('label', '{弱点|じゃくてん} ？'),
  damage: t('label', '<damage> ダメージ'),
  dangerLabel: t('label', '{危|あぶ}ない！'),
  danger: t('bubble', '{危|あぶ}ない！ {呪文|じゅもん}の「いやし」を {使|つか}おう'),
  dangerNoMp: t('bubble', '{危|あぶ}ない！ {気|き}を つけて'),
  reasonMp: t('label', 'MPが {足|た}りない'),
  reasonHpFull: t('label', 'HPは {満|まん}タン'),
  reasonKnown: t('label', '{弱点|じゃくてん}は もう {分|わ}かってる'),
  reasonQuestionOnly: t('label', '{問題|もんだい}が {出|で}たら {使|つか}える'),
  reasonUsed: t('label', 'もう {使|つか}った'),
  reasonNotNow: t('label', '{今|いま}は {使|つか}えない'),
  reasonSelectOnly: t('label', 'ジャンルを {選|えら}ぶ ときに {使|つか}える'),
  reasonPrepared: t('label', 'もう ためて いる'),
} as const
