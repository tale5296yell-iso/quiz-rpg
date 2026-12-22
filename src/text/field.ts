// 道中（一人称のフィールド）の文言（M10 の D2・D3）。分かち書き。大人が漢字で書く語は漢字＋ふりがな。

import { type TextEntry, t } from './entry.ts'

export const FIELD = {
  /** エリアに入った最初の歩き（看板にエリアの名前） */
  walkIn: t('bubble', '<area>に やってきた！'),
  /** ステージ2 からの最初の歩き（ステージの名前。M16 の実機の指摘） */
  walkStage: t('bubble', '<stage>に たどり{着|つ}いた！'),
  /** 修行の最初の歩きと、出会い（M21 の D5） */
  walkTraining: t('bubble', '{金|きん}の ひなが {待|ま}って いるよ'),
  encounterTraining: t('bubble', '{金|きん}の はねが ふわりと {舞|ま}い{降|お}りた！'),
  /** 道中の上の帯（いまのステージ） */
  stageProgress: t('label', 'ステージ <n>/<total>'),
  /** 2回目からの歩き（エリアの言葉と合わせて、ステージと進み具合で選ぶ。fieldView.walkLineIndex） */
  walk0: t('bubble', '{奥|おく}へ {進|すす}んだ…'),
  walk1: t('bubble', 'どんどん {進|すす}む…'),
  walk2: t('bubble', '{道|みち}を {進|すす}んだ…'),
  /** ボスの手前の歩き（奥に赤い目） */
  walkBoss: t('bubble', '{道|みち}の {先|さき}に {大|おお}きな {影|かげ}が…'),
  encounter: t('bubble', '{茂|しげ}みから {何|なに}かが {飛|と}び{出|だ}して きた！'),
  lair: t('bubble', 'ぬしの すみかに {踏|ふ}み{込|こ}んだ！'),
  /** 再開したときのフィールド（M10 の D2） */
  resume: t('bubble', '{先|さき}へ {進|すす}もう'),
  resumeBoss: t('bubble', 'この {先|さき}に ぬしが いる…'),
  advance: t('wide', '{進|すす}む'),
  advanceBoss: t('wide', 'ボスに {挑|いど}む'),
} as const

/**
 * エリアごとの道中の言葉（M16 の実機の指摘「言葉の バリエーションが 少ない」）。
 * walk* は FIELD の walk0〜2 と合わせて選ぶ。encounter は、そのエリアの出会いの一言（なければ FIELD.encounter）
 */
