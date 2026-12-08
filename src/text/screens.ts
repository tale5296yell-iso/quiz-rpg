// 画面ごとの文言（design.md 6.1、M3 の 2.4）。分かち書き。大人が漢字で書く語は漢字＋ふりがな（design.md 4.12）。

import { t } from './entry.ts'

export const COMMON = {
  back: t('wide', '{戻|もど}る'),
  close: t('wide', '{閉|と}じる'),
  next: t('wide', '{次|つぎ}へ'),
  settings: t('half', '{設定|せってい}'),
  loading: t('label', '{読|よ}み{込|こ}み{中|ちゅう}…'),
  /** 演出の再生中に画面をおおう、タップで次へ進めるボタンの読み上げ */
  skip: t('label', 'タップで {進|すす}む'),
  level: t('label', 'Lv<level>'),
  hp: t('label', 'HP <hp>/<maxHp>'),
  mp: t('label', 'MP <mp>/<maxMp>'),
} as const

export const TITLE = {
  gameName: t('label', 'しってる！クエスト'),
  start: t('wide', '{始|はじ}める'),
  /** 大人向け（読み込みの失敗） */
  failed: t(
    'note',
    '{問題|もんだい}を {読|よ}み{込|こ}めません でした。{大人|おとな}の {人|ひと}に {知|し}らせてね',
  ),
} as const

export const SELECT = {
  heading: t('label', 'だれが {遊|あそ}ぶ？'),
  newPlayer: t('wide', '{新|あたら}しく {作|つく}る'),
  cleared: t('label', '<area> クリア'),
} as const

export const CREATE = {
  heading: t('label', '{新|あたら}しい {冒険者|ぼうけんしゃ}'),
  name: t('label', '{名前|なまえ}'),
  nameHint: t('label', '8{文字|もじ} まで'),
  difficulty: t('label', '{難|むずか}しさ'),
  display: t('label', '{文字|もじ}の {表示|ひょうじ}'),
  create: t('wide', 'これで {始|はじ}める'),
} as const

export const MAP = {
  heading: t('label', '{冒険|ぼうけん}の {地図|ちず}'),
  enter: t('wide', '{入|はい}る'),
  continue: t('wide', '{続|つづ}きから'),
  nextArea: t('label', '{次|つぎ}の エリア'),
  comingSoon: t('label', '{準備中|じゅんびちゅう}'),
  clears: t('label', 'クリア <n>{回|かい}'),
  bestCombo: t('label', '{最大|さいだい} コンボ <n>'),
  fewest: t('label', '{最少|さいしょう} <n>{問|もん}'),
  noDamage: t('label', 'ノーダメージ クリア！'),
  changePlayer: t('wide', 'プレイヤーを {変|か}える'),
} as const

export const OUTCOME = {
  defeated: t('bubble', '<monster>を {倒|たお}した！'),
  exp: t('label', '{経験値|けいけんち} +<exp>'),
  levelUp: t('label', 'レベルアップ！ Lv<level>'),
  /** クリアの画面（Lv の数は左の印に出す） */
  levelUpShort: t('label', 'レベルアップ！'),
  growth: t('label', '{最大|さいだい}HP +<hp>　{最大|さいだい}MP +<mp>'),
  nextLevel: t('label', '{次|つぎ}の レベルまで あと <exp>'),
  maxLevel: t('label', '{今|いま}は これが {最高|さいこう} レベル'),
  spellLearned: t('bubble', '{呪文|じゅもん}「<spell>」を {覚|おぼ}えた！'),
  /** クリアの画面で、一度に2つ以上覚えたとき */
  spellsLearnedMany: t('bubble', '{呪文|じゅもん}を <n>つ {覚|おぼ}えた！'),
  noAttack: t(
    'note',
    '{呪文|じゅもん}を {使|つか}っても {敵|てき}の {攻撃|こうげき}は {来|こ}ないよ',
  ),
  weakness: t('label', '{弱点|じゃくてん}：<genre>'),
  weaknessUnknown: t('label', '{弱点|じゃくてん}：？'),
  progress: t('label', '{進|すす}み{具合|ぐあい}'),
  boss: t('label', 'ボス'),
  advance: t('wide', '{次|つぎ}へ {進|すす}む'),
  advanceBoss: t('wide', 'ボスに {挑|いど}む'),
  areaCleared: t('bubble', '<area> クリア！'),
  firstClear: t('label', '{初|はじ}めての クリア！'),
  newRecord: t('label', '{新記録|しんきろく}！'),
  recordNoDamage: t('label', 'ノーダメージ クリア'),
  bestiary: t('bubble', '{図鑑|ずかん} <met>/<total>　{弱点|じゃくてん} {発見|はっけん} <known>'),
  /** クリアの記録の3つの枠の見出し（M9 の D11。ユーザーの指摘で作り直した画面では、図鑑・コンボ・クリアまでの問題数） */
  gridBestiary: t('label', '{図鑑|ずかん}'),
  gridCombo: t('label', '{最大|さいだい} コンボ'),
  gridFewest: t('label', 'クリアまで'),
  questionsUnit: t('label', '{問|もん}'),
} as const

export const DEFEAT = {
  lost: t('bubble', 'やられて しまった…'),
  bossHpLeft: t('label', 'ボスの {残|のこ}り HP <hp>'),
  keepGrowth: t('note', 'レベルと {経験値|けいけんち}は {減|へ}らないよ'),
  /** ボスに負けても経験値をもらえたとき（「負けても育った」を因果で伝える） */
  expFromBoss: t('bubble', '{戦|たたか}った ぶん {経験値|けいけんち}を もらえた！'),
  retryBoss: t('wide', 'もう{一度|いちど} ボスへ'),
  walk: t('wide', '{入口|いりぐち}から {鍛|きた}える'),
  restart: t('wide', 'もう{一度|いちど} {初|はじ}めから'),
  exit: t('wide', 'エリアを {出|で}る'),
  recommended: t('label', 'おすすめ'),
  suggestRelaxed: t('bubble', '{難|むずか}しさを「のんびり」に してみる？'),
  toRelaxed: t('wide', 'のんびりに する'),
  relaxedDone: t('label', '「のんびり」に したよ'),
} as const

