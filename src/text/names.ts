// 名前の文言（主人公のスキル名も漢字＋ふりがな。仲間の技は固有の表記を保つ）：ジャンル（design.md 5.1）、
// 難易度（4.2）、表示モード（4.12）、いそ の スキル（4.8）、仲間の スキル（M19 の D7。名前は docs/monster-roster.md 3・5章の仮の名前）。

import type {
  CompanionSkillId,
  Difficulty,
  DisplayMode,
  GenreId,
  PreparedKind,
  SpellId,
} from '../game/types.ts'
import { type TextEntry, t } from './entry.ts'

export const GENRE_TEXT: Readonly<
  Record<
    GenreId,
    {
      readonly name: TextEntry
      readonly icon: string
      /** ステージ一覧の一言で使う短い名前（名前に「・」が入るジャンルだけ。M26：「乗り物・しくみ・算数に…」が2行になったため） */
      readonly short?: TextEntry
    }
  >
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
  norimono: {
    name: t('half', '{乗|の}り{物|もの}・しくみ'),
    icon: '🚃',
    short: t('half', '{乗|の}り{物|もの}'),
  },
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
      /**
       * 待ちの代わりに出す一言（1ステージに1回のスキル〔BALANCE.spells の perStage〕だけ。
       * 「使うと 1回 待つ」「あと 1回」と出さない。M26）
       */
      readonly cooldownNote?: TextEntry
    }
  >
