// 仲間の口ぐせと、ぬしが笛で来たときのせりふ（M20 の K10・T12）。
// 口ぐせは、見た目・すむ場所・性格から書く。得意や弱点のジャンルに寄せない（無理に入れると意味が通らなくなる。いその指摘 2026-12-12）。
// ぬしの笛のせりふの正は docs/plans/M20-text-reviewed.md（レビュー済みの版）。
// キーは monsters.json の baseId（どのエリアの同じ子にも同じ口ぐせ）。

import { type TextEntry, t } from './entry.ts'

/** 口ぐせ（笛の結果の窓と、仲間の詳しい窓に出す） */
export const CATCHPHRASE: Readonly<Record<string, TextEntry>> = {
  // はじまりの森
  kinokon: t('bubble', 'ぼくの {赤|あか}い {傘|かさ}、{素敵|すてき}でしょ？'),
  mokomoko: t('bubble', '{寒|さむ}い {日|ひ}は ぼくに くっついて いいよ'),
  piyokoro: t('bubble', 'おはよう！ {今日|きょう}は {何|なに}して {遊|あそ}ぶ？'),
  hanapyon: t('bubble', '{見|み}て {見|み}て！ {頭|あたま}の お{花|はな}が {満開|まんかい}だよ'),
  maimain: t('bubble', '{急|いそ}がなくて いいよ。ゆっくり {行|い}こう'),
  bunbun: t('bubble', '{花|はな}の {蜜|みつ}、{少|すこ}しなら {分|わ}けて やるぜ'),
  donguri: t('bubble', 'ころころ {転|ころ}がるの、{楽|たの}しいよ！'),
  nossori: t('bubble', 'ほっほ。{長生|ながい}きすると いい ことが あるのう'),
  fukuron: t('bubble', 'ホーホー。{夜|よる}の {森|もり}なら {任|まか}せて'),
  yotsuban: t('bubble', 'わたしを {見|み}つけるなんて、{運|うん}が いいね'),
  kumagon: t('bubble', '{腹|はら}が {減|へ}ったな。{木|き}の{実|み}でも {食|く}うか？'),
  // 海辺の洞窟
  hitoden: t('bubble', '{空|そら}の {星|ほし}じゃ ないよ。{海|うみ}の {星|ほし}だよ'),
  yadorin: t('bubble', 'あの……{仲良|なかよ}く してくれると うれしいな'),
  fugutto: t('bubble', '{怒|おこ}って ないよ。{膨|ふく}らんで いるだけ！'),
  kasakurage: t('bubble', '{一緒|いっしょ}に ふわふわ しようよ'),
  pukapuka: t('bubble', 'この {貝|かい}がら、ぼくの {宝物|たからもの}なんだ'),
  amefura: t('bubble', '{雨雲|あまぐも}さんも {一緒|いっしょ}に {行|い}って いい？'),
  hasamin: t('bubble', 'おれさまの はさみは {世界|せかい}で {一番|いちばん}だ！'),
  yorupata: t('bubble', '{逆|さか}さまに ぶら{下|さ}がると {落|お}ち{着|つ}くんだ'),
  chouchin: t('bubble', '{暗|くら}い {所|ところ}は ぼくが {照|て}らして あげる'),
  shinjun: t('bubble', 'そっと {見|み}てね。{大事|だいじ}な {真珠|しんじゅ}なの'),
  oodakon: t('bubble', 'わはは！ この {船長|せんちょう}に ついて {来|こ}い！'),
  // 砂漠の遺跡
  togepon: t('bubble', 'とげは あるけど、{怖|こわ}くないよ！'),
  sunapyon: t('bubble', 'ぴょーんと {跳|と}んで、どこへでも {行|い}けるよ！'),
  korogashi: t('bubble', 'もっと {大|おお}きな {玉|たま}を {作|つく}って みせるぞ'),
  nagamimi: t('bubble', 'しっ……{遠|とお}くで {足音|あしおと}が するよ'),
  makimaki: t('bubble', 'ばあっ！ えへへ、びっくり した？'),
  kobukobu: t('bubble', '{疲|つか}れたら、わたしの {背中|せなか}に {乗|の}ってね'),
  tsubotto: t('bubble', 'つぼの {中|なか}は {内緒|ないしょ}。のぞかないでね'),
  sasorin: t('bubble', '{困|こま}ったら すぐ {呼|よ}びな。{駆|か}け{付|つ}けるぜ'),
  sekizou: t('bubble', 'ずっと {座|すわ}ってたから、{足|あし}が しびれたよ'),
  kirariza: t('bubble', '{背中|せなか}の {宝石|ほうせき}、{毎朝|まいあさ} {磨|みが}いて いるの'),
  shishiou: t('bubble', 'よく {来|き}たな。まあ {座|すわ}って {話|はなし}を {聞|き}け'),
  // 果物の島（M23）
  cheris: t('bubble', 'ほっぺの {中|なか}は {秘密|ひみつ}。……{一|ひと}つ {食|た}べる？'),
  mikankoro: t('bubble', '{丸|まる}まったら、ミカンと {間違|まちが}えないでね'),
  momonja: t('bubble', '{風|かぜ}に {乗|の}って、ひとっ{飛|と}び！'),
  yashizaru: t('bubble', 'この かぶと、かっこいいだろ？'),
  paihari: t('bubble', '{腕|うで}を {組|く}むと、{強|つよ}そうに {見|み}えるでしょ？'),
  oumun: t('bubble', 'こんにちは！ コンニチハ！ こんにちは！'),
  suikame: t('bubble', 'ひなたぼっこで、{甲羅|こうら}が ぽかぽかだよ'),
  doribu: t('bubble', '{臭|にお}いは {強|つよ}いけど、{気|き}は {優|やさ}しいんだぜ'),
  goringo: t('bubble', 'この リンゴ、{持|も}って みる？ {重|おも}いぞ'),
  hanadori: t('bubble', '{捕|つか}まえて みて！ ……ほら、もう こっちだよ'),
  kabaron: t('bubble', 'わっはっは！ {笑|わら}えば {島|しま}じゅうが {明|あか}るく なるぞ'),
  yukikko: t('bubble', '{雪玉|ゆきだま}、もっと {大|おお}きく するんだ！ {手伝|てつだ}って！'),
  minotanu: t('bubble', 'この みのを {着|き}てれば、{雪|ゆき}の {日|ひ}も へっちゃらさ'),
  yuzaru: t('bubble', '{湯|ゆ}に {浸|つ}かると、{頭|あたま}の {中|なか}まで ぽかぽか するよ'),
  fuyubane: t('bubble', 'ちりん、ちりん。この {音|おと}が したら、ぼくだよ'),
  yamaneru: t('bubble', 'むにゃ……あと 5{分|ふん}だけ……'),
  tsunoshika: t(
    'bubble',
    '{角|つの}の {結晶|けっしょう}、{溶|と}けないように そっと {歩|ある}くの',
  ),
  sorikuzuri: t('bubble', 'そりを {引|ひ}くなら {任|まか}せとけ。{坂|さか}も へっちゃらだ'),
  mochiyaku: t('bubble', 'ぺったん、ぺったん。お{餅|もち}が できたら {呼|よ}んで あげる'),
  yukihyon: t('bubble', '……しっ。{足音|あしおと}を {立|た}てないで'),
  ginmimi: t('bubble', 'しーっ。{雪|ゆき}の {降|ふ}る {音|おと}を {聞|き}いてるの'),
  yukiosa: t('bubble', 'ほっほ。{寒|さむ}かろう。まずは {火|ひ}に {当|あ}たって いけ'),
  // お祭りの町（M25）
  watapaka: t('bubble', 'この {綿|わた}あめ、{一口|ひとくち} どう？ ……ぼくの {毛|け}じゃ ないよ'),
  konmen: t('bubble', 'この お{面|めん}を かぶったら、{誰|だれ}だか {分|わ}からないよ。……ふふ'),
  yoyon: t('bubble', 'ぽん、ぽん、ぽーん！ ヨーヨーって {楽|たの}しいね'),
  sukuio: t('bubble', 'ほら、{二匹|にひき}も すくえたよ。そっと {運|はこ}ぼうね'),
  happinu: t('bubble', 'そーれ！ もっと {声|こえ}を {出|だ}して！ {祭|まつ}りは これからだ！'),
  hanabiguma: t(
    'bubble',
    'この {筒|つつ}、{夜|よる}に なったら {空|そら}へ どーんと {上|あ}げるんだ',
  ),
  fuezuru: t('bubble', 'ぴーひゃら……この {笛|ふえ}の {音|ね}で、{祭|まつ}りが {始|はじ}まるのよ'),
  shishimee: t('bubble', 'がおー！ ……なんてね。{頭|あたま}を かまれると {元気|げんき}に なれるよ'),
  wasshoi: t('bubble', 'わっしょい！ おみこしは {重|おも}いほど {楽|たの}しいぞ！'),
  kingyon: t('bubble', 'ぷくぷく……この {水|みず}の {玉|たま}、{割|わ}らないでね'),
  mikeondo: t(
    'bubble',
    'さあさ、お{立|た}ち{会|あ}い！ {今夜|こんや}の {主役|しゅやく}は きみだよ！',
  ),
}

