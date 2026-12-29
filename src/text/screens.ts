// 画面ごとの文言（design.md 6.1、M3 の 2.4）。分かち書き。大人が漢字で書く語は漢字＋ふりがな（design.md 4.12）。

import { type TextEntry, t } from './entry.ts'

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
} as const

export const TITLE = {
  /** ゲーム名（M10 でユーザーが決めた。公開の URL・保存の名前は shitteru-quest のまま） */
  gameName: t('label', 'ISO QUEST'),
  /** サブタイトル（クイズの要素。仮。ユーザーが変えてよい） */
  subtitle: t('label', 'クイズで {戦|たたか}う {大冒険|だいぼうけん}'),
  start: t('wide', '{始|はじ}める'),
  /** 大人向け（読み込みの失敗） */
  failed: t(
    'note',
    '{問題|もんだい}を {読|よ}み{込|こ}めません でした。{大人|おとな}の {人|ひと}に {知|し}らせてね',
  ),
} as const

export const SELECT = {
  heading: t('label', '{誰|だれ}が {遊|あそ}ぶ？'),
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

/** 冒険の地図（M10 の D1・D4・D5・D6） */
export const MAP = {
  heading: t('label', '{冒険|ぼうけん}の {地図|ちず}'),
  /** 上の帯 */
  status: t('label', 'ステータスを {見|み}る'),
  zukan: t('half', '{図鑑|ずかん}'),
  /** タイトルへ戻る（ユーザーの要望） */
  home: t('half', 'タイトル'),
  /** 入り口の札 */
  here: t('label', '{今|いま}ここ'),
  /** 地図を動かした後に、いまここ へ戻るボタン（M14 の D5） */
  backToHere: t('label', '{今|いま}ここへ'),
  /** 初めて地図を開いた回だけ出す（M14 の D5） */
  dragHint: t('label', '{指|ゆび}で {動|うご}かせるよ'),
  soon: t('label', '{準備中|じゅんびちゅう}'),
  locked: t('label', 'まだ {行|い}けない'),
  /** まだ行けない入り口の名前（すべて伏せる。M14 の D13） */
  unknown: t('label', '？？？'),
  /** はじめてクリアした後、次の入り口の雲が晴れたときの札（M14 の D13） */
  revealed: t('label', '{道|みち}が つながった！'),
  /** 看板の王冠の数（読み上げ。M14 の D14） */
  crowns: t('label', '{王冠|おうかん} <got>/<total>'),
  /** エリアの窓 */
  enter: t('half', '{行|い}く！'),
  replay: t('half', 'もう{一度|いちど} {行|い}く'),
  continue: t('half', '{続|つづ}きから'),
  /** テーマの一言（M10 の D4 で B。エリアの theme のジャンルから作る）。ジャンルが2つでも1行に収まるように短く（M18 の後の実機の指摘。ヒントの T1 と同じ言い方） */
  mixedWeaknesses: t('bubble', '{弱点|じゃくてん}は みんな ばらばらだよ'),
  theme: t('bubble', '<genre>に {弱|よわ}い {敵|てき}が {多|おお}いよ'),
  recordClears: t('label', 'クリア'),
  recordCombo: t('label', '{最大|さいだい} コンボ'),
  /** 何問でクリアしたか（いちばん少ない数。ユーザーの指摘で「クリアまでの問題」から改めた） */
  recordFewest: t('label', '{何|なん}{問|もん}で クリア'),
  recordZukan: t('label', '{図鑑|ずかん}'),
  soonBody: t(
    'note',
    'この {先|さき}は {準備中|じゅんびちゅう}だよ。もう {少|すこ}し {待|ま}っててね',
  ),
  lockedBody: t('note', 'まだ {行|い}けないよ。<area>の ぬしに {勝|か}つと {道|みち}が つながるよ'),
  /** 1つ前のエリアも まだ作っていないとき（ない ぬしを探させない。実装レビューの推奨） */
  lockedFar: t('note', 'まだ {行|い}けないよ。この {先|さき}は {準備中|じゅんびちゅう}だよ'),
  /** クリアした直後に地図の上に1回出す（D6） */
  // はじめてのクリアだけ。「クリア！」はクリアの画面で出したので、次のエリアを主役にする（M20）
  clearedSoonTitle: t('bubble', '{次|つぎ}の エリアは {準備中|じゅんびちゅう}だよ'),
  clearedSoonBody: t('note', '{待|ま}っててね'),
  /** 次のエリアが遊べるとき（M16） */
  clearedOpenTitle: t('bubble', '{次|つぎ}は <area>！'),
  // この札を閉じてから雲が晴れて、道が つながる。「行けるように なった」と先に言わない（いその指摘 2026-12-14）
  clearedOpenBody: t('note', '{新|あたら}しい {道|みち}が {見|み}えて くるよ'),
  /** 前からクリアしていたプレイヤーへの知らせ（M16 の D4） */
  areaOpenTitle: t('bubble', '<area>に {行|い}けるように なった！'),
  areaOpenBody: t('note', '{入|い}り{口|ぐち}を {押|お}すと ステージを {選|えら}べるよ'),
  changePlayer: t('wide', 'プレイヤーを {変|か}える'),
  /** 上の帯の主人公の札（M19：いそ は HP・Lv を持たない） */
  companions: t('label', '{仲間|なかま} <n>{匹|ひき}'),
} as const

/** ステージ一覧とステージクリアの画面（M13 の D4） */
export const STAGE = {
  report: t('label', '{王冠|おうかん}と {成長|せいちょう}の{記録|きろく}'),
  growth: t('label', '{仲間|なかま}の{成長|せいちょう}'),
  whistleReady: t('label', '{笛|ふえ}で {仲間|なかま}を{呼|よ}べるよ'),
  /** ステージの札・見出し */
  name: t('label', 'ステージ <n>'),
  bossStage: t('label', 'ボスの ステージ'),
  /** カードの下の行：まだクリアしていない・まだ行けない */
  notCleared: t('label', 'まだ クリア して いないよ'),
  locked: t('label', '{前|まえ}の ステージを クリアしてね'),
  /** カードの下の行：記録（何問でクリアしたか・最大コンボ） */
  rowFewest: t('label', '<n>{問|もん}で クリア'),
  rowCombo: t('label', 'コンボ <n>'),
  /** カードの札：次に遊ぶステージ・続きのあるステージ */
  nextBadge: t('label', '{次|つぎ}は ここ'),
  hereBadge: t('label', '{続|つづ}き'),
  /** ミッション（王冠3つ。M13 の 7.2） */
  missionNoMiss: t('label', '{間違|まちが}えずに クリア'),
  missionQuick: t('label', '<n>{問|もん} {以内|いない}で クリア'),
  missionCombo: t('label', 'コンボ <n>を {出|だ}す'),
  missionWeakness: t('label', '{弱点|じゃくてん}で <n>{回|かい} {攻撃|こうげき}'),
  missionStars: t('label', '★<s> {以上|いじょう}に <n>{問|もん} {正解|せいかい}'),
  missionGenre: t('label', '<genre>に <n>{問|もん} {正解|せいかい}'),
  missionVariety: t('label', '<n>{種類|しゅるい}の ジャンルで {正解|せいかい}'),
  missionSkill: t('label', '{仲間|なかま}の スキルを <n>{回|かい} {使|つか}う'),
  missionKeepHp: t('label', 'HPを {半分|はんぶん} {残|のこ}して クリア'),
  /** ミッションの見出し（選んだカードの下） */
  missionsHead: t('label', 'ミッション'),
  /** ステージの札の記録の見出し */
  journalGoals: t('label', '<n> / <total> {達成|たっせい}'),
  journalBest: t('label', '{自己|じこ}ベスト'),
  journalFewest: t('label', '{最少|さいしょう} <n>{問|もん}'),
  journalCombo: t('label', '{最大|さいだい} <n>コンボ'),
  journalChange: t('label', '{入|い}れ{替|か}え'),
  recordsHead: t('label', '{記録|きろく}'),
  /** ステージの札（カードを押すと開く）の始めるボタン */
  start: t('half', 'スタート！'),
  switchTitle: t('label', 'ステージを {変|か}える？'),
  switchCurrent: t('label', '{途中|とちゅう}の ステージ'),
  switchWarning: t(
    'note',
    'この ステージの {続|つづ}きが {消|き}えるよ。レベルや クリアの {記録|きろく}は {残|のこ}るよ',
  ),
  switchGo: t('half', '{変|か}えて {始|はじ}める'),
  pendingResult: t('note', '{先|さき}に {勝負|しょうぶ}の {結果|けっか}を {見|み}てね'),
  /** ステージの札の「つれていく 仲間」（M19 の D10。押して3匹まで選ぶ） */
  partyHead: t('label', '{連|つ}れていく {仲間|なかま}'),
  partyCount: t('label', '<n>/<max>'),
  /** 顔ぶれが空（［スタート！］の代わり） */
  partyEmpty: t('label', '{仲間|なかま}を {選|えら}んでね'),
  /** 満員で別の子を押したとき（選んでいる子が光る） */
  partyFull: t('bubble', '<max>{匹|ひき}まで！ {誰|だれ}かを {外|はず}してから {選|えら}んでね'),
  /** 顔ぶれを選ぶ窓：長押しで詳しい窓が開く案内（いその指摘 2026-12-12） */
  pickHoldHint: t('label', '{長押|ながお}しで {詳|くわ}しく {見|み}られるよ'),
  pickSlot: t('label', '{仲間|なかま}を {選|えら}ぶ'),
  orderLevel: t('half', 'レベル{順|じゅん}'),
  orderRecommend: t('half', 'おすすめ'),
  recommendMark: t('label', 'おすすめ'),
  weakMark: t('label', 'まだ {弱|よわ}い'),
  /** ぬしのステージで、その ぬし本人（連れていけない。story.md 14.3 の T1） */
  watchMark: t('label', '{今日|きょう}は {見|み}てるよ'),
  pickSaved: t('label', '{選|えら}ぶと すぐに {変|か}わるよ'),
  pickOnce: t('label', '{今回|こんかい}の {修行|しゅぎょう}だけ'),
  pickRemove: t('label', '{外|はず}す'),
  pickOpen: t('label', '{空|あ}き'),
  pickAdd: t('label', '{選|えら}ぶ'),
  pickJoined: t('label', '{選択中|せんたくちゅう}'),
  pickLimit: t('label', '{先|さき}に 1{匹|ひき} {外|はず}してね'),
  goal: t('label', '{目標|もくひょう}'),
  /** ミッションの札を開くボタンの読み上げ（戦闘・フィールドの王冠の札） */
  missionsOpen: t('label', 'ミッションを {見|み}る'),
  /** 道中の進み具合（王冠はクリアしたときに決まる） */
  progressCount: t('label', '<n>/<total>'),
  progressMet: t('label', '{達成|たっせい}！'),
  progressLeft: t('label', 'あと <n>{問|もん}'),
  progressOver: t('label', '{残念|ざんねん}'),
  progressNoMissOk: t('label', '{今|いま}の ところ ◯'),
  progressHpOk: t('label', '{今|いま}の HPなら ◯'),
  progressHpLow: t('label', 'HPを {回復|かいふく}しよう'),
  /** 数えるミッションを満たした瞬間の知らせ */
  metToast: t('label', 'ミッション {達成|たっせい}！'),
  /** 道中の札の下の一言 */
  progressNote: t('note', '{王冠|おうかん}は ステージを クリアすると もらえるよ'),
  /** ステージクリアの画面で、新しく取った王冠の札 */
  missionNew: t('label', 'ゲット！'),
  /** カードの王冠の読み上げ */
  crownsLabel: t('label', '{王冠|おうかん} <n>{個|こ}'),
  /**
   * カードの目安 Lv（M25 の D6）：プレイヤーの難易度の目安と、同じ物差しの今の顔ぶれの平均 Lv を並べる。
   * 足りなくても色や「！」で責めない（Q4）
   */
  guideLevel: t('label', '{目安|めやす} Lv <n>'),
  partyLevel: t('label', '{今|いま}の {仲間|なかま} Lv <n>'),
  /** 錠の札の読み上げ */
  lockedMark: t('label', 'まだ {行|い}けない'),
  clearedMark: t('label', 'クリア {済|ず}み'),
  noDamageMark: t('label', 'ノーダメージ'),
  /** 一覧の下のボタン */
  back: t('half', '{地図|ちず}へ'),
  /** 進み具合の帯の最後の旗の読み上げ */
  clearMark: t('label', 'ステージ クリア'),
  /** ステージクリアの画面 */
  cleared: t('bubble', 'ステージ <n> クリア！'),
  nextStage: t('wide', '{次|つぎ}の ステージへ'),
  toList: t('wide', 'ステージ {一覧|いちらん}へ'),
  /** はじめてのステージクリアで1回だけ（M13 の D4） */
  healTip: t('note', 'ステージを クリアすると {仲間|なかま}の HPが {元|もと}に {戻|もど}るよ'),
} as const

/** まだ作っていないエリアの名前（地図の入り口。art.json の spots の仮の ID。design.md 4.11 の案） */
export const MAP_UPCOMING: Readonly<Record<string, TextEntry>> = {}

/** ステータスの画面（M10 の C7） */
export const STATUS = {
  heading: t('label', 'ステータス'),
  cleared: t('label', 'クリア'),
  rare: t('label', 'レア'),
  exp: t('label', '{経験値|けいけんち}'),
  spells: t('label', '<name>の スキル'),
  /** まだ覚えていないスキル（ぬしを倒した数で覚える。N7） */
  notYet: t('label', 'ぬし <n>{体|たい}に {勝|か}つと {覚|おぼ}える'),
  members: t('label', '{仲間|なかま}'),
  /** 前回つれていった子の札 */
  inParty: t('label', '{連|つ}れている'),
  zukan: t('label', '{図鑑|ずかん}'),
  weaknessFound: t('label', '{弱点|じゃくてん} {発見|はっけん}'),
  bestCombo: t('label', '{最大|さいだい} コンボ'),
} as const

/** 図鑑の画面（M10 の D10） */
export const ZUKAN = {
  heading: t('label', 'モンスター {図鑑|ずかん}'),
  weaknessCount: t('label', '{弱点|じゃくてん} <known>'),
  /** エリアの見出しの仲間の数（いその要望 2026-12-12） */
  mateCount: t('label', '{仲間|なかま} <n>/<total>'),
  unseen: t('label', '？？？'),
  unseenTap: t('bubble', 'まだ {出会|であ}って いないよ'),
  defeatedCount: t('label', '{勝|か}った {数|かず} <n>'),
  descLocked: t('note', '{弱点|じゃくてん}が {分|わ}かると {説明|せつめい}が {読|よ}めるよ'),
  /** レアモンスター（M16 の D3）：金の枠の札、エリアの見出しの数、出会う前に押したとき */
  rareTag: t('label', '{珍|めずら}しい'),
  rareCount: t('label', 'レア <met>/<total>'),
  rareUnseenTap: t('bubble', 'めったに {出会|であ}えない モンスター。どこかで {会|あ}えるかも'),
} as const

export const OUTCOME = {
  /** 勝ちの見出し（「まいった」は分かりにくかった。いその選択 2026-12-12：「勝った」。物語の決まりで「倒した」は使わない） */
  defeated: t('bubble', '<monster>に {勝|か}った！'),
  /** レアモンスターを倒したとき（M16 の D3）：メッセージ欄の見出しと、勝利の画面の札 */
  rareDefeated: t('bubble', '{珍|めずら}しい モンスターに {勝|か}った！'),
  rareBadge: t('label', '{珍|めずら}しい！'),
  exp: t('label', '{経験値|けいけんち} +<exp>'),
  levelUp: t('label', 'レベルアップ！ Lv<level>'),
  /** クリアの画面（Lv の数は左の印に出す） */
  levelUpShort: t('label', 'レベルアップ！'),
  /** 戦闘画面のザコの勝利のまとめ（結果表示と同じ「札＋金の値」の形） */
  expTag: t('label', '{経験値|けいけんち}'),
  expValue: t('label', '+<exp>'),
  /** とどめの札の かけらの絵の下の数（経験値の +N と形をそろえる。UI レビュー 2026-12-12） */
  shardsValue: t('label', '+<n>'),
  levelTag: t('label', 'レベル'),
  levelValue: t('label', 'Lv<level>に アップ！'),
  growth: t('label', '{最大|さいだい}HP +<hp>'),
  /** 仲間の レベルアップ（M19 の D12。仲間ごとに1行） */
  memberLevelUp: t('label', '<monster> Lv<level>に アップ！'),
  /** 2匹以上が同時に上がったときの見出し（顔を横に並べる） */
  levelUpMany: t('label', 'レベル アップ！'),
  bossLevelUp: t('label', 'Lvアップ！'),
  /** 顔の下の一言：スキルが進化した（N12。短く） */
  evolvedShort: t('label', 'スキル{進化|しんか}！'),
  /** Lv25 で スキルが 進化した（N12。M20 で Lv10 → 25、いその決定） */
  evolved: t('label', 'スキルが {強|つよ}く なった！'),
  /** 進化した名前（K9）：「スキルが またすぐ 2倍に なった！」 */
  evolvedTo: t('bubble', 'スキルが <newSkill>に なった！'),
  /** ぬしの技の進化（名前の「大いなる」だけでは伝わらないので1行足す。K9 のレビュー） */
  evolvedFaster: t('label', '{早|はや}く {使|つか}える ように なった'),
  nextLevel: t('label', '{次|つぎ}の レベルまで あと <exp>'),
  maxLevel: t('label', '{今|いま}は これが {最高|さいこう} レベル'),
  /** 2匹以上を横に並べるときの短い形（名前の下に棒、その下に この一言） */
  nextLevelShort: t('label', 'あと <exp>'),
  maxLevelShort: t('label', '{最高|さいこう} レベル'),
  spellLearned: t('bubble', 'スキル「<spell>」を {覚|おぼ}えた！'),
  /** クリアの画面で、一度に2つ以上覚えたとき */
  spellsLearnedMany: t('bubble', 'スキルを <n>つ {覚|おぼ}えた！'),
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
  /** ぬしのクリアの画面（M20 の作り直し）：エリアの名前の下に大きく */
  clearWord: t('label', 'クリア！'),
  newSpell: t('label', '{新|あたら}しい スキル！'),
  spellEvolved: t('label', 'スキルが {進化|しんか}した！'),
  fasterSpell: t(
    'note',
    'もう {一度|いちど} {使|つか}うまでに {答|こた}える {問題|もんだい}が、<from>{問|もん}から <to>{問|もん}に {減|へ}った！',
  ),
  toMap: t('label', '{地図|ちず}へ'),
  recordCombo: t('label', '{最大|さいだい} コンボ <n>'),
  recordFewest: t('label', '<n>{問|もん}で クリア'),
  firstClear: t('label', '{初|はじ}めての クリア！'),
  newRecord: t('label', '{新記録|しんきろく}！'),
  recordNoDamage: t('label', 'ノーダメージ クリア'),
  bestiary: t('bubble', '{図鑑|ずかん} <met>/<total>　{弱点|じゃくてん} {発見|はっけん} <known>'),
} as const

/** 修行と 金の はね（M21 の D4・D5。案内2つは いその決定：story.md 14.3 の T4） */
export const TRAINING = {
  name: t('label', '{修行|しゅぎょう}'),
  resume: t('label', '{修行|しゅぎょう}の {続|つづ}き'),
  /** 持っている数（ボタン・札） */
  feathers: t('label', '{金|きん}の はね <n>{枚|まい}'),
  feathersLabel: t('label', '{金|きん}の はね'),
  /** クリアの画面で もらった数 */
  gained: t('label', '{金|きん}の はね +<n>'),
  /** 経験値・かけらと並べて1段に収めるときの短い形 */
  gainedShort: t('label', 'はね +<n>'),
  runBlocked: t('label', '{続|つづ}きを {終|お}えてね'),
  noFeathers: t('label', 'クリアで 1{枚|まい}'),
  /** 修行の途中に、ステージの札を開いたとき */
  runFirst: t('bubble', '{修行|しゅぎょう}の {続|つづ}きを {終|お}えてからね'),
  formsHead: t('label', '{誰|だれ}に {会|あ}えるかな？'),
  cost: t('label', '{金|きん}の はねを 1{枚|まい} {使|つか}うよ'),
  have: t('label', '（{今|いま} <n>{枚|まい}）'),
  cleared: t('label', '{修行|しゅぎょう} {終|お}わり！'),
  again: t('wide', 'もう{一度|いちど} {修行|しゅぎょう}'),
  againLeft: t('label', '{金|きん}の はね あと <n>{枚|まい}'),
  /** 途中で出るときの確かめ */
  exitConfirm: t(
    'note',
    '{出|で}ると {修行|しゅぎょう}は {終|お}わり。{金|きん}の はねは {戻|もど}らないよ',
  ),
  exitTitle: t('label', '{修行|しゅぎょう}を やめる？'),
  exitStay: t('wide', '{修行|しゅぎょう}を {続|つづ}ける'),
  /** 負けの画面 */
  retry: t('wide', 'もう{一度|いちど} {挑戦|ちょうせん}'),
  retryNote: t('note', '{次|つぎ}は {負|ま}けた {相手|あいて}から だよ'),
  wonCount: t('label', 'この {修行|しゅぎょう}で <n>{匹|ひき}に {勝|か}った'),
  /** はじめて 金の はねを もらった後（ぬしに勝つ前） */
  featherFirst: t(
    'guide',
    '{金|きん}の はねを ためておくと、ぬしに {勝|か}った {後|あと}、ひなが {手合|てあ}わせ してくれるよ',
  ),
  /** ぬしに勝った後の、はじめての地図 */
  openTip: t('guide', '{金|きん}の はねを {持|も}っていくと、ひなが {手合|てあ}わせ してくれるよ'),
  openPlace: t('guide', '<area>の ステージ {一覧|いちらん}で {修行|しゅぎょう} できるよ'),
  openOk: t('wide', '{分|わ}かった！'),
  /** 地図の入り口の印（読み上げ） */
  mapMark: t('label', '{修行|しゅぎょう} できる'),
  /** 図鑑の最後のページ（K2） */
  zukanHead: t('label', '{金|きん}の ひな'),
  zukanNote: t(
    'guide',
    '「{金|きん}の ひなには、おれも {世話|せわ}に なった。いつか {王|おう}に なるそうだ」',
  ),
  zukanFrom: t('label', '{父|とう}さんの {書|か}き{込|こ}み'),
} as const

export const DEFEAT = {
  lost: t('bubble', 'やられて しまった…'),
  bossHpLeft: t('label', 'ボスの {残|のこ}り HP <hp>'),
  /** 敗北の画面の主役（M15 の D8）：ボスは「ここまで 削った」のバー、ザコはそのステージで倒した数 */
  dealt: t('label', 'ここまで {削|けず}った！'),
  zakoDefeated: t('label', 'この ステージで <n>{匹|ひき}に {勝|か}った'),
  keepGrowth: t('note', 'レベルと {経験値|けいけんち}は {減|へ}らないよ'),
  /** ボスに負けても経験値をもらえたとき（「負けても育った」を因果で伝える） */
  expFromBoss: t('bubble', '{戦|たたか}った {分|ぶん}の {経験値|けいけんち}を もらえた！'),
  partyHint: t('note', '{攻|せ}めと {守|まも}りの スキルを {組|く}み{合|あ}わせてみよう'),
  whistleHint: t('note', '{呼|よ}び{笛|ぶえ}で {仲間|なかま}を {呼|よ}んでみよう'),
  levelHint: t('note', '{前|まえ}の ステージで {仲間|なかま}の レベルを {上|あ}げてみよう'),
  retryBoss: t('wide', 'もう{一度|いちど} ボスへ'),
  /** ボスに負けた後：最後のステージの頭から（M13 の D3。「入口から 鍛える」の場所） */
  walk: t('wide', '{最後|さいご}の ステージの {初|はじ}めから'),
  /** ザコに負けた後：今のステージの頭から（M13 の D3） */
  restart: t('wide', 'ステージの {初|はじ}めから'),
  exit: t('wide', 'エリアを {出|で}る'),
  recommended: t('label', 'おすすめ'),
  retryPower: t('label', 'ボスに {勝|か}つまで {攻撃|こうげき} ×<rate>'),
  suggestRelaxed: t('bubble', '{難|むずか}しさを「のんびり」に してみる？'),
  toRelaxed: t('wide', 'のんびりに する'),
  relaxedDone: t('label', '「のんびり」に したよ'),
} as const

export const SETTINGS = {
  heading: t('label', 'メニュー'),
  rename: t('wide', '{名前|なまえ}を {変|か}える'),
  newName: t('label', '{新|あたら}しい {名前|なまえ}'),
  useName: t('wide', 'この {名前|なまえ}に する'),
  nameLength: t('note', '1〜8{文字|もじ}で {入|い}れてね'),
  nameSymbol: t('note', '{使|つか}えない {記号|きごう}が あるよ'),
  battleSpeed: t('label', '{攻撃|こうげき}の {速|はや}さ'),
  battleSpeedNote: t('label', '{仲間|なかま}と {敵|てき}の {演出|えんしゅつ}だけ'),
  standardBattle: t('half', '{標準|ひょうじゅん}'),
  fastBattle: t('half', '2{倍速|ばいそく}'),
  difficulty: t('label', '{難|むずか}しさ'),
  difficultyNote: t('label', '{次|つぎ}の {戦|たたか}いから {変|か}わるよ'),
  display: t('label', '{文字|もじ}の {表示|ひょうじ}'),
  /** BGM の ON/OFF（端末の設定。設定の窓だけで切り替える） */
  bgm: t('label', '{音楽|おんがく}'),
  /** 効果音の ON/OFF（端末の設定。M9 の D7） */
  sound: t('label', '{効果音|こうかおん}'),
  soundOn: t('half', 'あり'),
  soundOff: t('half', 'なし'),
  returnToMap: t('wide', '{地図|ちず}に {戻|もど}る'),
  resumeNote: t('label', '{続|つづ}きから {遊|あそ}べるよ'),
  quitStage: t('wide', 'ステージを やめる'),
  discardNote: t('label', 'この ステージの {続|つづ}きは {消|き}えるよ'),
  /** 修行からの撤退 */
  exitArea: t('wide', 'エリアを {出|で}る'),
  exitAreaSub: t('label', '{地図|ちず}に {戻|もど}る'),
  /** 地図などから開いたとき */
  changePlayerSub: t('label', '{他|ほか}の {人|ひと}と {交代|こうたい}'),
  /** タイトルへ（地図の上の帯から、メニューの窓へ移した。UI レビュー 2026-12-12） */
  toTitle: t('wide', 'タイトルに {戻|もど}る'),
  toTitleSub: t('label', '{始|はじ}めの {画面|がめん}へ'),
  exitTitle: t('label', 'ステージを やめる？'),
  exitConfirm: t(
    'note',
    'やめると この ステージは {初|はじ}めから。レベルと {経験値|けいけんち}は {減|へ}らないよ',
  ),
  exitStay: t('wide', '{冒険|ぼうけん}を {続|つづ}ける'),
  exitLeave: t('half', '{出|で}る'),
  quit: t('half', 'やめる'),
  /** 撤退の確かめに、保存できているときだけ足す（M4 の D11） */
  exitResume: t('note', 'やめる ときは {出|で}なくて いいよ。{次|つぎ}も ここから {遊|あそ}べるよ'),
  /** 保存できているときだけ（M4 の D11） */
  autoSave: t('note', '{冒険|ぼうけん}は {自動|じどう}で セーブ されるよ'),
  /** ファイルに書き出す（大人向けの欄。M4 の D7） */
  previewQuestion: t(
    'note',
    'おためしの クイズが {終|お}わってから、ファイルに {書|か}き{出|だ}してね。',
  ),
  export: t('wide', 'ファイルに {書|か}き{出|だ}す'),
  exported: t('bubble', 'ファイルに {書|か}き{出|だ}したよ'),
  /** 絵の出どころ（大人向けの欄。生成 AI の絵を人が描いたと偽らない。M8 の D2） */
  artCredit: t(
    'note',
    '{絵|え}は {画像|がぞう}{生成|せいせい} AI（Gemini・ChatGPT）で {作|つく}りました',
  ),
} as const

/** 保存の知らせ（M4 の 2.6）。子ども向けの1行と、大人向けの小さい行 */
export const STORAGE = {
  forAdults: t('label', '{大人|おとな}の {人|ひと}へ'),
  unavailableKid: t('bubble', '{閉|と}じると {最初|さいしょ}からに なるよ'),
  unavailableAdult: t(
    'note',
    'ページを {読|よ}み{込|こ}み{直|なお}すか、プライベート ブラウズを やめてください',
  ),
  unavailableExport: t(
    'note',
    '{閉|と}じる {前|まえ}に {設定|せってい}から ファイルに {書|か}き{出|だ}せます',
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
  runDropped: t(
    'note',
    '{冒険|ぼうけん}は ステージの {初|はじ}めからに なったよ。レベルは そのままだよ',
  ),
} as const

/** アプリ（PWA）の知らせ（M18 の D9）。「版」「更新」は子どもに通じにくいので使わない */
export const PWA = {
  /** 新しい版が届いた（冒険の途中と、保存できていないときは出さない。pwaView.shouldOfferUpdate） */
  check: t('wide', '{更新|こうしん}を {確認|かくにん}する'),
  checking: t('note', '{新|あたら}しい {版|はん}を {探|さが}しているよ'),
  preparing: t('note', '{更新|こうしん}の {準備|じゅんび}を しているよ'),
  current: t('note', '{今|いま}の ゲームは {最新|さいしん}だよ'),
  failed: t('note', '{確認|かくにん}できなかったよ。{通信|つうしん}を {確|たし}かめてね'),
  openUpdate: t('wide', '{更新|こうしん}の {案内|あんない}を {見|み}る'),
  updateTitle: t('bubble', 'ゲームが {新|あたら}しく なったよ'),
  updateNow: t('wide', '{新|あたら}しく する'),
  updateLater: t('wide', '{後|あと}で'),
  /** iPhone のホーム画面のアプリで、プレイヤーが0人のとき（大人向けの欄。pwaView.showMoveHint） */
  moveHint: t('note', 'Safari で {遊|あそ}んで いた データは、{移|うつ}せます'),
  moveHow: t(
    'note',
    'Safari で {開|ひら}いた ゲームの ⚙ で 1{人|り}ずつ {書|か}き{出|だ}して、ここで {読|よ}み{込|こ}んでね',
  ),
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
  now: t('note', '{今|いま}：Lv<level>（<date>）'),
  incoming: t('note', '{読|よ}み{込|こ}む：Lv<level>（<date>）'),
  unreadable: t('note', 'この {端末|たんまつ}の データは {読|よ}めません'),
  older: t('note', '{今|いま}より {前|まえ}の データだよ'),
  cancel: t('wide', 'やめる'),
  overwrite: t('half', '{上書|うわが}き する'),
  done: t('bubble', '<name>の データを {読|よ}み{込|こ}んだよ'),
} as const

/** セーブデータを消す（プレイヤー選択の「大人の 人へ」。元に戻せないので、選ぶ → 確かめる の2段） */
export const DELETE = {
  button: t('wide', 'セーブデータを {消|け}す'),
  chooseTitle: t('bubble', 'どの データを {消|け}す？'),
  confirmTitle: t('bubble', '<name>の データを {消|け}す？'),
  detail: t('note', 'Lv<level>（<date>）'),
  warn: t('note', '{消|け}すと {元|もと}に {戻|もど}せません'),
  cancel: t('wide', 'やめる'),
  yes: t('half', '{消|け}す'),
  done: t('bubble', '<name>の データを {消|け}したよ'),
  failed: t('note', 'データを {消|け}せませんでした'),
} as const

/** 呼び笛（M20 の D3・D7・D9）。案内の文は K8 で いそに見せる */
export const WHISTLE = {
  /** ステージ一覧の笛のボタン */
  button: t('half', '{呼|よ}び{笛|ぶえ}'),
  shards: t('label', '{星|ほし}の かけら <n>'),
  /** 笛のボタンの下：かけらが足りない */
  need: t('label', 'かけら あと <n>{個|こ}'),
  /** 吹く前の確かめの窓（誤タップを防ぐ一手間。いその指摘 2026-12-12） */
  confirmTitle: t('wide', '{呼|よ}び{笛|ぶえ}を {吹|ふ}く？'),
  confirmCost: t('label', '{星|ほし}の かけらを <n>{個|こ} {使|つか}うよ'),
  confirmLevel: t('label', 'どの {子|こ}も Lv<n> {以上|いじょう}で {来|く}るよ'),
  oddsButton: t('wide', '{来|く}る {確率|かくりつ}を {見|み}る'),
  oddsTitle: t('wide', '{次|つぎ}の {呼|よ}び{笛|ぶえ}'),
  oddsNew: t('label', '{新|あたら}しい {仲間|なかま}が {来|く}る {確率|かくりつ}'),
  oddsFresh: t('label', 'まだ {仲間|なかま}に いない{子|こ}'),
  oddsOwned: t('label', 'もう {仲間|なかま}に なった{子|こ}'),
  oddsBoss: t('label', 'ぬし'),
  oddsRare: t('label', 'レア'),
  oddsSure: t('wide', '{次|つぎ}は ぬしが {必|かなら}ず {来|く}るよ！'),
  oddsUntil: t('wide', 'ぬしは あと <n>{回|かい}{以内|いない}に {来|く}るよ'),
  oddsLocked: t('wide', 'ぬしに {勝|か}つと ぬしも {呼|よ}べるよ'),
  oddsHint: t(
    'note',
    'この エリアで {勝|か}った {子|こ}だけが {来|く}るよ。{確率|かくりつ}は {吹|ふ}くたびに {変|か}わることが あるよ。',
  ),
  oddsRound: t(
    'note',
    '{四捨五入|ししゃごにゅう}で {合計|ごうけい}が 100%に ならないことが あるよ。',
  ),
  oddsBack: t('wide', '{戻|もど}る'),
  confirmReserve: t('label', '{新|あたら}しい {仲間|なかま}は {控|ひか}えに {入|はい}るよ'),
  confirmGo: t('half', '{吹|ふ}く！'),
  confirmCancel: t('half', 'やめる'),
  /** ステージクリアの画面の一言 */
  clearHint: t('label', '{笛|ふえ}で {呼|よ}べるよ（ステージ{一覧|いちらん}で）'),
  /** 母の窓（1回目の笛。story.md 5章。M22 のプロローグで置き換える） */
  giftTitle: t('bubble', 'お{母|かあ}さんから {呼|よ}び{笛|ぶえ}を もらった！'),
  giftLine: t(
    'note',
    '「お{父|とう}さんも この {笛|ふえ}で {仲間|なかま}を {呼|よ}んで いたのよ」',
  ),
  giftBlow: t('half', '{吹|ふ}いて みる'),
  /** 演出の一言 */
  calling: t('bubble', '{誰|だれ}か {来|く}るよ…！'),
  /** 演出の帯（試作）：めずらしい子・ぬし */
  rareBanner: t('label', '{珍|めずら}しい モンスター！'),
  bossBanner: t('label', 'ぬしが {来|き}た！！'),
  /** 2回目から：演出を飛ばせる */
  skipHint: t('label', 'タップで {飛|と}ばす'),
  /** 結果の窓 */
  revealNew: t('label', '{仲間|なかま}になった！'),
  revealAgain: t('label', '{遊|あそ}びに{来|き}た！'),
  joined: t('bubble', '<monster>が {仲間|なかま}に なった！'),
  bossJoined: t('bubble', 'ぬしの <monster>が {来|き}て くれた！'),
  /** ダブり（「また」は同じ1匹に読めるので省いた。いその指摘 2026-12-12） */
  again: t('bubble', '<monster>が {遊|あそ}びに {来|き}た！'),
  level: t('label', 'Lv<n>で {来|き}たよ'),
  exp: t('label', '{経験値|けいけんち} ＋<n>'),
  levelUp: t('label', 'レベルが {上|あ}がった！ Lv<n>'),
  bondUp: t('label', '{仲良|なかよ}し ★<n>に なった！'),
  bondNext: t('label', 'あと <n>{回|かい} {来|く}ると ★<s>'),
  /** 金の はねと並べて1段に収めるときの短い形 */
  shardsShort: t('label', 'かけら +<n>'),
  shardsGained: t('label', '{星|ほし}の かけら ＋<n>'),
  shardsLabel: t('label', '{星|ほし}の かけら'),
  reserve: t('label', '{控|ひか}えに {入|はい}ったよ'),
  hpKept: t('label', '{残|のこ}りの HPは そのまま'),
  partyIn: t('label', '{連|つ}れていく {仲間|なかま}に {入|はい}ったよ'),
  /** 1回目の笛の後の案内（1回）。物語の場面の文なので、言葉は「こめる・友だち」のまま（story.md 14.3 の T14。いその決定。字は常用漢字の決まりで漢字＋ふりがな） */
  guide: t(
    'note',
    '{星|ほし}の かけらを <n>{個|こ} {込|こ}めると、{笛|ふえ}の {音|おと}が {遠|とお}くの {友達|ともだち}まで {届|とど}くよ',
  ),
  /** 結果の窓のボタン（いその決定 2026-12-12：「おめでとう！」から「よろしくね！」へ） */
  ok: t('wide', 'よろしくね！'),
} as const

/** 仲間の一覧（M20 の D8）。地図の上の帯から開く */
export const COMPANIONS = {
  faces: t('label', '{顔|かお}で {探|さが}す'),
  compare: t('label', 'スキルを {比|くら}べる'),
  allAreas: t('label', 'すべてのエリア'),
  allLevels: t('label', 'すべてのレベル'),
  pickArea: t('label', 'エリアを {選|えら}ぶ'),
  pickLevel: t('label', 'レベルを {選|えら}ぶ'),
  reserve: t('label', '{控|ひか}えの {仲間|なかま}'),
  onlyTeam: t('note', '{連|つ}れている {仲間|なかま}だけだよ'),
  noReserve: t('note', '{控|ひか}えの {仲間|なかま}は まだ いないよ'),
  willEvolve: t('label', 'Lv<n>で {進化|しんか}'),
  didEvolve: t('label', 'Lv<n>で {進化|しんか}ずみ'),
  talent: t(
    'note',
    '<genre>の {問題|もんだい}に {正解|せいかい}すると、その {攻撃|こうげき}だけ <monster>の {力|ちから}が 1 {増|ふ}えるよ。',
  ),
  enlarge: t('label', '{絵|え}を {大|おお}きく {見|み}る'),
  heading: t('label', '{仲間|なかま}'),
  mapButton: t('label', '{仲間|なかま}'),
  empty: t('bubble', '{仲間|なかま}は まだ いないよ'),
  count: t('label', '<n>{匹|ひき}'),
  maxHp: t('label', '{最大|さいだい}HP <n>'),
  /** スキルの欄：何回 正解するたびに使えるか（いその指摘 2026-12-12） */
  skillEvery: t('label', '{正解|せいかい} <n>{回|かい}で たまる'),
  skillBefore: t('label', '{進化前|しんかまえ}は {正解|せいかい} <n>{回|かい}'),
  bondHead: t('label', '{仲良|なかよ}し'),
  bondMax: t('label', '{仲良|なかよ}し ★3！'),
  /** 仲よしの欄（いその指摘で作り直した 2026-12-12）：何か・段ごとに何が強くなるか */
  bondAbout: t(
    'bubble',
    '{笛|ふえ}で {同|おな}じ {子|こ}が {来|く}るたびに もっと {仲良|なかよ}しに なるよ',
  ),
  bondJoined: t('bubble', '{仲間|なかま}に なった'),
  bondCooldown: t(
    'bubble',
    'スキルが たまるまでの {正解|せいかい}が <from>{回|かい} → <to>{回|かい}',
  ),
  bondMaxHp: t('bubble', '{最大|さいだい}HP ＋<n>%'),
  bondShards: t('bubble', 'もらえる {星|ほし}の かけらが <n>{個|こ} {増|ふ}える'),
  bondExpRate: t('bubble', '{経験値|けいけんち}の {倍率|ばいりつ}が <n> {上|あ}がる'),
  /** ★3（金のふちは やめた。選んだ印と見分けにくく、ごほうび感もないため。いその指摘 2026-12-12） */
  bondStar3: t('bubble', '{最大|さいだい}HP ＋<n>%'),
  /** 届いた段の札（いその選択 2026-12-12：「〇 達成」） */
  bondReached: t('label', '〇 {達成|たっせい}'),
  bondLeft: t('label', 'あと <n>{回|かい}'),
  bondAfter: t('bubble', '★3に なった {後|あと}も、{来|く}るたびに {星|ほし}の かけら ＋<n>'),
  /** 最大HP の横：仲よしで増えた分 */
  maxHpBonus: t('label', '（{仲良|なかよ}し ＋<n>）'),
  inParty: t('label', '{連|つ}れている'),
  /** 図鑑の詳しい窓の札（仲間になっている子） */
  zukanTag: t('label', '{仲間|なかま}'),
} as const