export const FIELD_AREA: Readonly<Record<string, Readonly<Record<string, TextEntry>>>> = {
  forest: {
    walk3: t('bubble', '{木|こ}もれ{日|び}の {下|した}を {進|すす}む…'),
    walk4: t('bubble', '{葉|は}っぱが かさかさと {鳴|な}った…'),
    walk5: t('bubble', '{小鳥|ことり}の {声|こえ}が {聞|き}こえる…'),
    walk6: t('bubble', '{草|くさ}を かき{分|わ}けて {進|すす}む…'),
  },
  cave: {
    walk3: t('bubble', 'ぽちゃん… {滴|しずく}の {音|おと}が {響|ひび}く'),
    walk4: t('bubble', '{波|なみ}の {音|おと}が {近|ちか}づいて きた…'),
    walk5: t('bubble', 'ひんやりした {風|かぜ}が {吹|ふ}いて きた…'),
    walk6: t('bubble', '{水|みず}たまりを よけて {進|すす}む…'),
    encounter: t('bubble', '{岩陰|いわかげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  ruins: {
    walk3: t('bubble', '{砂|すな}が さらさらと {流|なが}れる…'),
    walk4: t('bubble', '{日差|ひざ}しが じりじり {照|て}り{付|つ}ける…'),
    walk5: t('bubble', '{遠|とお}くに {古|ふる}い {柱|はしら}が {見|み}えた…'),
    walk6: t('bubble', '{足跡|あしあと}を たどって {進|すす}む…'),
    encounter: t('bubble', '{物陰|ものかげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  fruit: {
    walk3: t('bubble', 'ヤシの {葉|は}が {風|かぜ}に {揺|ゆ}れて いる…'),
    walk4: t('bubble', '{甘|あま}い {匂|にお}いが {漂|ただよ}って くる…'),
    walk5: t('bubble', '{木|き}の {上|うえ}で {何|なに}かが {動|うご}いた…'),
    walk6: t('bubble', '{色|いろ}とりどりの {花|はな}が {咲|さ}いて いる…'),
    encounter: t('bubble', '{葉|は}っぱの {陰|かげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  snow: {
    walk3: t('bubble', '{雪|ゆき}を {踏|ふ}む {音|おと}が きゅっきゅっと {鳴|な}る…'),
    walk4: t('bubble', '{白|しろ}い {息|いき}が ふわりと {上|のぼ}って いく…'),
    walk5: t('bubble', 'どこかで {雪|ゆき}の {塊|かたまり}が どさっと {落|お}ちた…'),
    walk6: t('bubble', '{遠|とお}くで {鈴|すず}の {音|おと}が {鳴|な}って いる…'),
    encounter: t('bubble', '{雪|ゆき}の {中|なか}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  // お祭りの町（M25）。道の絵は4枚とも ちょうちんが ある。音とにおいは絵の外を指す
  festival: {
    walk3: t('bubble', '{遠|とお}くで {太鼓|たいこ}の {音|おと}が {響|ひび}いて いる…'),
    walk4: t('bubble', 'どこからか {甘|あま}い {匂|にお}いが して くる…'),
    walk5: t('bubble', '{笛|ふえ}の {音|ね}が {風|かぜ}に {乗|の}って {聞|き}こえて くる…'),
    walk6: t('bubble', 'ちょうちんの {明|あ}かりが ゆらゆら {揺|ゆ}れて いる…'),
    encounter: t('bubble', '{物陰|ものかげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  // からくり工場（M26）。道の絵がまだ無い（仮にお祭りの絵）ので、音とにおいだけで絵の外を指す。絵が届いたら照らし直す
  factory: {
    walk3: t('bubble', 'がしゃん、がしゃん。{機械|きかい}の {音|おと}が {聞|き}こえる…'),
    walk4: t('bubble', '{油|あぶら}と {鉄|てつ}の {匂|にお}いが して くる…'),
    walk5: t('bubble', 'どこかで しゅうっと {湯気|ゆげ}の {音|おと}が した…'),
    walk6: t('bubble', 'かん、かん、と {金物|かなもの}を {打|う}つ {音|おと}が {響|ひび}く…'),
    encounter: t('bubble', '{物陰|ものかげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  // 星の天文台（M27）。道はいつも夜。道の絵がまだ無い（仮にからくり工場の絵）ので、空・音・におい・風で絵の外を指す。
  // 絵が届いたら照らし直す（M27.md の 12章）
  observatory: {
    walk3: t('bubble', '{見上|みあ}げると、{空|そら}いっぱいに {星|ほし}が {光|ひか}って いる…'),
    walk4: t('bubble', '{冷|つめ}たい {夜風|よかぜ}が、{頬|ほお}を なでて いく…'),
    walk5: t('bubble', '{夜|よる}の {草|くさ}の {匂|にお}いが して くる…'),
    walk6: t('bubble', 'すうっと {流|なが}れ{星|ぼし}が {一|ひと}つ {走|はし}った…'),
    encounter: t('bubble', '{暗|くら}がりから {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  // 魔法の図書館（M28）。音・におい・明かりで書庫の静けさを伝える。
  library: {
    walk3: t('bubble', 'ぱらり、ぱらり。どこかで ページを めくる {音|おと}が する…'),
    walk4: t('bubble', '{古|ふる}い {紙|かみ}と インクの {匂|にお}いが して くる…'),
    walk5: t('bubble', 'どこかで {本|ほん}を {読|よ}む {声|こえ}が する…'),
    walk6: t('bubble', 'しんと {静|しず}かで、{自分|じぶん}の {足音|あしおと}だけが {響|ひび}く…'),
    encounter: t('bubble', '{物陰|ものかげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  volcano: {
    walk3: t('bubble', '{靴|くつ}の {底|そこ}から、じんわり {熱|ねつ}が {伝|つた}わる…'),
    walk4: t('bubble', '{谷|たに}の {奥|おく}で、ごうっと {風|かぜ}が うなる…'),
    walk5: t('bubble', '{帽子|ぼうし}の {下|した}まで、{汗|あせ}びっしょりだ…'),
    walk6: t('bubble', 'ころころと、{小石|こいし}の {転|ころ}がる {音|おと}が する…'),
    encounter: t('bubble', '{岩陰|いわかげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  seatemple: {
    walk3: t('bubble', 'ぷくぷくと、どこかで {泡|あわ}の はじける {音|おと}が する…'),
    walk4: t('bubble', 'ひんやりした {空気|くうき}が {頬|ほお}に {触|ふ}れる…'),
    walk5: t('bubble', '{遠|とお}くから {低|ひく}い {歌声|うたごえ}が {響|ひび}いて くる…'),
    walk6: t(
      'bubble',
      '{靴|くつ}の {中|なか}に、{浜辺|はまべ}の {砂|すな}が {少|すこ}し {残|のこ}って いる…',
    ),
    encounter: t('bubble', 'すいっと {何|なに}かが {近|ちか}づいて きた！'),
  },
}

/** そのエリアの歩く言葉（共通の3つ＋エリアの言葉） */
export function walkLinesOf(areaId: string): readonly TextEntry[] {
  const area = FIELD_AREA[areaId] ?? {}
  const own = Object.entries(area)
    .filter(([key]) => key.startsWith('walk'))
    .map(([, entry]) => entry)
  return [FIELD.walk0, FIELD.walk1, FIELD.walk2, ...own]
}

/** そのエリアの出会いの一言 */
export function encounterLineOf(areaId: string): TextEntry {
  return FIELD_AREA[areaId]?.encounter ?? FIELD.encounter
}
