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
  growth: t('label', '{最大|さいだい}HP +<hp>　{最大|さいだい}MP +<mp>'),
  nextLevel: t('label', '{次|つぎ}の レベルまで あと <exp>'),
  maxLevel: t('label', '{今|いま}は これが {最高|さいこう} レベル'),
  spellLearned: t('bubble', '{呪文|じゅもん}「<spell>」を {覚|おぼ}えた！'),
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
  exit: t('wide', 'エリアを {出|で}る'),
  areaCleared: t('bubble', '<area> クリア！'),
  firstClear: t('label', '{初|はじ}めての クリア！'),
  newRecord: t('label', '{新記録|しんきろく}！'),
  recordCombo: t('label', '{最大|さいだい} コンボ <n>'),
  recordFewest: t('label', 'クリアまで <n>{問|もん}'),
  recordNoDamage: t('label', 'ノーダメージ クリア'),
  bestiary: t('bubble', '{図鑑|ずかん} <met>/<total>　{弱点|じゃくてん} {発見|はっけん} <known>'),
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
} as const
