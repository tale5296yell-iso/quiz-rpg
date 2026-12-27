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
  castleDoor: t('bubble', '{大|おお}きな {扉|とびら}が ゆっくり {開|ひら}く…'),
  castleHall: t('bubble', '{魔王|まおう}の {待|ま}つ {広間|ひろま}へ！'),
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
  // お祭りの町（M25）。ちょうちんの明かりは広場で日が暮れてから。音とにおいは絵の外を指す
  festival: {
    walk3: t('bubble', '{遠|とお}くで {太鼓|たいこ}の {音|おと}が {響|ひび}いて いる…'),
    walk4: t('bubble', 'どこからか {甘|あま}い {匂|にお}いが して くる…'),
    walk5: t('bubble', '{笛|ふえ}の {音|ね}が {風|かぜ}に {乗|の}って {聞|き}こえて くる…'),
    walk6: t('bubble', 'ちょうちんの {明|あ}かりが ゆらゆら {揺|ゆ}れて いる…'),
    encounter: t('bubble', '{物陰|ものかげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  // からくり工場（M26）。音とにおいは絵の外を指す。
  factory: {
    walk3: t('bubble', 'がしゃん、がしゃん。{機械|きかい}の {音|おと}が {聞|き}こえる…'),
    walk4: t('bubble', '{油|あぶら}と {鉄|てつ}の {匂|にお}いが して くる…'),
    walk5: t('bubble', 'どこかで しゅうっと {湯気|ゆげ}の {音|おと}が した…'),
    walk6: t('bubble', 'かん、かん、と {金物|かなもの}を {打|う}つ {音|おと}が {響|ひび}く…'),
    encounter: t('bubble', '{物陰|ものかげ}から {何|なに}かが {飛|と}び{出|だ}して きた！'),
  },
  // 星の天文台（M27）。道はいつも夜。空・音・におい・風で夜の景色を伝える。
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
  skytemple: {
    walk3: t('bubble', '{雲|くも}の {上|うえ}まで {来|き}たんだね…'),
    walk4: t('bubble', '{雲|くも}が ゆっくり {流|なが}れて いく…'),
    walk5: t('bubble', '{風|かぜ}が {帽子|ぼうし}の つばを {持|も}ち{上|あ}げた…'),
    walk6: t('bubble', '{羽音|はおと}が {近|ちか}づいて くる…'),
    encounter: t('bubble', 'ふわりと {影|かげ}が {舞|ま}い{降|お}りた！'),
  },
  ice: {
    walk3: t('bubble', 'はあっ。{息|いき}が {真|ま}っ{白|しろ}だ…'),
    walk4: t('bubble', '{耳|みみ}まで {冷|つめ}たく なって きた…'),
    walk5: t('bubble', '{足元|あしもと}が つるりと {滑|すべ}った…'),
    walk6: t('bubble', 'こつん、こつん。{何|なん}の {音|おと}だろう…'),
    encounter: t('bubble', '{足音|あしおと}が ぴたりと {止|と}まった！'),
  },
  castle: {
    walk3: t('bubble', '{風|かぜ}に {旗|はた}が はためいている。'),
    walk4: t('bubble', '{足音|あしおと}が どこまでも {響|ひび}く…'),
    walk5: t('bubble', '{雲|くも}の {切|き}れ{間|ま}から {光|ひかり}が さした。'),
    walk6: t('bubble', 'カチャリ。{何|なに}かが {動|うご}いた…'),
    encounter: t('bubble', '{城|しろ}の {番人|ばんにん}が {待|ま}っていた！'),
  },
  darkforest: {
    walk3: t('bubble', '{木|き}の {葉|は}が こすれる {音|おと}が する…'),
    walk4: t('bubble', '{湿|しめ}った {土|つち}の {匂|にお}いが する…'),
    walk5: t('bubble', '{目|め}が {暗|くら}さに {慣|な}れて きた…'),
    walk6: t('bubble', 'ほう、ほう。{遠|とお}くで {声|こえ}が した…'),
    encounter: t('bubble', 'がさっ！ {何|なに}かが {動|うご}いた！'),
  },
  toyland: {
    walk3: t('bubble', 'カチ、カチ、カチ。ぜんまいを {巻|ま}く {音|おと}だ。'),
    walk4: t('bubble', '{遠|とお}くで {汽笛|きてき}が ポーッと {鳴|な}った。'),
    walk5: t('bubble', 'ふわっと、{削|けず}りたての {木|き}の {匂|にお}いが する…'),
    walk6: t('bubble', 'とん とん ととん。{足音|あしおと}まで {弾|はず}んで くる。'),
    encounter: t('bubble', 'ぴょこんと {何|なに}かが {飛|と}び{出|だ}した！'),
  },
  seatemple: {
    walk3: t('bubble', 'ぷくぷくと、どこかで {泡|あわ}の はじける {音|おと}が する…'),
    walk4: t('bubble', '{水|みず}の {中|なか}で {光|ひかり}が {揺|ゆ}れる…'),
    walk5: t('bubble', '{遠|とお}くから {低|ひく}い {歌声|うたごえ}が {響|ひび}いて くる…'),
    walk6: t(
      'bubble',
      '{靴|くつ}の {中|なか}に、{浜辺|はまべ}の {砂|すな}が {少|すこ}し {残|のこ}って いる…',
    ),
    encounter: t('bubble', 'すいっと {何|なに}かが {近|ちか}づいて きた！'),
  },
}

// その道の絵と物語に結びつく文。背景の識別子を使い、ステージを並べ替えても同じ絵に合わせる。
export const FIELD_SCENE: typeof FIELD_AREA = {
  'skytemple-field-4': {
    walk4: t('bubble', 'ちりん。{風鈴|ふうりん}が {一|ひと}つ {鳴|な}った…'),
  },
  'toyland-field-9': {
    walk4: t('bubble', '{夕焼|ゆうや}けの {道|みち}に、{長|なが}い {影|かげ}が {伸|の}びて いる…'),
  },
  'seatemple-field-9': {
    walk4: t('bubble', '{真珠|しんじゅ}の {明|あ}かりが {道|みち}を {照|て}らして いる…'),
  },
  'seatemple-field-7': {
    walk4: t('bubble', '{石|いし}の {柱|はしら}が ずらりと {並|なら}ぶ…'),
  },
  'seatemple-field-6': {
    walk4: t('bubble', '{柱|はしら}の {金色|きんいろ}の {飾|かざ}りが きらりと {光|ひか}った…'),
  },
  'library-field-9': {
    walk6: t('bubble', '{扉|とびら}の {金色|きんいろ}の かぎが {近|ちか}づいて きた…'),
  },
  'factory-field-3': {
    walk6: t('bubble', 'ごとん、ごとん。トロッコの {車輪|しゃりん}が {鳴|な}る…'),
  },
  'festival-field-3': {
    walk6: t('bubble', '{川|かわ}に {浮|う}かぶ {灯籠|とうろう}が ゆらゆら {揺|ゆ}れる…'),
  },
  'snow-field-7': {
    walk6: t('bubble', '{道|みち}の {両側|りょうがわ}から {白|しろ}い {湯気|ゆげ}が {上|のぼ}る…'),
  },
  'fruit-field-3': {
    walk3: t('bubble', '{滝|たき}の しぶきが {頬|ほお}に かかった…'),
  },
  'ruins-field-4': {
    walk5: t('bubble', '{石|いし}の {獅子|しし}が {二頭|にとう}、{門|もん}を {守|まも}って いる…'),
  },
  'ruins-field-3': {
    walk5: t('bubble', '{道|みち}の {両側|りょうがわ}に {太|ふと}い {柱|はしら}が {並|なら}ぶ…'),
  },
  'cave-field-2': {
    walk4: t('bubble', '{水晶|すいしょう}の {光|ひかり}が {水|みず}に {映|うつ}って いる…'),
  },
  'cave-field-1': {
    walk4: t('bubble', '{足元|あしもと}まで {白|しろ}い {波|なみ}が やって きた…'),
  },
  'forest-field-steps': {
    walk6: t('bubble', '{川|かわ}の {音|おと}を {聞|き}きながら {石段|いしだん}を {上|のぼ}る…'),
  },
  'forest-field-4': {
    walk3: t('bubble', '{大木|たいぼく}の {根元|ねもと}に、{暗|くら}い {穴|あな}が {見|み}える…'),
  },
  'cave-field-3': {
    walk6: t('bubble', 'ぎしっ。{足元|あしもと}の {板|いた}が {鳴|な}った…'),
    encounter: t('bubble', '{桟橋|さんばし}の {先|さき}で {何|なに}かが {動|うご}いた！'),
  },
  'cave-field-4': {
    walk4: t('bubble', 'ぎいっ。{船|ふね}の きしむ {音|おと}が {響|ひび}いた…'),
  },
  'ruins-field-5': {
    walk4: t('bubble', 'ヤシの {木陰|こかげ}は ちょっと {涼|すず}しい…'),
    encounter: t('bubble', '{砂|すな}を {蹴|け}って {何|なに}かが {飛|と}び{出|だ}して きた！'),
    walk5: t('bubble', '{木|き}の {間|あいだ}から {古|ふる}い {柱|はしら}が {見|み}えた…'),
  },
  'fruit-field-6': {
    walk6: t('bubble', '{頭|あたま}の {上|うえ}まで、{白|しろ}い {花|はな}で いっぱいだ！'),
  },
  'snow-field-8': {
    walk3: t(
      'bubble',
      '{道端|みちばた}の {湯|ゆ}だまりから、ほわっと {湯気|ゆげ}が {上|のぼ}った…',
    ),
  },
  'snow-field-3': {
    walk5: t('bubble', 'さらさらと お{湯|ゆ}が {流|なが}れる {音|おと}が する…'),
  },
  'festival-field-9': {
    encounter: t('bubble', '{橋|はし}の {向|む}こうで {何|なに}かが {動|うご}いた！'),
  },
  'factory-field-4': {
    walk5: t('bubble', '{見上|みあ}げると、{時計塔|とけいとう}が すぐ そこだ…'),
    walk0: t('bubble', '{時計塔|とけいとう}へ {続|つづ}く {道|みち}を {進|すす}む…'),
  },
  'library-field-1': {
    walk5: t('bubble', '{青空|あおぞら}を {本|ほん}が すいすい {飛|と}んで いく…'),
    encounter: t('bubble', '{庭|にわ}の {小道|こみち}で {何|なに}かが {動|うご}いた！'),
    walk2: t('bubble', '{庭|にわ}の {小道|こみち}を {扉|とびら}の ほうへ {進|すす}む…'),
  },
  'library-field-2': {
    walk6: t('bubble', '{背|せ}の {高|たか}い {本棚|ほんだな}が どこまでも {続|つづ}く…'),
  },
  'library-field-3': {
    walk2: t('bubble', '{大|おお}きな {本|ほん}の {上|うえ}を {渡|わた}って いく…'),
    encounter: t('bubble', '{橋|はし}の {向|む}こうで {何|なに}かが {動|うご}いた！'),
  },
  'library-field-8': {
    walk6: t('bubble', 'ふわり。{頭|あたま}の {上|うえ}を {本|ほん}が {通|とお}り{過|す}ぎた…'),
  },
  'volcano-field-4': {
    encounter: t('bubble', 'たいまつの {向|む}こうで {何|なに}かが {動|うご}いた！'),
  },
  'seatemple-field-1': {
    walk0: t('bubble', '{石段|いしだん}の {先|さき}で {波|なみ}が {光|ひか}って いる…'),
    encounter: t('bubble', '{波打|なみう}ち{際|ぎわ}で {何|なに}かが {動|うご}いた！'),
    walk2: t('bubble', '{波打|なみう}ち{際|ぎわ}まで {下|お}りて きた…'),
  },
  'seatemple-field-2': {
    walk4: t('bubble', 'さんごの {間|あいだ}を {光|ひかり}が すり{抜|ぬ}ける…'),
  },
  'seatemple-field-5': {
    walk4: t('bubble', '{砂|すな}の {上|うえ}で {光|ひかり}が ゆらゆら {揺|ゆ}れる…'),
  },
  'seatemple-field-8': {
    walk4: t('bubble', '{海草|かいそう}が ゆっくりと {揺|ゆ}れて いる…'),
  },
  'seatemple-field-4': {
    walk4: t('bubble', '{門|もん}の {真|ま}ん{中|なか}で {真珠|しんじゅ}が {光|ひか}って いる…'),
  },
  'skytemple-field-2': {
    walk4: t('bubble', '{橋|はし}の {下|した}を {雲|くも}が {流|なが}れて いく…'),
  },
  'skytemple-field-3': {
    walk4: t('bubble', 'ごうごうと {滝|たき}の {音|おと}が {響|ひび}く…'),
  },
  'skytemple-field-6': {
    walk4: t('bubble', '{金色|きんいろ}の {羽|はね}が きらりと {光|ひか}った…'),
  },
  'skytemple-field-8': {
    walk0: t('bubble', '{一段|いちだん}ずつ {階段|かいだん}を {上|のぼ}って いく…'),
    walk2: t('bubble', '{金|きん}の {鐘|かね}が だんだん {大|おお}きく {見|み}えて きた…'),
  },
  'darkforest-field-4': {
    walk2: t('bubble', '{石|いし}から {石|いし}へ、そっと {渡|わた}る…'),
  },
  'darkforest-field-8': {
    walk4: t('bubble', '{木|き}の {匂|にお}いが する…'),
    encounter: t('bubble', 'きのこの {明|あ}かりの {中|なか}で {影|かげ}が {動|うご}いた！'),
    walk2: t('bubble', '{木|き}の {中|なか}に {足音|あしおと}が {響|ひび}く…'),
  },
  'castle-field-1': {
    walk6: t('bubble', '{木|き}の {枝|えだ}が ざわっと {揺|ゆ}れた…'),
    walk4: t('bubble', '{足元|あしもと}で {葉|は}っぱが かさりと {鳴|な}った…'),
    walk3: t('bubble', '{木々|きぎ}の {間|あいだ}から {城|しろ}が {見|み}える…'),
    encounter: t('bubble', '{木々|きぎ}の {間|あいだ}で {何|なに}かが {動|うご}いた！'),
  },
  'castle-field-3': {
    walk5: t('bubble', '{門|もん}の {向|む}こうから {朝日|あさひ}が {差|さ}し{込|こ}んだ。'),
  },
  'castle-field-5': {
    walk3: t('bubble', '{柱|はしら}の {間|あいだ}を {風|かぜ}が {吹|ふ}き{抜|ぬ}けた…'),
    walk2: t('bubble', '{柱|はしら}の {間|あいだ}に {雲|くも}が {見|み}える…'),
  },
  'castle-field-6': {
    walk3: t('bubble', '{見上|みあ}げると、まだまだ {石段|いしだん}が {続|つづ}いて いる…'),
    walk5: t('bubble', '{上|うえ}の {方|ほう}から {足音|あしおと}が {聞|き}こえる…'),
    walk4: t('bubble', '{石段|いしだん}を {一段|いちだん}ずつ {上|のぼ}る…'),
  },
  'castle-field-7': {
    walk0: t('bubble', '{壁|かべ}の {地図|ちず}が だんだん {大|おお}きく {見|み}えて きた…'),
    walk5: t('bubble', '{窓|まど}から {差|さ}す {光|ひかり}が {床|ゆか}に {伸|の}びて いる…'),
    walk6: t('bubble', '{赤|あか}い じゅうたんの {上|うえ}を {進|すす}む…'),
  },
  'castle-field-8': {
    walk0: t('bubble', '{大|おお}きな {扉|とびら}の {前|まえ}へ {進|すす}む…'),
    walk2: t('bubble', '{扉|とびら}の {星|ほし}が {金色|きんいろ}に {光|ひか}って いる…'),
    walk1: t('bubble', '{赤|あか}い じゅうたんが {足音|あしおと}を {吸|す}い{込|こ}む…'),
    encounter: t('bubble', '{扉|とびら}の {前|まえ}に {番人|ばんにん}が {立|た}ちはだかった！'),
  },
}

/** 共通の3つとエリアの言葉。今の景色に固有の文を優先する。 */
export function walkLinesOf(areaId: string, field?: string): readonly TextEntry[] {
  const scene = field ? FIELD_SCENE[field] : undefined
  const entries = {
    walk0: FIELD.walk0,
    walk1: FIELD.walk1,
    walk2: FIELD.walk2,
    ...FIELD_AREA[areaId],
    ...scene,
  }
  return Object.entries(entries)
    .filter(([key]) => key.startsWith('walk'))
    .map(([, entry]) => entry)
}

export function encounterLineOf(areaId: string, field?: string): TextEntry {
  return (
    (field ? FIELD_SCENE[field]?.encounter : undefined) ??
    FIELD_AREA[areaId]?.encounter ??
    FIELD.encounter
  )
}
