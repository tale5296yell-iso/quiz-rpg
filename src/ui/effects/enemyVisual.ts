import type { Cue } from './timeline.ts'

const sweepHits = {
  kumagon: 800,
  oodakon: 1000,
  shishiou: 870,
  kabaron: 820,
  yukiosa: 980,
  mikeondo: 920,
  takumin: 850,
  tenmon: 1000,
  shokan: 940,
  gouen: 950,
  tamategame: 1000,
  nikoperi: 950,
  amatsubasa: 980,
  shizukazuno: 990,
  shizumori: 960,
}
export type SweepId = keyof typeof sweepHits
export const hasSweep = (id: string | undefined): id is SweepId =>
  id !== undefined && Object.hasOwn(sweepHits, id)

/** 敵の技の描画時刻。再生時には絵と音の両方に enemyScale を掛ける。 */
export const ENEMY_FX_MS = 560
export const ENEMY_HIT_MS = 250
export function specialHitMs(baseId: string | undefined, kind: Cue['kind']) {
  if (kind === 'sweep' && hasSweep(baseId)) return sweepHits[baseId]
  if (baseId !== 'maou') return undefined
  return kind === 'enemyStrong' ? 820 : 550
}

export function enemyImpact(cue: Pick<Cue, 'enemyHitMs' | 'enemyScale'>) {
  return (cue.enemyHitMs ?? ENEMY_HIT_MS) * (cue.enemyScale ?? 1)
}

// 敵の通常攻撃・ためた攻撃の見た目。仲間になったときの attackStyle や、ほかのぬしの全体技とは分ける。
export type EnemyStyle =
  | 'punch'
  | 'hammer'
  | 'claw'
  | 'ram'
  | 'flame'
  | 'aqua'
  | 'bolt'
  | 'wind'
  | 'leaf'
  | 'light'

type EnemyVisual = {
  readonly style: EnemyStyle
  readonly x: number
  readonly y: number
}

// ゴウエンの炎の先。金色の部分を左端から順にたどる。
export const FOX_TAILS = [
  { x: 0.09, y: 0.46 },
  { x: 0.18, y: 0.17 },
  { x: 0.48, y: 0.069 },
  { x: 0.8, y: 0.17 },
  { x: 0.91, y: 0.45 },
] as const