> = {
  iyashi: {
    name: t('half', '{癒|いや}し'),
    when: t('label', '{戦|たたか}いの {途中|とちゅう}や {道中|どうちゅう}で {使|つか}える'),
    learned: t(
      'note',
      '{戦|たたか}える {仲間|なかま} {全員|ぜんいん}が それぞれ {最大|さいだい}HPの 35％{分|ぶん} {回復|かいふく}する。{最大|さいだい}HPが 20なら 7 {回復|かいふく}',
    ),
  },
  miyaburu: {
    name: t('half', '{見破|みやぶ}る'),
    when: t('label', 'ジャンル{選|えら}び・{問題|もんだい}が {出|で}たとき'),
    learned: t(
      'note',
      '{敵|てき}の {弱点|じゃくてん}ジャンルと {得意|とくい}ジャンルが {分|わ}かり {図鑑|ずかん}に {残|のこ}る。{弱点|じゃくてん}を {選|えら}ぶと {攻撃|こうげき}が {強|つよ}く なる',
    ),
  },
  futatsukeshi: {
    name: t('half', '{二|ふた}つ{消|け}し'),
    when: t('label', '{問題|もんだい}が {出|で}たら'),
    learned: t(
      'note',
      '4つの {答|こた}えから {間違|まちが}いを 2つ {消|け}す。{残|のこ}った 2つから {選|えら}べる',
    ),
  },
  yobinaoshi: {
    name: t('half', '{呼|よ}び{直|なお}し'),
    when: t('label', 'ジャンルを {選|えら}ぶ とき'),
    learned: t(
      'note',
      '{今|いま} {選|えら}べる 4つの ジャンルを まとめて {引|ひ}き{直|なお}す。1{問|もん}に 1{回|かい}まで',
    ),
  },
  // べつのみち（M23 の Q1。トロピケラに勝つと覚える）
  betsunomichi: {
    name: t('half', '{別|べつ}の{道|みち}'),
    when: t('label', '{問題|もんだい}が {出|で}たら'),
    learned: t(
      'note',
      'ジャンルと ★の {数|かず}は そのままで {今|いま}の {問題|もんだい}だけを {取|と}り{替|か}える',
    ),
  },
  // あったか スープ（M24 の Q1・D6。ユキオサに勝つと覚える。腰の小樽のスープ）
  attakasupu: {
    name: t('half', 'あったか スープ'),
    when: t('label', 'ジャンル{選|えら}び・{問題|もんだい}が {出|で}たとき'),
    learned: t(
      'note',
      '{戦|たたか}える {仲間|なかま}の {中|なか}で HPバーが {一番|いちばん} {短|みじか}い 1{匹|ぴき}の HPが {満|まん}タンに なる',
    ),
  },
  // サービス もんだい（M25 の Q1・D3。ミケオンドに勝つと覚える。知恵比べ大会の司会の「サービス問題」）
  saabisu: {
    name: t('half', 'サービス {問題|もんだい}'),
    when: t('label', 'ジャンルを {選|えら}ぶ とき'),
    learned: t(
      'note',
      '{今|いま} {選|えら}べる ジャンルの ★を 1つ {下|さ}げる（★1まで）。{問題|もんだい}は {易|やさ}しく なり、{攻撃|こうげき}は {弱|よわ}く なる',
    ),
  },
  // こうたい（M26 の Q2・D3 の案 A。タクミンに勝つと覚える。「直して いる 間は、替えの 道具を 使う」）
  koutai: {
    name: t('half', '{交代|こうたい}'),
    when: t('label', 'ステージで ジャンルを {選|えら}ぶ とき'),
    cooldownNote: t('label', '1ステージに 1{回|かい}'),
    learned: t(
      'note',
      '{仲間|なかま} 1{匹|ぴき}を {選|えら}び {控|ひか}えの 1{匹|ぴき}と {入|い}れ{替|か}える。{気絶|きぜつ}した {子|こ}も {交代|こうたい}できる。{控|ひか}えの {子|こ}は HP{満|まん}タンで {登場|とうじょう}',
    ),
  },
  // えらびぼし（M27 の Q2・D3 の案 D。テンモンに勝つと覚える。星図で道を選ぶ）
  erabiboshi: {
    name: t('half', '{選|えら}び{星|ぼし}'),
    when: t('label', 'ステージで ジャンルを {選|えら}ぶ とき'),
    learned: t(
      'note',
      '{選|えら}べる 4つの ジャンルの 1つを {好|す}きな ジャンルに {替|か}える。{同|おな}じ ★の {問題|もんだい}が なければ {近|ちか}い ★に なる',
    ),
  },
  // みとおし（M28 の Q1・D4。ショカンに勝つと覚える。「本の 先を 読むように、相手の 次を 読め」）
  mitooshi: {
    name: t('half', '{見通|みとお}し'),
    when: t('label', 'ジャンル{選|えら}び・{問題|もんだい}が {出|で}たとき'),
    learned: t(
      'note',
      '{敵|てき}の {次|つぎ}の {行動|こうどう}が {分|わ}かる。{攻撃|こうげき}なら {誰|だれ}が どれくらい ダメージを {受|う}けるかも {分|わ}かる',
    ),
  },
  shionoaizu: {
    name: t('half', '{潮|しお}の{合図|あいず}'),
    when: t('label', 'ステージで ジャンルを {選|えら}ぶ とき'),
    cooldownNote: t('label', '1ステージに 1{回|かい}'),
    learned: t(
      'note',
      '{戦|たたか}える {仲間|なかま} {全員|ぜんいん}の スキルを {正解|せいかい}1{回分|かいぶん} ためる。スキルを {早|はや}める {技|わざ}には {効|き}かない',
    ),
  },
  wakeai: {
    name: t('half', '{分|わ}け{合|あ}い'),
    when: t('label', 'ステージで ジャンルを {選|えら}ぶ とき'),
    cooldownNote: t('label', '1ステージに 1{回|かい}'),
    learned: t(
      'note',
      '{戦|たたか}える {仲間|なかま}の {中|なか}で HPが {一番|いちばん} {多|おお}い {子|こ}が {一番|いちばん} {少|すく}ない {子|こ}に HPの {差|さ}の {半分|はんぶん}まで {渡|わた}す。{満|まん}タンの {子|こ}は もらえない',
    ),
  },
  mamorinotate: {
    name: t('half', '{守|まも}りの{盾|たて}'),
    when: t('label', 'ジャンルを {選|えら}ぶ とき'),
    learned: t(
      'note',
      '{敵|てき}の {次|つぎ}の {攻撃|こうげき}を 1{回|かい} {防|ふせ}ぐ。{強|つよ}い {攻撃|こうげき}でも {全体攻撃|ぜんたいこうげき}でも {全員|ぜんいん}の ダメージが 0に なる',
    ),
  },
}

// 得意呼びと道しるべの第2候補は、今選べる得意が1つでもあれば新しく出さない。
export function favoriteCallNote(count: number, bonus: number): string {
  const amount = count === 1 ? '1つ' : `${count}つまで`
  const boost = bonus ? ` ★＋${bonus}で` : ''
  return `{今|いま} {選|えら}べる {中|なか}に {仲間|なかま}の {得意|とくい}が なければ ${amount}${boost} {出|だ}す。あれば その {中|なか}で ★が {一番|いちばん} {少|すく}ない 1つだけ ★＋1`
}

