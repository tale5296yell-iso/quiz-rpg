// 戦闘の文言（design.md 3.2・4.4〜4.10、M3 の 2.4・2.6）。
// 主人公のスキル名は、ボタンの名前と同じ漢字とふりがなで書く。

import { type TextEntry, t } from './entry.ts'

export const BATTLE = {
  appear: t('bubble', '<monster>が {現|あらわ}れた！'),
  /** レアモンスターの出会い（M16 の D3） */
  /** 修行で、進化した姿が出た（M21 の D5） */
  evolvedAppear: t('bubble', '{進化|しんか}した {姿|すがた}！ <monster>が {現|あらわ}れた！'),
  rareAppear: t('bubble', '{珍|めずら}しい モンスター <monster>が {現|あらわ}れた！'),
  bossAppear: t('bubble', 'ボスの <monster>が {現|あらわ}れた！'),
  /** ジャンル選択の窓（「選ぼう」だけでは淡白、との指摘で、選ぶと攻撃になることまで言う） */
  chooseGenre: t('bubble', 'ジャンルを {選|えら}んで {攻撃|こうげき}だ！'),
  /** 知恵比べ（最初のザコ戦。攻撃はない。M19 の D9）のジャンル選択 */
  chooseGenreTutorial: t('bubble', 'ジャンルを {選|えら}んで {答|こた}えよう！'),
  shuffle: t('label', '？ ランダム'),
  shuffleTitle: t('label', 'ランダム'),
  shuffleBonus: t('label', '{正解|せいかい}で ダメージ<rate>{倍|ばい}'),
  shuffleOff: t('label', 'ランダムが {消|き}える'),
  shuffleLost: t('label', 'ダメージ<rate>{倍|ばい}が {消|き}える'),
  normalPanel: t('label', '{普通|ふつう}の {札|ふだ}'),
  correct: t('bubble', '〇 {正解|せいかい}！'),
  /** 結果表示の要約で、必殺技や効果抜群が出たとき（「正解！」を省いて1行に収める） */
  correctMark: t('label', '〇'),
  wrong: t('bubble', '× {残念|ざんねん}…'),
  answerIs: t('bubble', '{答|こた}えは「<choice>」'),
  /** 不正解の結果表示（「× 残念…」は cue で伝えたので省き、解説の場所を空ける） */
  wrongAnswerIs: t('bubble', '× {答|こた}えは 「<choice>」'),
  /** 攻撃の cue（ダメージの数は画面の数字に任せる。M9 の D6） */
  breakLabel: t('label', 'ブレイク'),
  breakIntro: t(
    'bubble',
    '{正解|せいかい}で ブレイクを ためよう！{弱点|じゃくてん}か ★<n>{以上|いじょう}で 2{倍|ばい} たまるよ！',
  ),
  breakReady: t('label', '{次|つぎ}の {正解|せいかい}で ダメージ<rate>{倍|ばい}'),
  breakAttack: t('bubble', 'ブレイクで ダメージ<rate>{倍|ばい}！'),
  breakBurst: t('label', 'ブレイク ×<rate>'),
  breakHit: t('label', 'ブレイク！'),
  damageTotal: t('label', '{合計|ごうけい}'),
  damageValue: t('label', '<n> ダメージ'),
  damageZero: t('label', '{効|き}かなかった！'),
  attack: t('bubble', '<name>の {攻撃|こうげき}！'),
  /** 2匹以上で攻撃したときの主語 */
  partyAttack: t('bubble', 'みんなの {攻撃|こうげき}！'),
  weaknessHit: t('bubble', '{効果|こうか}{抜群|ばつぐん}！'),
  weaknessRevealed: t('bubble', '{弱点|じゃくてん}は <genre>！'),
  miyaburu: t('bubble', '{見破|みやぶ}った！ {弱点|じゃくてん}は <genre>'),
  enemyAttack: t('bubble', '<monster>の {攻撃|こうげき}！'),
  /** ボスの ためる攻撃（M15 の D2）：ためる番・次の番の強い攻撃・たてで防いだ */
  enemyCharge: t('bubble', '<monster>は {力|ちから}を ためている！'),
  enemyStrong: t('bubble', '<monster>の {強|つよ}い {攻撃|こうげき}！'),
  /** 魔王の単体技。全体技とその予告は BOSS_SWEEP にまとめる */
  maouArrow: t('bubble', '<monster>の {星|ほし}の {矢|や}！'),
  maouCharge: t('bubble', '<monster>は {拳|こぶし}に {力|ちから}を ためている！'),
  maouFist: t('bubble', '<monster>の {竜王|りゅうおう}の こぶし！'),
  shieldBlock: t('bubble', '{守|まも}りの{盾|たて}が {防|ふせ}いだ！'),
  shieldCast: t('bubble', '{守|まも}りの{盾|たて}！ {次|つぎ}の {攻撃|こうげき}を {防|ふせ}ぐ'),
  yobinaoshi: t('bubble', '{呼|よ}び{直|なお}し！ ジャンルが {変|か}わった'),
  heal: t(
    'bubble',
    '{癒|いや}し！ {仲間|なかま}の HPが {合計|ごうけい}で <hp> {回復|かいふく}した',
  ),
  futatsukeshi: t('bubble', '{二|ふた}つ{消|け}し！ {間違|まちが}いを 2つ {消|け}した'),
  betsunomichi: t('bubble', '{別|べつ}の{道|みち}！ {別|べつ}の {問題|もんだい}に {替|か}えた'),
  /** 勝ちの見出し（「まいった」は分かりにくかった。いその選択 2026-12-12：「勝った」。物語の決まりで「倒した」は使わない） */
  defeated: t('bubble', '<monster>に {勝|か}った！'),
  /** ぬしに勝った瞬間の大きな字（上に名前、下に「勝った！」。BossWin.tsx） */
  bossWonName: t('label', '<monster>に'),
  bossWon: t('label', '{勝|か}った！'),
  /** 結果表示の次の札（不正解の後は敵の番。M19、いその案 2026-12-11） */
  enemyTurn: t('bubble', '<monster>の {番|ばん}'),
  /** 次の札の敵の番：敵 → 仲間 の矢印の上の札（狙い。M19、いその指摘 2026-12-11） */
  aimOne: t('label', '{誰|だれ}かに'),
  aimAll: t('label', 'みんなに'),
  aimCover: t('label', '<name>が かばう'),
  aimShield: t('label', '{盾|たて}で {防|ふせ}ぐ'),
  /** 次の札の次へ進む：道の上の札（残り。M19、いその指摘 2026-12-11） */
  roadBoss: t('label', '{次|つぎ}は ボス！'),
  /** 次の札の知恵比べ（敵の番はない。最後の正解の後は仲間になる。M19 の実装レビュー） */
  tutorialNext: t('bubble', '{次|つぎ}の {問題|もんだい}へ'),
  /** ザコを倒した札：顔の下の、上がった Lv（いその案 2026-12-11） */
  gainLevelUp: t('label', 'Lv<level>に アップ！'),
  /** とどめの札の顔の下に重ねる短い札（↑の絵と一緒に。読み上げは gainLevelUp。UI レビュー 2026-12-12） */
  gainLevelShort: t('label', 'Lv<level>'),
  joinNext: t('bubble', '<monster>が {仲間|なかま}に なる！'),
  roadLeftBoss: t('label', 'あと <n>{匹|ひき}で ボス'),
  roadLeftClear: t('label', 'あと <n>{匹|ひき}で クリア'),
  playerDefeated: t('bubble', 'みんな {気絶|きぜつ}した…'),
  /** ザコに勝った結果のまとめの、ボスまでの残り（M3 の D31・10.10） */
  bossAhead: t('bubble', 'あと <n>{匹|ひき}で ボス！'),
  bossNext: t('bubble', 'いよいよ ボスだ！'),
  /** ボスのいないステージで、ステージクリアまでの残り（M13 の D4） */
  stageAhead: t('bubble', 'あと <n>{匹|ひき}で ステージ クリア！'),
  areaCleared: t('bubble', '<area> クリア！'),
  /** コンボの ほめる表示（戦闘中は数字を出さず、しきい値のときだけ。M9 の D13） */
  praise: t('label', '<n> {連続|れんぞく} {正解|せいかい}！'),
  next: t('wide', '{次|つぎ}へ'),
  /** 仲間の スキル（M19 の D7・D11）。<name> は仲間の名前、<skill> は スキルの名前 */
  skillUsed: t('bubble', '<name>の <skill>！'),
  surpriseBox: t('bubble', 'びっくり{箱|ばこ}から <skill>が {出|で}た！'),
  preparedHit: t('bubble', '<skill>が {効|き}いた！'),
  preparedLost: t('bubble', '<skill>の {効果|こうか}が {切|き}れた…'),
  /** 答えたジャンルが、仲間の得意（＋1）／敵の得意（−1。N13） */
  favoriteHit: t('label', '{得意|とくい}！'),
  resisted: t('bubble', 'いまひとつ…'),
  favoriteRevealed: t('bubble', '{得意|とくい}は <genre>！'),
  favorite: t('label', '{得意|とくい}'),
  /** 仲間の窓の「とくい」の欄の説明（M19 の D11。いその指摘で、とくいの意味を書く） */
  favoriteNote: t(
    'note',
    '<genre>で {正解|せいかい}すると この {子|こ}の {力|ちから}が その {攻撃|こうげき}だけ 1 {増|ふ}える',
  ),
  favoriteUp: t('label', '{仲間|なかま}の {得意|とくい}'),
  favoriteDown: t('label', '{敵|てき}の {得意|とくい}'),
  attackRate: t('label', '{攻撃|こうげき} ×<rate>'),
  attackRise: t('label', '{攻撃|こうげき} ×<was> → ×<rate>'),
  retryPower: t('label', 'みんなで もうひとふんばり！'),
  /** 仲間の窓の「スキル」の欄の見出し */
  skillHead: t('label', 'スキル'),
  /** 仲間の窓：スキルが いま使える */
  memberReadyNote: t('label', '{今|いま} {使|つか}えるよ！'),
  /** いそのスキルの窓の2段目の見出し（仲間の窓の「とくい」「スキル」と同じ札） */
  effectHead: t('label', '{効果|こうか}'),
  cooldownHead: t('label', 'クールタイム'),
  favoriteUnknown: t('label', '{得意|とくい} ？'),
  /** 敵の番（N1・全体攻撃・かばう） */
  sweep: t('bubble', '<monster>の {全体|ぜんたい} {攻撃|こうげき}！'),
  /** 全体攻撃の予告（ぬしごとの文がないときの代わり）と、予告の札 */
  sweepWarning: t('bubble', '<monster>は {大技|おおわざ}の {構|かま}えだ！'),
  sweepLabel: t('label', '{全体|ぜんたい} {攻撃|こうげき}が {来|く}る！'),
  /** 全体攻撃の予告中に かばう している子の顔の札（その子が みんなの分を受ける。実装レビュー（GD）の必須2） */
  coverAllLabel: t('label', 'まとめて'),
  /** みとおし で見た、次に ねらわれる子の札（M28。答えるまで残す。幅は受ける量） */
  foreseenLabel: t('label', 'ねらい <low>〜<high>'),
  covered: t('bubble', '<name>が かばった！'),
  fainted: t('bubble', '<name>は {気絶|きぜつ}した！'),
  faintedLabel: t('label', '{気絶|きぜつ}'),
  /** 知恵比べ（N8・D9） */
  tutorialLeft: t('label', 'あと <n>{問|もん}'),
  tutorialPoint: t('bubble', 'あと <n>{問|もん}で {勝|か}ち！'),
  tutorialGiveUp: t('bubble', '<monster>「まいった！」'),
  joined: t('bubble', '<monster>が {仲間|なかま}に なった！'),
  /** 顔の札と、顔を押した窓（D11。仲間は正解の数、いそ は答えた回数で減る。「ターン」の字は出さない） */
  level: t('label', 'Lv<n>'),
  memberWait: t('label', '{正解|せいかい} あと<n>'),
  memberReady: t('label', '{使|つか}える'),
  skillUnavailable: t('label', '{今|いま}は ×'),
  memberFull: t('label', '{技|わざ}{満|まん}タン'),
  questionHead: t('label', '{問題|もんだい}'),
  memberCharged: t('label', '{発動中|はつどうちゅう}'),
  /** 何回も効く ため の残り（みのりの うた・2回 ほしあげ。M23） */
  preparedLeft: t('label', 'あと <n>{回|かい}'),
  memberWaitNote: t('note', 'あと <n>{問|もん} {正解|せいかい}で {使|つか}えるよ'),
  /** <name> は プレイヤーの名前 */
  playerSkills: t('label', '<name>の スキル'),
  skillBothPhases: t('label', 'ジャンル{選|えら}び・{問題|もんだい}が {出|で}たとき'),
  skillTapHint: t('label', 'タップで {効果|こうか}を {見|み}る'),
  skillPick: t('label', 'どの スキルに する？'),
  skillGuide: t(
    'note',
    'スキルを {選|えら}ぶと、ここに {説明|せつめい}が {出|で}るよ。{決|き}めたら「{使|つか}う」を {押|お}そう',
  ),
  skillCount: t('label', '{使|つか}える <n>'),
  skillHeal: t('half', '{回復|かいふく}'),
  skillSupport: t('half', '{支|ささ}え'),
  skillGuard: t('half', '{守|まも}り・{交代|こうたい}'),
  skillGenre: t('half', 'ジャンル'),
  skillQuiz: t('half', '{問題|もんだい}'),
  skillNext: t('half', '{次|つぎ}へ'),
  skillConfirm: t('half', '{確認|かくにん}する'),
  spellWait: t('label', 'あと <n>{問|もん}'),
  /** スキルの札：使った後の待ち */
  spellCooldown: t('label', '{次|つぎ}は <n>{問後|もんご}'),
  spellWaitNote: t('note', 'あと <n>{問|もん} {答|こた}えたら {使|つか}えるよ'),
  use: t('half', '{使|つか}う'),
  back: t('half', '{戻|もど}る'),
  reasonNoEffect: t('label', '{今|いま}は {効|き}き{目|め}が ない'),
  reasonPassive: t('label', '{連|つ}れて いるだけで {効|き}く'),
  spells: t('half', 'スキル'),
  weakness: t('label', '{弱点|じゃくてん}'),
  weaknessUnknown: t('label', '{弱点|じゃくてん} ？'),
  dangerLabel: t('label', '{危|あぶ}ない！'),
  fullHpDangerLabel: t('label', '{一撃|いちげき}に {注意|ちゅうい}！'),
  danger: t('bubble', '{危|あぶ}ない！ スキルの「{癒|いや}し」を {使|つか}おう'),
  /** 危険で、ボスがためていて、たてを唱えられるとき（M15 の D2） */
  dangerCharge: t('bubble', '{危|あぶ}ない！ {守|まも}りの{盾|たて}で {防|ふせ}ごう'),
  /** ボスがためているときの案内（たてを覚えていない／覚えている。M15 の D2） */
  chargeIntro: t(
    'bubble',
    '{強|つよ}い {攻撃|こうげき}が {来|く}る！ HPを {回復|かいふく}して {備|そな}えよう',
  ),
  /** いやしが まだ むだになるとき（HP が多い）は、身構えさせるだけ（M16） */
  chargeBrace: t(
    'bubble',
    '{強|つよ}い {攻撃|こうげき}が {来|く}る！ HPが {減|へ}ったら {回復|かいふく}しよう',
  ),
  chargeShield: t(
    'bubble',
    '{強|つよ}い {攻撃|こうげき}が {来|く}る！ {守|まも}りの{盾|たて}で {防|ふせ}げるよ',
  ),
  /** 窓の上の札（ためている・たてが立っている） */
  chargeLabel: t('label', '{強|つよ}い {攻撃|こうげき}が {来|く}る！'),
  shieldLabel: t('label', '{守|まも}りの{盾|たて}'),
  /** たてで防いだときの、ダメージの数の代わり */
  blocked: t('label', '{防|ふせ}いだ！'),
  reasonShieldUp: t('label', '{守|まも}りの{盾|たて}が {効|き}いて いる'),
  reasonFewGenres: t('label', '{他|ほか}の ジャンルが ない'),
  reasonHpFull: t('label', '{戦|たたか}える {仲間|なかま}は HPが {満|まん}タン'),
  reasonKnown: t('label', '{弱点|じゃくてん}も {得意|とくい}も {分|わ}かって いる'),
  reasonQuestionOnly: t('label', '{問題|もんだい}が {出|で}たら {使|つか}える'),
  reasonUsed: t('label', 'この {問題|もんだい}では もう {使|つか}った'),
  reasonNotNow: t('label', '{今|いま}は {使|つか}えない'),
  reasonSelectOnly: t('label', 'ジャンルを {選|えら}ぶ {前|まえ}に {使|つか}える'),
  reasonPrepared: t('label', '{攻撃|こうげき}の {強化|きょうか}は 1つまで'),
  /** ボスの登場の帯 */
  bossWarn: t('label', 'ボスが {来|く}る！'),
  /** 結果表示の［つぎへ］の上の段：正解の強調 */
  /** 結果の見出しの、正解・残念の横に出す答えの見出し（ユーザーの指摘で、下の段から窓の中へ移した） */
  answer: t('label', '{答|こた}え'),
} as const