// baseId ごとに、立ち絵の左上を (0, 0)、右下を (1, 1) とした位置。絵の形は変えない。
const visuals: Readonly<Record<string, EnemyVisual>> = {
  // 1章
  kinokon: { style: 'leaf', x: 0.5, y: 0.28 }, // 赤い傘の縁
  mokomoko: { style: 'ram', x: 0.5, y: 0.59 }, // ふわふわの胸
  piyokoro: { style: 'wind', x: 0.25, y: 0.55 }, // 開いた両翼
  hanapyon: { style: 'leaf', x: 0.51, y: 0.33 }, // 頭の花
  shibukichi: { style: 'aqua', x: 0.5, y: 0.53 }, // 首の水しぶき
  maimain: { style: 'aqua', x: 0.73, y: 0.59 }, // 渦巻く殻
  bunbun: { style: 'claw', x: 0.21, y: 0.26 }, // 羽の先
  donguri: { style: 'ram', x: 0.57, y: 0.63 }, // 丸い実
  nossori: { style: 'ram', x: 0.39, y: 0.39 }, // 甲羅の前側
  fukuron: { style: 'wind', x: 0.54, y: 0.6 }, // 胸の前の翼
  kumagon: { style: 'claw', x: 0.13, y: 0.35 }, // 前足の爪
  yotsuban: { style: 'leaf', x: 0.56, y: 0.26 }, // 四つ葉の先
  // 2章
  hitoden: { style: 'light', x: 0.52, y: 0.54 }, // 星形の中心
  kinchapo: { style: 'aqua', x: 0.82, y: 0.47 },
  yadorin: { style: 'ram', x: 0.31, y: 0.37 }, // 巻き貝
  fugutto: { style: 'aqua', x: 0.7, y: 0.49 }, // すぼめた口
  kasakurage: { style: 'bolt', x: 0.46, y: 0.87 }, // 触手の先
  pukapuka: { style: 'aqua', x: 0.57, y: 0.57 }, // 胸の貝殻
  amefura: { style: 'aqua', x: 0.7, y: 0.1 }, // 頭上の雲
  hasamin: { style: 'claw', x: 0.14, y: 0.28 }, // 赤いはさみ
  yorupata: { style: 'wind', x: 0.48, y: 0.65 }, // 両翼の間
  chouchin: { style: 'bolt', x: 0.87, y: 0.22 }, // 頭の明かり
  oodakon: { style: 'aqua', x: 0.46, y: 0.68 }, // 片方のひれ
  shinjun: { style: 'light', x: 0.5, y: 0.66 }, // 真珠の表面
  // 3章
  togepon: { style: 'leaf', x: 0.57, y: 0.08 }, // 頭の花
  sunapyon: { style: 'wind', x: 0.41, y: 0.71 }, // 長い後ろ足
  korogashi: { style: 'hammer', x: 0.69, y: 0.67 }, // 砂の玉
  nagamimi: { style: 'wind', x: 0.18, y: 0.21 }, // 大きな耳
  shikigame: { style: 'ram', x: 0.41, y: 0.4 },
  makimaki: { style: 'light', x: 0.52, y: 0.3 }, // 包帯の隙間
  kobukobu: { style: 'ram', x: 0.56, y: 0.67 }, // 肩
  tsubotto: { style: 'flame', x: 0.52, y: 0.28 }, // ふたの隙間
  sasorin: { style: 'claw', x: 0.48, y: 0.13 }, // 反った尾
  sekizou: { style: 'ram', x: 0.48, y: 0.63 }, // 石の胸
  shishiou: { style: 'claw', x: 0.83, y: 0.63 }, // 前に出た爪
  kirariza: { style: 'light', x: 0.49, y: 0.5 }, // 背中の宝石
  // 4章
  cheris: { style: 'leaf', x: 0.56, y: 0.46 }, // サクランボの葉
  mikankoro: { style: 'ram', x: 0.64, y: 0.46 }, // ミカンの甲羅
  mitsujiro: { style: 'wind', x: 0.22, y: 0.39 },
  momonja: { style: 'wind', x: 0.19, y: 0.44 }, // 左右の葉
  yashizaru: { style: 'hammer', x: 0.22, y: 0.68 }, // 手のヤシ殻
  paihari: { style: 'ram', x: 0.33, y: 0.37 }, // とげのある背中
  oumun: { style: 'wind', x: 0.82, y: 0.39 }, // 広げた羽
  suikame: { style: 'aqua', x: 0.16, y: 0.51 }, // 口元
  doribu: { style: 'ram', x: 0.11, y: 0.54 }, // 鼻先
  goringo: { style: 'punch', x: 0.75, y: 0.66 }, // 空いた拳
  kabaron: { style: 'ram', x: 0.31, y: 0.25 }, // 額の角
  hanadori: { style: 'light', x: 0.53, y: 0.14 }, // 花の冠
  // 5章
  yukikko: { style: 'hammer', x: 0.25, y: 0.76 }, // 雪玉
  kanjiro: { style: 'ram', x: 0.25, y: 0.8 },
  minotanu: { style: 'leaf', x: 0.47, y: 0.66 }, // みのの裾
  yuzaru: { style: 'aqua', x: 0.72, y: 0.67 }, // かごの周り
  hisashimaru: { style: 'ram', x: 0.34, y: 0.32 }, // おでこの雪
  fuyubane: { style: 'wind', x: 0.75, y: 0.5 }, // 白い両翼
  yukemaru: { style: 'aqua', x: 0.52, y: 0.52 },
  yamaneru: { style: 'hammer', x: 0.25, y: 0.62 }, // 抱えた実
  tsunoshika: { style: 'light', x: 0.75, y: 0.1 }, // 角の氷
  sorikuzuri: { style: 'ram', x: 0.27, y: 0.62 }, // ベルトの前側
  mochiyaku: { style: 'ram', x: 0.29, y: 0.25 }, // 太い角
  yukihyon: { style: 'claw', x: 0.81, y: 0.87 }, // 前足
  yukiosa: { style: 'flame', x: 0.12, y: 0.56 }, // 杖の灯り
  ginmimi: { style: 'light', x: 0.39, y: 0.1 }, // 耳の先
  // 6章
  watapaka: { style: 'ram', x: 0.43, y: 0.63 }, // 丸い胸
  hatahari: { style: 'wind', x: 0.84, y: 0.18 }, // 赤い旗
  konmen: { style: 'flame', x: 0.58, y: 0.16 }, // キツネのお面
  yoyon: { style: 'aqua', x: 0.9, y: 0.65 }, // 水ヨーヨー
  wanagedako: { style: 'hammer', x: 0.82, y: 0.13 }, // 振り上げた腕
  sukuio: { style: 'aqua', x: 0.09, y: 0.23 }, // 手のポイ
  happinu: { style: 'wind', x: 0.21, y: 0.13 }, // うちわ
  hanabiguma: { style: 'flame', x: 0.65, y: 0.16 }, // 花火の筒
  akarisabi: { style: 'light', x: 0.29, y: 0.7 }, // 腰のちょうちん
  fuezuru: { style: 'wind', x: 0.08, y: 0.35 }, // 笛の先
  shishimee: { style: 'ram', x: 0.35, y: 0.13 }, // 頭のしし
  wasshoi: { style: 'ram', x: 0.28, y: 0.48 }, // 肩
  mikeondo: { style: 'light', x: 0.78, y: 0.35 }, // 扇子の縁
  kingyon: { style: 'aqua', x: 0.82, y: 0.64 }, // 体を包む水の玉
  // 7章
  spanabi: { style: 'hammer', x: 0.85, y: 0.21 }, // スパナの先
  karakurinu: { style: 'claw', x: 0.3, y: 0.33 }, // 口元
  torokkapi: { style: 'ram', x: 0.19, y: 0.63 }, // トロッコの前面
  nejichu: { style: 'ram', x: 0.65, y: 0.42 }, // 肩の大きなナット
  hankogani: { style: 'hammer', x: 0.29, y: 0.89 }, // 赤い角印
  hamugia: { style: 'bolt', x: 0.74, y: 0.9 }, // 回し車の歯
  kantsutsuki: { style: 'hammer', x: 0.05, y: 0.11 }, // くちばしの先
  horimogu: { style: 'hammer', x: 0.12, y: 0.23 }, // つるはしの先
  kurekirin: { style: 'hammer', x: 0.2, y: 0.78 }, // つり下げた木箱
  furikochi: { style: 'hammer', x: 0.08, y: 0.72 }, // しっぽの振り子
  joukisai: { style: 'ram', x: 0.15, y: 0.48 }, // 鉄の角
  tetsugyu: { style: 'ram', x: 0.45, y: 0.47 }, // 鉄板の肩
  takumin: { style: 'hammer', x: 0.84, y: 0.17 }, // ハンマーの頭
  orugori: { style: 'light', x: 0.39, y: 0.55 }, // 金色の胸
  // 8章
  tsukimin: { style: 'light', x: 0.29, y: 0.77 }, // 三日月の模様
  namakeboshi: { style: 'ram', x: 0.43, y: 0.73 }, // ぶら下がった胴
  hoshimonga: { style: 'light', x: 0.934, y: 0.104 }, // しっぽの星
  miastar: { style: 'light', x: 0.32, y: 0.06 }, // ゴーグル
  tsukiboe: { style: 'wind', x: 0.09, y: 0.23 }, // 開いた口
  yumebaku: { style: 'light', x: 0.48, y: 0.57 }, // 星空模様の肩
  tsukikujira: { style: 'light', x: 0.211, y: 0.32 }, // 三日月の尾びれ
  hoshiwatari: { style: 'light', x: 0.15, y: 0.49 }, // 額の星
  ringupen: { style: 'aqua', x: 0.5, y: 0.65 }, // 金色の輪
  hoshiuma: { style: 'hammer', x: 0.91, y: 0.6 }, // 持ち上げた前足
  hoshikujaku: { style: 'light', x: 0.46, y: 0.24 }, // 広げた飾り羽
  tsukinowa: { style: 'claw', x: 0.2, y: 0.67 }, // 大きな前足
  tenmon: { style: 'light', x: 0.58, y: 0.09 }, // 角の上の星
  nagarerisu: { style: 'light', x: 0.18, y: 0.24 }, // しっぽの先
  // 9章
  shiorin: { style: 'light', x: 0.5, y: 0.65 }, // 手のランプ
  mahorou: { style: 'light', x: 0.781, y: 0.432 }, // 羽根ペンの先
  pendori: { style: 'claw', x: 0.09, y: 0.04 }, // 金のペン先
  tanahebi: { style: 'ram', x: 0.94, y: 0.14 }, // 鼻先
  jishoreon: { style: 'ram', x: 0.38, y: 0.28 }, // 背中の辞書
  yomimi: { style: 'light', x: 0.39, y: 0.35 }, // 丸い眼鏡
  nazofin: { style: 'light', x: 0.28, y: 0.89 }, // 前足の下の本
  fudeimori: { style: 'aqua', x: 0.174, y: 0.2 }, // インクの竜の口
  houkin: { style: 'wind', x: 0.82, y: 0.88 }, // ほうきの穂先
  mojikui: { style: 'hammer', x: 0.87, y: 0.41 }, // 長い舌の先
  tojitsubasa: { style: 'wind', x: 0.17, y: 0.21 }, // 紙の翼
  runkusu: { style: 'light', x: 0.41, y: 0.38 }, // 背中の魔法陣
  zousho: { style: 'ram', x: 0.4, y: 0.5 }, // 厚い肩
  shokan: { style: 'light', x: 0.19, y: 0.46 }, // 開いた本の中央
  lumifere: { style: 'light', x: 0.74, y: 0.29 }, // 体の青い模様
  // 10章
  iwapyon: { style: 'ram', x: 0.16, y: 0.9 }, // 軽石の靴
  hiimori: { style: 'flame', x: 0.24, y: 0.21 }, // しっぽの火
  hinotoge: { style: 'claw', x: 0.388, y: 0.156 }, // 背中の針
  namiuroko: { style: 'ram', x: 0.81, y: 0.23 }, // うろこの尾
  kurozuno: { style: 'ram', x: 0.49, y: 0.13 }, // 黒い角
  gotsutokage: { style: 'ram', x: 0.48, y: 0.45 }, // 岩のよろい
  hibayabusa: { style: 'wind', x: 0.51, y: 0.53 }, // 大きく広げた翼
  ifrit: { style: 'flame', x: 0.24, y: 0.63 }, // 燃える拳
  yoroiwani: { style: 'punch', x: 0.61, y: 0.476 }, // 組んだ腕
  hinokiba: { style: 'flame', x: 0.946, y: 0.115 }, // 上を向いた口
  akatosaka: { style: 'flame', x: 0.92, y: 0.36 }, // くちばし
  magutora: { style: 'claw', x: 0.6, y: 0.93 }, // 前に出した爪
  kazandon: { style: 'flame', x: 0.568, y: 0.242 }, // 背中の火口
  gouen: { style: 'flame', ...FOX_TAILS[0] }, // 通常は左下の尾
  honoodori: { style: 'flame', x: 0.23, y: 0.61 }, // 小さな翼
  // 海の底の神殿
  chinana: { style: 'aqua', x: 0.82, y: 0.19 }, // 口
  otoshigon: { style: 'light', x: 0.414, y: 0.12 }, // サンゴの冠
  yuragon: { style: 'aqua', x: 0.64, y: 0.57 }, // 胸の貝殻
  eimon: { style: 'wind', x: 0.73, y: 0.32 }, // ひれ
  ammonan: { style: 'ram', x: 0.35, y: 0.32 }, // 巻き貝
  mozahirame: { style: 'light', x: 0.55, y: 0.49 }, // 背中の星
  kaigaraika: { style: 'aqua', x: 0.71, y: 0.65 }, // 舵輪
  kadoban: { style: 'ram', x: 0.38, y: 0.15 }, // かぶと
  mobakajiki: { style: 'claw', x: 0.033, y: 0.957 }, // 長いくちばしの先
  shionone: { style: 'aqua', x: 0.59, y: 0.33 }, // 胸の真珠
  kabutozame: { style: 'ram', x: 0.799, y: 0.312 }, // かぶと
  ryugu: { style: 'aqua', x: 0.755, y: 0.205 }, // 口
  shachigane: { style: 'ram', x: 0.84, y: 0.431 }, // 金の額当て
  tamategame: { style: 'aqua', x: 0.31, y: 0.57 }, // 口
  hikariruka: { style: 'light', x: 0.679, y: 0.09 }, // 額の星

  // おもちゃの国
  pandama: { style: 'wind', x: 0.74, y: 0.15 }, // 紙風船
  komarisu: { style: 'wind', x: 0.19, y: 0.18 }, // こま
  kurumimi: { style: 'wind', x: 0.6, y: 0.245 }, // 耳のかざぐるま
  ahiruppu: { style: 'ram', x: 0.92, y: 0.27 }, // くちばし
  kendawani: { style: 'hammer', x: 0.15, y: 0.13 }, // けん玉の玉
  pazushima: { style: 'hammer', x: 0.92, y: 0.58 }, // 前脚
  tsumikoara: { style: 'hammer', x: 0.17, y: 0.3 }, // 三角の積み木
  achibashi: { style: 'ram', x: 0.42, y: 0.56 }, // 肩の歯車
  banegaeru: { style: 'ram', x: 0.17, y: 0.84 }, // ばねの靴
  kishabu: { style: 'ram', x: 0.31, y: 0.53 }, // 機関車の先頭
  tekagezaru: { style: 'punch', x: 0.77, y: 0.14 }, // 積み木の指
  burikinaito: { style: 'light', x: 0.8, y: 0.65 }, // 盾の星
  tsugihagi: { style: 'punch', x: 0.846, y: 0.502 }, // 突き出した前足の肉球
  nikoperi: { style: 'hammer', x: 0.21, y: 0.08 }, // 木づち
  merigo: { style: 'light', x: 0.67, y: 0.195 }, // たてがみの花

  // 空の神殿
  soratsubame: { style: 'wind', x: 0.13, y: 0.84 }, // くちばし
  tsubasaneko: { style: 'claw', x: 0.64, y: 0.84 }, // 伸ばした前足
  haneuma: { style: 'ram', x: 0.87, y: 0.43 }, // ひづめ
  nijibire: { style: 'wind', x: 0.73, y: 0.24 }, // 虹色のひれ
  guriffu: { style: 'claw', x: 0.82, y: 0.85 }, // 爪
  hakucho: { style: 'light', x: 0.7, y: 0.26 }, // 竪琴
  rinkomori: { style: 'wind', x: 0.76, y: 0.76 }, // 翼の風鈴
  kondoru: { style: 'wind', x: 0.5, y: 0.55 }, // 翼を広げた胸元
  gorotachi: { style: 'bolt', x: 0.32, y: 0.21 }, // 雷雲の尾
  hanebashiri: { style: 'ram', x: 0.32, y: 0.92 }, // 蹴り出した足
  kinwashi: { style: 'claw', x: 0.21, y: 0.83 }, // 伸ばした爪
  kumoryu: { style: 'wind', x: 0.5, y: 0.41 }, // 口
  amatsubasa: { style: 'wind', x: 0.383, y: 0.573 }, // 左に8度回転した絵の外接矩形に対する胸飾り
  tenshiro: { style: 'light', x: 0.5, y: 0.11 }, // 金の輪

  // 氷の城塞
  gizapafi: { style: 'claw', x: 0.14, y: 0.76 }, // 氷の爪
  yoroipen: { style: 'claw', x: 0.96, y: 0.05 }, // 槍の穂先
  koorigitsune: { style: 'wind', x: 0.24, y: 0.49 }, // かぶと
  tateazarashi: { style: 'ram', x: 0.56, y: 0.63 }, // 盾
  kachikochin: { style: 'aqua', x: 0.79, y: 0.53 }, // 氷の牙
  yumiten: { style: 'claw', x: 0.98, y: 0.36 }, // 矢の先
  fubukizuno: { style: 'ram', x: 0.54, y: 0.27 }, // 角の間
  shimotsubasa: { style: 'light', x: 0.8, y: 0.09 }, // 翼の結晶
  tsunonaito: { style: 'light', x: 0.6, y: 0.13 }, // 角
  tsuraratego: { style: 'hammer', x: 0.8, y: 0.07 }, // 尾のとげ
  hyougaguma: { style: 'punch', x: 0.15, y: 0.41 }, // 拳
  ookiba: { style: 'ram', x: 0.6, y: 0.59 }, // 牙
  shizukazuno: { style: 'aqua', x: 0.474, y: 0.626 }, // 額の宝石
  kiraoko: { style: 'light', x: 0.52, y: 0.09 }, // 冠

  // 闇の森
  yamineko: { style: 'light', x: 0.11, y: 0.78 }, // ランタン
  kuromimi: { style: 'leaf', x: 0.16, y: 0.75 }, // 光るきのこ
  kitsunebi: { style: 'flame', x: 0.42, y: 0.41 }, // 狐火
  yorume: { style: 'light', x: 0.42, y: 0.37 }, // 目
  tsuyuhada: { style: 'aqua', x: 0.56, y: 0.39 }, // 背中の露
  kagebishin: { style: 'claw', x: 0.21, y: 0.91 }, // 前足
  tsukikage: { style: 'light', x: 0.43, y: 0.17 }, // 三日月の尾
  kinoshishi: { style: 'ram', x: 0.67, y: 0.34 }, // 鼻先
  yamikiba: { style: 'wind', x: 0.16, y: 0.08 }, // 鼻先
  tanemajiro: { style: 'leaf', x: 0.46, y: 0.25 }, // 甲羅の種
  kagehyou: { style: 'claw', x: 0.42, y: 0.86 }, // 前足
  kokejika: { style: 'leaf', x: 0.57, y: 0.15 }, // 角の花
  shizumori: { style: 'leaf', x: 0.6, y: 0.46 }, // 木の胸飾り
  hikarimonga: { style: 'light', x: 0.54, y: 0.79 }, // 首飾り

  // 魔王の城
  rappagaeru: { style: 'wind', x: 0.92, y: 0.11 },
  tomoshingo: { style: 'light', x: 0.68, y: 0.76 }, // 足に下げたランプ
  hihiban: { style: 'claw', x: 0.15, y: 0.06 },
  gagoyagi: { style: 'wind', x: 0.64, y: 0.16 },
  hatanoshishi: { style: 'ram', x: 0.11, y: 0.4 },
  mantowashi: { style: 'claw', x: 0.83, y: 0.9 },
  urokohei: { style: 'claw', x: 0.33, y: 0.53 },
  kazemia: { style: 'wind', x: 0.21, y: 0.05 }, // 赤い吹き流し
  tatesai: { style: 'ram', x: 0.82, y: 0.51 },
  shikigorira: { style: 'punch', x: 0.38, y: 0.92 }, // 白手袋の拳
  kanmurijishi: { style: 'claw', x: 0.3, y: 0.92 },
  shirozou: { style: 'hammer', x: 0.8, y: 0.68 },
  maou: { style: 'punch', x: 0.86, y: 0.4 }, // 画面右の握った拳
  kinyuni: { style: 'light', x: 0.25, y: 0.09 },
  // 修行（全章共通）
  training1: { style: 'ram', x: 0.42, y: 0.22 }, // 金の卵の殻
  training2: { style: 'wind', x: 0.33, y: 0.48 }, // 広げた両翼
  training3: { style: 'light', x: 0.4, y: 0.55 }, // 胸のメダル
}