/**
 * 仲間の スキル（M19 の D7）。説明の書き方（いその指摘・日本語のプロ役のレビュー 2026-12-12）：
 * 「何が・いつ・どうなるか」だけを書き、「得意を呼ぶ」のような物語の言い方を混ぜない。「候補」は「選べる ジャンル」。
 * 「次の 問題に 正解すると」は次の1問だけ、「次に 正解すると」は正解するまで残る、の使い分け。読点は使わない（分かち書きで足りる）。
 * note は顔を押した窓の説明（3行まで）。
 * evolvedName は Lv が evolveLevel（25）に届いて強くなった後の名前（M20 の K9。文は M20-evolved-skill-names.md のレビュー済みの版）。
 * 通常・進化・段ごとの名前で読み方をそろえる。「かばう」は常用漢字外のためひらがな。
 * faster：進化で「早く使える」ようになる ぬしの技（名前の「大いなる」だけでは伝わらないので、レベルアップの窓に1行足す）。
 * 説明と名前の数は、スキルの段（CompanionInfo.tier。ランク ＋ 進化）から選ぶ（M24 の D3。ランク2・進化前の子は段2）：
 * note は いちばん下の段の説明、tierNotes は その段から上の説明（無い段は、下の段の説明のまま）。
 * evolvedNameByTier は、名前に数が入っていて段で数が変わる型の、その段の進化した名前（ランク2 の子が進化したとき）
 */
export const COMPANION_SKILL_TEXT: Readonly<
  Record<
    CompanionSkillId,
    {
      readonly name: TextEntry
      readonly evolvedName: TextEntry
      readonly note: TextEntry
      /** 段で効き目の数が変わる スキルの、その段から上の説明（なければ note のまま。M24 の D3） */
      readonly tierNotes?: Readonly<Partial<Record<SkillTierKey, TextEntry>>>
      /** 段3 の子が進化したときの名前（名前に数が入っている型だけ。なければ evolvedName。M24） */
      readonly evolvedNameByTier?: Readonly<Partial<Record<SkillTierKey, TextEntry>>>
      readonly faster?: true
    }
  >