export const AFTER_CLEAR = {
  heading: t('label', '{続|つづ}きは {準備中|じゅんびちゅう}！'),
  body: t('note', '{新|あたら}しい エリアを {作|つく}って いるよ。{待|ま}っててね'),
  /** もう一度遊ぶ理由（図鑑と記録） */
  replayHint: t(
    'note',
    '{図鑑|ずかん}を {埋|う}めたり、{記録|きろく}に {挑戦|ちょうせん} したり しよう！',
  ),
  again: t('wide', 'もう{一度|いちど} <area>へ'),
  toMap: t('wide', '{地図|ちず}へ'),
} as const

export const SETTINGS = {
  heading: t('label', '{設定|せってい}'),
  difficulty: t('label', '{難|むずか}しさ'),
  difficultyNote: t('label', '{次|つぎ}の {戦|たたか}いから {変|か}わるよ'),
  display: t('label', '{文字|もじ}の {表示|ひょうじ}'),
  /** 効果音の ON/OFF（端末の設定。M9 の D7） */
  sound: t('label', '{効果音|こうかおん}'),
  soundOn: t('half', 'あり'),
  soundOff: t('half', 'なし'),
  toTitle: t('wide', 'タイトルへ'),
  /** 撤退（戦闘中も。M3 の D32） */
  exitArea: t('wide', 'エリアを {出|で}る'),
  exitTitle: t('label', 'エリアを {出|で}る？'),
  exitConfirm: t(
    'note',
    '{出|で}ると {進|すす}み{具合|ぐあい}は {最初|さいしょ}から。レベルと {経験値|けいけんち}は {減|へ}らないよ',
  ),
  exitStay: t('wide', '{冒険|ぼうけん}を {続|つづ}ける'),
  exitLeave: t('half', '{出|で}る'),
  /** 撤退の確かめに、保存できているときだけ足す（M4 の D11） */
  exitResume: t('note', 'やめる ときは {出|で}なくて いいよ。{次|つぎ}も ここから {遊|あそ}べるよ'),
  /** 保存できているときだけ（M4 の D11） */
  autoSave: t('note', '{冒険|ぼうけん}は {自動|じどう}で セーブ されるよ'),
  /** ファイルに書き出す（大人向けの欄。M4 の D7） */
  export: t('wide', 'ファイルに {書|か}き{出|だ}す'),
  exported: t('bubble', 'ファイルに {書|か}き{出|だ}したよ'),
  /** 絵の出どころ（大人向けの欄。生成 AI の絵を人が描いたと偽らない。M8 の D2） */
  artCredit: t('note', '{絵|え}は {画像|がぞう}{生成|せいせい} AI（Gemini）で {作|つく}りました'),
} as const

/** 保存の知らせ（M4 の 2.6）。子ども向けの1行と、大人向けの小さい行 */
export const STORAGE = {
  forAdults: t('label', '{大人|おとな}の {人|ひと}へ'),
  unavailableKid: t('bubble', 'とじると {最初|さいしょ}からに なるよ'),
  unavailableAdult: t(
    'note',
    'ページを {読|よ}み{込|こ}み{直|なお}すか、プライベート ブラウズを やめてください',
  ),
  unavailableExport: t(
    'note',
    'とじる {前|まえ}に {設定|せってい}から ファイルに {書|か}き{出|だ}せます',
  ),
  writeFailedKid: t('bubble', '{保存|ほぞん} できなかったよ'),
  // Safari の接続の切れは、開き直して1回書き直しても直らなければ、読み込み直しが効く（M6 の D7）
  writeFailedAdult: t(
    'note',
    'ページを {読|よ}み{込|こ}み{直|なお}すか、{空|あ}き{容量|ようりょう}を {確|たし}かめてください',
  ),
  skipped: t(
    'note',
    '{読|よ}めない データが あります。{大人|おとな}の {人|ひと}に {知|し}らせてね',
  ),
  runDropped: t('note', '{冒険|ぼうけん}は {入口|いりぐち}からに なったよ。レベルは そのままだよ'),
} as const

/** ファイルからの読み込み（M4 の 2.7） */
export const IMPORT = {
  button: t('wide', 'ファイルから {読|よ}み{込|こ}む'),
  failed: t('note', 'この ファイルは {読|よ}み{込|こ}めません'),
  newer: t(
    'note',
    '{新|あたら}しい {版|はん}の データです。ページを {読|よ}み{込|こ}み{直|なお}してね',
  ),
  tooLarge: t('note', 'ファイルが {大|おお}きすぎます'),
  overwriteTitle: t('bubble', '<name>の データを {上書|うわが}き する？'),
  now: t('note', 'いま：Lv<level>（<date>）'),
  incoming: t('note', '{読|よ}み{込|こ}む：Lv<level>（<date>）'),
  unreadable: t('note', 'この {端末|たんまつ}の データは {読|よ}めません'),
  older: t('note', '{今|いま}より {前|まえ}の データだよ'),
  cancel: t('wide', 'やめる'),
  overwrite: t('half', '{上書|うわが}き する'),
  done: t('bubble', '<name>の データを {読|よ}み{込|こ}んだよ'),
} as const