// 絵のないテスト用の敵も中央からの打撃で表示する。
const fallback: EnemyVisual = { style: 'hammer', x: 0.5, y: 0.5 }

export function enemyVisual(baseId: string): EnemyVisual {
  const visual = Object.hasOwn(visuals, baseId) ? visuals[baseId] : undefined
  return visual ?? fallback
}

// 専用の全体攻撃は当たった仲間だけを狙う。たてで防いだときは従来の防御演出だけにする。
export function enemyStrike(
  cue: Pick<Cue, 'kind' | 'effect' | 'targets' | 'targetAmounts' | 'amount'> | null,
  baseId?: string,
) {
  if (
    specialHitMs(baseId, 'sweep') !== undefined &&
    cue?.kind === 'sweep' &&
    cue.effect === 'memberHit'
  ) {
    const sweepTargets = cue.targets.filter((_, i) => (cue.targetAmounts[i] ?? 0) > 0)
    const target = sweepTargets[0]
    return target ? { target, strong: true, sweepTargets } : null
  }
  if (cue?.kind !== 'enemyAttack' && cue?.kind !== 'enemyStrong') return null
  const target = cue.targets[0]
  if (cue.effect !== 'memberHit' || !target || (cue.targetAmounts[0] ?? cue.amount ?? 0) <= 0)
    return null
  return { target, strong: cue.kind === 'enemyStrong' }
}