> = {
  double: {
    name: t('half', '2{倍|ばい}'),
    evolvedName: t('half', 'またすぐ 2{倍|ばい}'),
    note: t(
      'note',
      '{次|つぎ}の {問題|もんだい}に {正解|せいかい}すると ダメージが 2{倍|ばい}に なる',
    ),
    // 段4（ランク3 の子が進化）は 2回の正解まで（M28 の D2）
    tierNotes: {
      4: t(
        'note',
        '{次|つぎ}の 2{問|もん}は {正解|せいかい}すると ダメージが 2{倍|ばい}に なる。{間違|まちが}えると {消|き}える',
      ),
    },
  },
  starUp: {
    name: t('half', '{星|ほし}{上|あ}げ'),
    evolvedName: t('half', '2{回|かい} {星|ほし}{上|あ}げ'),
    evolvedNameByTier: {
      3: t('half', '3{回|かい} {星|ほし}{上|あ}げ'),
      4: t('half', '4{回|かい} {星|ほし}{上|あ}げ'),
    },
    note: t(
      'note',
      '{次|つぎ}の {問題|もんだい}に {正解|せいかい}すると ★が 1つ {増|ふ}える（★5まで）',
    ),
    tierNotes: {
      2: t(
        'note',
        '{次|つぎ}の 2{問|もん}は {正解|せいかい}すると ★が 1つ {増|ふ}える（★5まで）。{間違|まちが}えると {消|き}える',
      ),
      3: t(
        'note',
        '{次|つぎ}の 3{問|もん}は {正解|せいかい}すると ★が 1つ {増|ふ}える（★5まで）。{間違|まちが}えると {消|き}える',
      ),
      4: t(
        'note',
        '{次|つぎ}の 4{問|もん}は {正解|せいかい}すると ★が 1つ {増|ふ}える（★5まで）。{間違|まちが}えると {消|き}える',
      ),
    },
  },
  favoriteCall: {
    name: t('half', '{得意|とくい}{呼|よ}び'),
    evolvedName: t('half', 'どんどん {得意|とくい}{呼|よ}び'),
    note: t('note', favoriteCallNote(1, 0)),
    // 段3（ランク2 の子が進化）は、入れ替えた ジャンルの★も ＋1（M24 の D3）
    tierNotes: {
      3: t('note', favoriteCallNote(1, 1)),
      // 段4（ランク3 の子が進化）は 2つの枠を入れ替える（M28 の D2）
      4: t('note', favoriteCallNote(2, 1)),
      5: t('note', favoriteCallNote(3, 1)),
    },
  },
  quickRead: {
    name: t('half', '{早|はや}{読|よ}み'),
    evolvedName: t('half', 'もっと {早|はや}{読|よ}み'),
    note: t(
      'note',
      'プレイヤーの スキル {全部|ぜんぶ}の クールタイムを 2{回分|かいぶん} {減|へ}らす',
    ),
    tierNotes: {
      2: t(
        'note',
        'プレイヤーの スキル {全部|ぜんぶ}の クールタイムを 3{回分|かいぶん} {減|へ}らす',
      ),
      4: t(
        'note',
        'プレイヤーの スキル {全部|ぜんぶ}の クールタイムを 4{回分|かいぶん} {減|へ}らす',
      ),
    },
  },
  cover: {
    name: t('half', 'かばう'),
    evolvedName: t('half', '2{回|かい} かばう'),
    evolvedNameByTier: { 3: t('half', '3{回|かい} かばう'), 4: t('half', '4{回|かい} かばう') },
    // 全体攻撃では みんなの分を まとめて受ける（いその決定 2026-12-11。画面にも書く。実装レビュー（GD）の必須2）
    note: t(
      'note',
      '{敵|てき}の {次|つぎ}の {攻撃|こうげき}を {代|か}わりに {受|う}ける。{全体攻撃|ぜんたいこうげき}は {全員|ぜんいん}の {分|ぶん}を 1{匹|ぴき}で {受|う}ける',
    ),
    tierNotes: {
      2: t(
        'note',
        '{敵|てき}の {攻撃|こうげき}を 2{回|かい} {代|か}わりに {受|う}ける。{全体攻撃|ぜんたいこうげき}は {全員|ぜんいん}の {分|ぶん}を 1{匹|ぴき}で {受|う}ける',
      ),
      3: t(
        'note',
        '{敵|てき}の {攻撃|こうげき}を 3{回|かい} {代|か}わりに {受|う}ける。{全体攻撃|ぜんたいこうげき}は {全員|ぜんいん}の {分|ぶん}を 1{匹|ぴき}で {受|う}ける',
      ),
      4: t(
        'note',
        '{敵|てき}の {攻撃|こうげき}を 4{回|かい} {代|か}わりに {受|う}ける。{全体攻撃|ぜんたいこうげき}は {全員|ぜんいん}の {分|ぶん}を 1{匹|ぴき}で {受|う}ける',
      ),
    },
  },
  surpriseBox: {
    name: t('half', 'びっくり{箱|ばこ}'),
    evolvedName: t('half', '{大|おお}きな びっくり{箱|ばこ}'),
    note: t(
      'note',
      '{次|つぎ}の 1{問|もん}は 2{倍|ばい}か {星|ほし}{上|あ}げ。いその スキルも 2{問分|もんぶん} {早|はや}める',
    ),
    tierNotes: {
      2: t(
        'note',
        '{次|つぎ}の 2{問|もん}は 2{倍|ばい}か {星|ほし}{上|あ}げ。いその スキルも 2{問分|もんぶん} {早|はや}める',
      ),
    },
  },
  guardCircle: {
    name: t('half', '{守|まも}りの{輪|わ}'),
    evolvedName: t('half', '{大|おお}きな {守|まも}りの{輪|わ}'),
    note: t(
      'note',
      '{次|つぎ}の 2{回|かい}の ひとりへの {攻撃|こうげき}を みんなで {分|わ}けて {受|う}ける',
    ),
    tierNotes: {
      5: t(
        'note',
        '{次|つぎ}の 3{回|かい}の ひとりへの {攻撃|こうげき}を みんなで {分|わ}けて {受|う}ける',
      ),
    },
  },
  tailwind: {
    name: t('half', '{追|お}い{風|かぜ}'),
    evolvedName: t('half', '{強|つよ}い {追|お}い{風|かぜ}'),
    note: t(
      'note',
      '3{問|もん}の {間|あいだ} {正解|せいかい}すると {仲間|なかま}の スキルが さらに 1つ たまる',
    ),
    tierNotes: {
      2: t(
        'note',
        '5{問|もん}の {間|あいだ} {正解|せいかい}すると {仲間|なかま}の スキルが さらに 1つ たまる',
      ),
    },
  },
  iceHeart: {
    name: t('half', '{氷|こおり}の{心|こころ}'),
    evolvedName: t('half', 'ゆるがぬ {氷|こおり}の{心|こころ}'),
    note: t(
      'note',
      '1{回|かい} {間違|まちが}えても {敵|てき}の {番|ばん}に ならず ためが {残|のこ}る',
    ),
    tierNotes: {
      2: t(
        'note',
        '2{回|かい} {間違|まちが}えても {敵|てき}の {番|ばん}に ならず ためが {残|のこ}る',
      ),
    },
  },
  shadowHide: {
    name: t('half', '{闇隠|やみがく}れ'),
    evolvedName: t('half', 'すばやい {闇隠|やみがく}れ'),
    note: t('note', '{敵|てき}の {番|ばん}を 2{回|かい} とばす'),
    faster: true,
  },
  waveWall: {
    name: t('half', '{波|なみ}の{壁|かべ}'),
    evolvedName: t('half', '{大波|おおなみ}の{壁|かべ}'),
    note: t(
      'note',
      '{次|つぎ}の 2{回|かい}の {敵|てき}の {攻撃|こうげき}で {受|う}ける ダメージが 1に なる',
    ),
    tierNotes: {
      2: t(
        'note',
        '{次|つぎ}の 3{回|かい}の {敵|てき}の {攻撃|こうげき}で {受|う}ける ダメージが 1に なる',
      ),
    },
  },
  honki: {
    name: t('half', '{本気|ほんき}'),
    evolvedName: t('half', '{大|おお}いなる {本気|ほんき}'),
    faster: true,
    note: t(
      'note',
      '{次|つぎ}の 1{問|もん}だけ。{正解|せいかい}すると ダメージが 3{倍|ばい}に なる。{間違|まちが}えると {消|き}える',
    ),
  },
  persistDouble: {
    name: t('half', '{何度|なんど}でも'),
    evolvedName: t('half', '{大|おお}いなる {何度|なんど}でも'),
    faster: true,
    note: t(
      'note',
      '{次|つぎ}に {正解|せいかい}すると ダメージが 2{倍|ばい}に なる。{間違|まちが}えても {効果|こうか}は {消|き}えない',
    ),
  },
  favoriteStar: {
    name: t('half', '{満|み}ち{潮|しお}'),
    evolvedName: t('half', '{大|おお}いなる {満|み}ち{潮|しお}'),
    faster: true,
    note: t('note', favoriteCallNote(1, 1)),
  },
  resetAllies: {
    name: t('half', '{知恵|ちえ}の{教|おし}え'),
    evolvedName: t('half', '{大|おお}いなる {知恵|ちえ}の{教|おし}え'),
    faster: true,
    note: t(
      'note',
      '{他|ほか}の {仲間|なかま} {全員|ぜんいん}の スキルを すぐ {使|つか}えるように する',
    ),
  },
  // みのりの うた（トロピケラ。M23）。3回 効く ため。数は BALANCE.party.skills.harvest（仮）
  harvest: {
    name: t('half', '{実|みの}りの{歌|うた}'),
    evolvedName: t('half', '{大|おお}いなる {実|みの}りの{歌|うた}'),
    note: t(
      'note',
      '{次|つぎ}の 3{問|もん}は {正解|せいかい}すると みんなの もとの {力|ちから}が 1ずつ {増|ふ}える。{間違|まちが}えると {消|き}える',
    ),
    tierNotes: {
      2: t(
        'note',
        '{次|つぎ}の 4{問|もん}は {正解|せいかい}すると みんなの もとの {力|ちから}が 1ずつ {増|ふ}える。{間違|まちが}えると {消|き}える',
      ),
    },
  },
  // ランク2の型（M24 の D2）。数は BALANCE.party.skills の段（いちばん下は段2。仮）
  chain: {
    name: t('half', '{連携|れんけい}'),
    evolvedName: t('half', 'みんなで {連携|れんけい}'),
    note: t(
      'note',
      '{次|つぎ}の {問題|もんだい}に {正解|せいかい}すると みんなの もとの {力|ちから}が {増|ふ}える。その ジャンルが {得意|とくい}な {仲間|なかま}の {数|かず}だけ（2まで）',
    ),
    tierNotes: {
      3: t(
        'note',
        '{次|つぎ}の {問題|もんだい}に {正解|せいかい}すると みんなの もとの {力|ちから}が {増|ふ}える。その ジャンルが {得意|とくい}な {仲間|なかま}の {数|かず}だけ（3まで）',
      ),
      4: t(
        'note',
        '{次|つぎ}の {問題|もんだい}に {正解|せいかい}すると みんなの もとの {力|ちから}が {増|ふ}える。その ジャンルが {得意|とくい}な {仲間|なかま}の {数|かず}だけ（4まで）',
      ),
    },
  },
  cheer: {
    name: t('half', '{応援|おうえん}'),
    evolvedName: t('half', '{大|だい}{応援|おうえん}'),
    note: t(
      'note',
      '{他|ほか}の {仲間|なかま} {全員|ぜんいん}の スキルが たまるまでの {正解|せいかい}を 2{回分|かいぶん} {減|へ}らす',
    ),
    tierNotes: {
      3: t(
        'note',
        '{他|ほか}の {仲間|なかま} {全員|ぜんいん}の スキルが たまるまでの {正解|せいかい}を 3{回分|かいぶん} {減|へ}らす',
      ),
    },
  },
  endure: {
    name: t('half', '{踏|ふ}ん{張|ば}り'),
    evolvedName: t('half', 'ど{根性|こんじょう} {踏|ふ}ん{張|ば}り'),
    note: t(
      'note',
      '{次|つぎ}の {敵|てき}の {攻撃|こうげき}で {仲間|なかま}の HPが 0に ならず 1で {残|のこ}る',
    ),
  },
  // いろりばた（ユキオサ。M24 の D2）。進化は クールタイム −1 だけ（faster）
  hearth: {
    name: t('half', '{囲炉裏|いろり}{端|ばた}'),
    evolvedName: t('half', '{大|おお}いなる {囲炉裏|いろり}{端|ばた}'),
    faster: true,
    note: t(
      'note',
      '{気絶|きぜつ}した {仲間|なかま} {全員|ぜんいん}を HP {半分|はんぶん}で {起|お}こす',
    ),
  },
  // おおにぎわい（ミケオンド。M25 の D2 の案 A）。押した後の正解で ＋1・＋2・＋3 と育つ ため。数は BALANCE.party.skills.oonigiwai（仮）。
  // 進化は クールタイム −1 だけ（faster）
  oonigiwai: {
    name: t('half', '{大|おお}にぎわい'),
    evolvedName: t('half', '{大|おお}いなる {大|おお}にぎわい'),
    faster: true,
    note: t(
      'note',
      '{次|つぎ}の 3{問|もん}は、{連続|れんぞく}で {正解|せいかい}するほど みんなの もとの {力|ちから}が {増|ふ}える。{間違|まちが}えると {終|お}わり',
    ),
  },
  // なおしや（タクミン。M26 の D2）。進化は クールタイム −1 だけ（faster）
  resetSpells: {
    name: t('half', '{直|なお}し{屋|や}'),
    evolvedName: t('half', '{大|おお}いなる {直|なお}し{屋|や}'),
    faster: true,
    note: t('note', 'プレイヤーの スキルを {全部|ぜんぶ} すぐ {使|つか}えるように する'),
  },
  // ほしよみ（テンモン。M27 の D2・Q9）。★＋2 を2回、進化で3回（CT は変わらない）。数は BALANCE.party.skills.starRead
  starRead: {
    name: t('half', '{星|ほし}{読|よ}み'),
    evolvedName: t('half', '{大|おお}いなる {星|ほし}{読|よ}み'),
    note: t(
      'note',
      '{次|つぎ}の 2{問|もん}は {正解|せいかい}すると ★が 2つ {増|ふ}える（★5まで）。{間違|まちが}えると {消|き}える',
    ),
    tierNotes: {
      2: t(
        'note',
        '{次|つぎ}の 3{問|もん}は {正解|せいかい}すると ★が 2つ {増|ふ}える（★5まで）。{間違|まちが}えると {消|き}える',
      ),
    },
  },
  // まけない2ばい（ランク3。M28 の D2）。段3 が いちばん下、段4 で 2回の正解まで
  steadyDouble: {
    name: t('half', '{負|ま}けない2{倍|ばい}'),
    evolvedName: t('half', 'もっと {負|ま}けない2{倍|ばい}'),
    note: t(
      'note',
      '{次|つぎ}に {正解|せいかい}すると ダメージが 2{倍|ばい}に なる。{間違|まちが}えても {効果|こうか}は {消|き}えない',
    ),
    tierNotes: {
      4: t(
        'note',
        '2{回|かい} {正解|せいかい}するまで ダメージが 2{倍|ばい}に なる。{間違|まちが}えても {効果|こうか}は {消|き}えない',
      ),
    },
  },
  // おこす（ランク3。M28 の D2・Q3）。起こすのは HP の いちばん多い子（同じなら並びの先）
  revive: {
    name: t('half', '{起|お}こす'),
    evolvedName: t('half', 'たっぷり {起|お}こす'),
    note: t(
      'note',
      '{気絶|きぜつ}した {仲間|なかま} 1{匹|ぴき}を HP {半分|はんぶん}で {起|お}こす。HPの いちばん {多|おお}い {仲間|なかま}から',
    ),
    tierNotes: {
      4: t(
        'note',
        '{気絶|きぜつ}した {仲間|なかま} 1{匹|ぴき}を HP {満|まん}タンで {起|お}こす。HPの いちばん {多|おお}い {仲間|なかま}から',
      ),
    },
  },
  // ひらくほん（ショカン。M28 の D3）。進化は クールタイム −1 だけ（faster）
  openBook: {
    name: t('half', '{開|ひら}く{本|ほん}'),
    evolvedName: t('half', '{大|おお}いなる {開|ひら}く{本|ほん}'),
    faster: true,
    note: t(
      'note',
      '{選|えら}べる ジャンルを {全部|ぜんぶ} {仲間|なかま}の {得意|とくい}ジャンルに {変|か}えて ★も 1つずつ {増|ふ}やす。{分|わ}かって いる {弱点|じゃくてん}は {変|か}えない',
    ),
  },
  shards: {
    name: t('half', 'かけら{集|あつ}め'),
    evolvedName: t('half', 'たっぷり かけら{集|あつ}め'),
    note: t(
      'note',
      '{連|つ}れて いると ステージ クリアで もらえる {星|ほし}の かけらが {増|ふ}える',
    ),
  },
  expUp: {
    name: t('half', '{経験|けいけん}アップ'),
    evolvedName: t('half', 'スーパー {経験|けいけん}アップ'),
    note: t(
      'note',
      '{連|つ}れて いると {戦|たたか}いで もらえる {経験値|けいけんち}が {増|ふ}える',
    ),
  },
}