/**
 * ぬしの全体攻撃の予告と技の名前（baseId ごと。いその要望 2026-12-11「ボスの特徴が出るような攻撃」）。
 * ないぬしは BATTLE.sweepWarning・BATTLE.sweep を使う
 */
export const BOSS_SWEEP: Readonly<
  Record<string, { readonly warn: TextEntry; readonly attack: TextEntry }>
> = {
  kumagon: {
    warn: t('bubble', '<monster>が {大|おお}きく {腕|うで}を {振|ふ}り{上|あ}げた！'),
    attack: t('bubble', '<monster>の {大暴|おおあば}れ！'),
  },
  // エイゴン（内部の id は oodakon のまま）
  oodakon: {
    warn: t('bubble', '<monster>が {大|おお}きく ひれを {広|ひろ}げた！'),
    attack: t('bubble', '<monster>の {大波|おおなみ}！'),
  },
  shishiou: {
    warn: t('bubble', '<monster>が {大|おお}きく {息|いき}を {吸|す}った！'),
    attack: t('bubble', '<monster>の {炎|ほのお}の {息|いき}！'),
  },
  // トロピケラ（内部の id は kabaron のまま。M23）
  kabaron: {
    warn: t('bubble', '<monster>が {大|おお}きく {足|あし}を {踏|ふ}み{鳴|な}らした！'),
    attack: t('bubble', '<monster>の {地響|じひび}き！'),
  },
  // ユキオサ（M24。赤いマントと、ランタンの下がった杖）
  yukiosa: {
    warn: t('bubble', '<monster>が マントを {大|おお}きく {翻|ひるがえ}した！'),
    attack: t('bubble', '<monster>の {吹雪|ふぶき}おろし！'),
  },
  // ミケオンド（M25。開いた扇子と、ひもの付いた大きな鈴）
  mikeondo: {
    warn: t('bubble', '<monster>が {扇子|せんす}を {広|ひろ}げると、{鈴|すず}が しゃらん！'),
    attack: t('bubble', '<monster>の {鈴|すず}{振|ふ}り {大|おお}{踊|おど}り！'),
  },
  // タクミン（M26。ゴーグルと工具ベルト、ハンマー。絵はまだ無いので、roster の見た目から仮に。絵が届いたら照らす）
  takumin: {
    warn: t('bubble', '<monster>が ハンマーを {高|たか}く {振|ふ}り{上|あ}げた！'),
    attack: t('bubble', '<monster>の ハンマー {連打|れんだ}！'),
  },
  // テンモン（M27。神獣 白澤〔いその決定 2026-12-17〕。絵は正面を向いて伏せた姿。角の上に小さな金の星、丸めがね、星と月の肩掛け）
  tenmon: {
    warn: t(
      'bubble',
      '<monster>が {首|くび}を {高|たか}く {上|あ}げ、{角|つの}の {星|ほし}を {光|ひか}らせた！',
    ),
    attack: t('bubble', '<monster>の {流|なが}れ{星|ぼし}の {雨|あめ}！'),
  },
  // ショカン（M28。赤い長い衣と丸い金の眼鏡、角に金の飾りのある大きな本。絵はまだ無いので、roster と物語の下書きから仮に）
  shokan: {
    warn: t('bubble', '<monster>が {大|おお}きな {本|ほん}を ばさりと {開|ひら}いた！'),
    attack: t('bubble', '<monster>の ページの {嵐|あらし}！'),
  },
  amatsubasa: {
    warn: t('bubble', '<monster>が {両翼|りょうよく}を いっぱいに {広|ひろ}げた！'),
    attack: t('bubble', '<monster>の {雲|くも}を {吹|ふ}き{飛|と}ばす {大風|おおかぜ}！'),
  },
  shizukazuno: {
    warn: t('bubble', '<monster>の {額|ひたい}の {宝石|ほうせき}に {光|ひかり}が {集|あつ}まる！'),
    attack: t('bubble', '<monster>の {氷|こおり}の {嵐|あらし}！'),
  },
  maou: {
    warn: t('bubble', '<monster>が {胸|むね}に {当|あ}てた {拳|こぶし}を ぐっと {握|にぎ}った！'),
    attack: t('bubble', '<monster>の {星|ほし}を ゆらす {一撃|いちげき}！'),
  },
  shizumori: {
    warn: t('bubble', '<monster>の {翼|つばさ}が ざわざわと {鳴|な}りだした！'),
    attack: t('bubble', '<monster>の {木|こ}の{葉|は}の {渦|うず}！'),
  },
  nikoperi: {
    warn: t('bubble', '<monster>が くちばしの {袋|ふくろ}を ぷくっと {膨|ふく}らませた！'),
    attack: t('bubble', '<monster>の おもちゃの {雨|あめ}！'),
  },
  tamategame: {
    warn: t('bubble', '<monster>が {海水|かいすい}を ぐっと {引|ひ}き{寄|よ}せた！'),
    attack: t('bubble', '<monster>の {大渦潮|おおうずしお}！'),
  },
  gouen: {
    warn: t(
      'bubble',
      '<monster>の {五本|ごほん}の しっぽが {一斉|いっせい}に {燃|も}え{上|あ}がった！',
    ),
    attack: t('bubble', '<monster>の {五|いつ}つ{火|び}の {舞|まい}！'),
  },
}