/** ぬしが笛で来たときのせりふ（T12。父との思い出。first は新しく来たとき、again はダブり） */
export const BOSS_WHISTLE_LINE: Readonly<
  Record<string, { readonly first: TextEntry; readonly again: TextEntry }>
> = {
  kumagon: {
    first: t(
      'bubble',
      'その {笛|ふえ}の {音|ね}……あいつの {笛|ふえ}だな。{遊|あそ}びに {行|い}ってやる',
    ),
    again: t('bubble', 'また {呼|よ}んだか。{何度|なんど}でも {来|き}てやるぞ'),
  },
  oodakon: {
    first: t(
      'bubble',
      '{懐|なつ}かしい {音|ね}だ。{次|つぎ}は おまえと {朝日|あさひ}を {見|み}るか',
    ),
    again: t('bubble', '{夜明|よあ}けまで {付|つ}き{合|あ}うぞ'),
  },
  shishiou: {
    first: t(
      'bubble',
      'あいつの {笛|ふえ}じゃな。よし、{話|はなし}の {続|つづ}きを しに {行|い}こう',
    ),
    again: t('bubble', '{長|なが}い {話|はなし}に なるぞ。{最後|さいご}まで {聞|き}け'),
  },
  // トロピケラ（内部の id は kabaron のまま。M23。父は若いころ毎年 島へ遊びに来た。物語の4章と合わせる）
  kabaron: {
    first: t(
      'bubble',
      'この {笛|ふえ}の {音|ね}、あいつか！ {種|たね}{飛|と}ばしの {決着|けっちゃく}、まだ {付|つ}いて ないぞ！',
    ),
    again: t('bubble', 'わっはっは！ {遊|あそ}びに {来|き}たぞ！'),
  },
  // ユキオサ（M24。若い父にいつも宿を貸した村の長。吹雪の夜に父を見つけて看病した。物語の5章と合わせる。
  // 1回目は看病の思い出（技 いろりばた につながる）。2回目からは手紙の「帽子を 深く かぶれよ」を受ける）
  yukiosa: {
    first: t(
      'bubble',
      'ほっほ、あいつの {笛|ふえ}の {音|ね}じゃな。{今度|こんど}は、わしが {看|み}て やろう',
    ),
    again: t('bubble', '{帽子|ぼうし}は {深|ふか}く かぶっとるか'),
  },
  // ミケオンド（M25。知恵比べ大会の司会。若い父の決勝で、勝者の名〈のちの母〉を呼んだ。物語の6章と合わせる。
  // 1回目は「あいつの 笛」を受けて司会として加わる。2回目からは口上だけ。母に勝てなかった話・灯籠には触れない）
  mikeondo: {
    first: t(
      'bubble',
      'その {笛|ふえ}の {音|ね}、あいつの {笛|ふえ}かい！ さあさ、{司会|しかい}の {出番|でばん}だよ',
    ),
    again: t('bubble', '{呼|よ}ばれて {参上|さんじょう}！ さあさ、お{立|た}ち{会|あ}い'),
  },
}

/** 口ぐせ（baseId から。ない子は null） */
export function catchphraseOf(baseId: string): TextEntry | null {
  return Object.hasOwn(CATCHPHRASE, baseId) ? (CATCHPHRASE[baseId] ?? null) : null
}

/** 笛の結果の窓のせりふ：ぬしは思い出のせりふ（1回目・2回目から）、ほかは口ぐせ */
export function whistleLineOf(baseId: string, isNew: boolean): TextEntry | null {
  const boss = Object.hasOwn(BOSS_WHISTLE_LINE, baseId) ? BOSS_WHISTLE_LINE[baseId] : undefined
  if (boss !== undefined) return isNew ? boss.first : boss.again
  return catchphraseOf(baseId)
}