/** ため の種類から、その ため を出す スキル（札の名前に使う。plus は みのりの うた だけ） */
export function preparedSkillOf(kind: PreparedKind): CompanionSkillId {
  return kind === 'plus' ? 'harvest' : kind
}

/**
 * 仲間の スキルの名前（進化していれば進化した名前。M20 の K9）。
 * tier は スキルの段（CompanionInfo.tier）。名前に数が入っている型は、段3 の子が進化したら その段の名前（M24 の D3）
 */
export function companionSkillName(
  skill: CompanionSkillId,
  evolved: boolean,
  tier: number = evolved ? 2 : 1,
): TextEntry {
  const text = COMPANION_SKILL_TEXT[skill]
  if (!evolved) return text.name
  return byTier(text.evolvedNameByTier, tier) ?? text.evolvedName
}

/** 段ごとの文の鍵（段2〜4。ランク3 の子が進化すると段4。M28 の D2） */
type SkillTierKey = 2 | 3 | 4 | 5
const SKILL_TIER_KEYS: readonly SkillTierKey[] = [5, 4, 3, 2]

/** 段 tier 以下で、いちばん上の段の文（無ければ undefined） */
function byTier(
  entries: Readonly<Partial<Record<SkillTierKey, TextEntry>>> | undefined,
  tier: number,
): TextEntry | undefined {
  const key = SKILL_TIER_KEYS.find((k) => k <= tier && entries?.[k] !== undefined)
  return key === undefined ? undefined : entries?.[key]
}

/** 仲間の スキルの説明（段で数が変わるものは、その段の説明。M24 の D3） */
export function companionSkillNote(skill: CompanionSkillId, tier: number): TextEntry {
  const text = COMPANION_SKILL_TEXT[skill]
  return byTier(text.tierNotes, tier) ?? text.note
}
