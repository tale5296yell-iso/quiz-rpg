// 戦闘の文言（design.md 3.2・4.4〜4.10、M3 の 2.4・2.6）。
// 呪文の名前とつながる語（いやし、みやぶった、ふたつけし）は、ボタンの名前と同じ ひらがなにする。

import { t } from './entry.ts'

export const BATTLE = {
  appear: t('bubble', '<monster>が {現|あらわ}れた！'),
  /** レアモンスターの出会い（M16 の D3） */
  rareAppear: t('bubble', 'めずらしい モンスター <monster>が {現|あらわ}れた！'),
  bossAppear: t('bubble', 'ボスの <monster>が {現|あらわ}れた！'),
  /** ジャンル選択の窓（「選ぼう」だけでは淡白、との指摘で、選ぶと攻撃になることまで言う） */
  chooseGenre: t('bubble', 'ジャンルを {選|えら}んで {攻撃|こうげき}だ！'),
  correct: t('bubble', '〇 {正解|せいかい}！'),
  /** 結果表示の要約で、必殺技や効果抜群が出たとき（「正解！」を省いて1行に収める） */
  correctMark: t('label', '〇'),
  wrong: t('bubble', '× {残念|ざんねん}…'),
  answerIs: t('bubble', '{答|こた}えは「<choice>」'),
  /** 不正解の結果表示（「× 残念…」は cue で伝えたので省き、解説の場所を空ける） */
  wrongAnswerIs: t('bubble', '× {答|こた}えは 「<choice>」'),
  /** 攻撃の cue（ダメージの数は画面の数字に任せる。M9 の D6） */
  attack: t('bubble', '<name>の {攻撃|こうげき}！'),
  special: t('bubble', '{必殺技|ひっさつわざ}！'),
  /** ひのたま が当たった（2ばい でも、こうかばつぐん とは別の見出し。M7 の D10） */
  hinotamaHit: t('bubble', 'ひのたまが きいた！'),
  /** ひっさつ を ためた（R1〜R3） */
  specialPrepared: t('bubble', 'ひっさつを ためた！ {正解|せいかい}で 2{倍|ばい}！'),
  /** <boost> は「ダメージ +2」など（hinotamaPlus・hinotamaDouble。ユーザーの指摘「どのくらい強くなるか分からない」） */
  hinotamaCast: t('bubble', 'ひのたま！ {次|つぎ}の {正解|せいかい}で <boost>'),
  specialLost: t('bubble', 'ひっさつは {消|き}えた…'),
  hinotamaLost: t('bubble', 'ひのたまは {消|き}えた…'),
  weaknessHit: t('bubble', '{効果|こうか}{抜群|ばつぐん}！'),
  weaknessRevealed: t('bubble', '{弱点|じゃくてん}は <genre>！'),
  miyaburu: t('bubble', 'みやぶった！ {弱点|じゃくてん}は <genre>'),
  enemyAttack: t('bubble', '<monster>の {攻撃|こうげき}！'),
  /** ボスの ためる攻撃（M15 の D2）：ためる番・次の番の強い攻撃・たてで防いだ */
  enemyCharge: t('bubble', '<monster>は ちからを ためている！'),
  enemyStrong: t('bubble', '<monster>の つよい こうげき！'),
  shieldBlock: t('bubble', 'まもりのたてが ふせいだ！'),
  shieldCast: t('bubble', 'まもりのたて！ {次|つぎ}の こうげきを ふせぐ'),
  yobinaoshi: t('bubble', 'よびなおし！ ジャンルが かわった'),
  heal: t('bubble', 'いやし！ HPが <hp> {回復|かいふく}した'),
  futatsukeshi: t('bubble', 'ふたつけし！ {間違|まちが}いを 2つ {消|け}した'),
  defeated: t('bubble', '<monster>を {倒|たお}した！'),
  playerDefeated: t('bubble', 'やられて しまった…'),
  /** ザコに勝った結果のまとめの、ボスまでの残り（M3 の D31・10.10） */
  bossAhead: t('bubble', 'あと <n>{匹|ひき}で ボス！'),
  bossNext: t('bubble', 'いよいよ ボスだ！'),
  /** ボスのいないステージで、ステージクリアまでの残り（M13 の D4） */
  stageAhead: t('bubble', 'あと <n>{匹|ひき}で ステージ クリア！'),
  areaCleared: t('bubble', '<area> クリア！'),
  /** コンボの ほめる表示（戦闘中は数字を出さず、しきい値のときだけ。M9 の D13） */
  praise: t('label', '<n> れんぞく {正解|せいかい}！'),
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
  dangerLabel: t('label', '{危|あぶ}ない！'),
  danger: t('bubble', '{危|あぶ}ない！ {呪文|じゅもん}の「いやし」を {使|つか}おう'),
  dangerNoMp: t('bubble', '{危|あぶ}ない！ {気|き}を つけて'),
  /** 危険で、ボスがためていて、たてを唱えられるとき（M15 の D2） */
  dangerCharge: t('bubble', '{危|あぶ}ない！ まもりのたてで ふせごう'),
  /** ボスがためているときの案内（たてを覚えていない／覚えている。M15 の D2） */
  chargeIntro: t('bubble', 'つよい こうげきが くる！ HPを {回復|かいふく}して そなえよう'),
  /** いやしが まだ むだになるとき（HP が多い）は、身構えさせるだけ（M16） */
  chargeBrace: t('bubble', 'つよい こうげきが くる！ HPが {減|へ}ったら {回復|かいふく}しよう'),
  chargeShield: t('bubble', 'つよい こうげきが くる！ まもりのたてで ふせげるよ'),
  /** 窓の上の札（ためている・たてが立っている） */
  chargeLabel: t('label', 'つよい こうげきが くる！'),
  shieldLabel: t('label', 'まもりのたて'),
  /** たてで防いだときの、ダメージの数の代わり */
  blocked: t('label', 'ふせいだ！'),
  reasonShieldUp: t('label', 'もう たてが ある'),
  reasonFewGenres: t('label', 'ほかの ジャンルが ない'),
  reasonMp: t('label', 'MPが {足|た}りない'),
  reasonHpFull: t('label', 'HPは {満|まん}タン'),
  reasonKnown: t('label', '{弱点|じゃくてん}は もう {分|わ}かってる'),
  reasonQuestionOnly: t('label', '{問題|もんだい}が {出|で}たら {使|つか}える'),
  reasonUsed: t('label', 'もう {使|つか}った'),
  reasonNotNow: t('label', '{今|いま}は {使|つか}えない'),
  reasonSelectOnly: t('label', 'ジャンルを {選|えら}ぶ まえに {使|つか}える'),
  reasonPrepared: t('label', 'もう ためて いる'),
  /** 出題中などに［ひっさつ］を押したとき（R1。M9 の D8） */
  specialNotNow: t('label', 'ジャンルを {選|えら}ぶ まえに {使|つか}えるよ'),
  specialNotFull: t('label', 'ゲージが たまったら {使|つか}えるよ'),
  /** 窓の上の札（ため の状態） */
  specialReady: t('label', 'ひっさつ ためちゅう'),
  hinotamaReady: t('label', 'ひのたま じゅんびOK'),
  /** 呪文のシート（ひのたま の強さを数で。ユーザーの指摘、2026-12-09） */
  spellsAttackNote: t('label', '{次|つぎ}の {正解|せいかい}で <boost>'),
  hinotamaPlus: t('label', 'ダメージ +<n>'),
  hinotamaDouble: t('label', 'ダメージ <n>{倍|ばい}'),
  /** ボスの登場の帯 */
  bossWarn: t('label', 'ボスが くる！'),
  /** 結果表示の［つぎへ］の上の段：正解の強調 */
  /** 結果の見出しの、正解・残念の横に出す答えの見出し（ユーザーの指摘で、下の段から窓の中へ移した） */
  answer: t('label', '{答|こた}え'),
  cutin: t('label', 'ひっさつわざ！'),
} as const
